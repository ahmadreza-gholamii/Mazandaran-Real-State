import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import ListingAnalyticsEvent from "@/models/ListingAnalyticsEvent";
import ListingAnalyticsRateLimit from "@/models/ListingAnalyticsRateLimit";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  hashVisitorId,
  isCrawler,
  isListingAnalyticsEventType,
  LISTING_ANALYTICS_COOKIE,
  readVisitorCookie,
  recordListingAnalyticsEvent,
  shouldExcludeAnalyticsViewer,
} from "@/utils/listingAnalytics.mjs";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import { isValidProfileId } from "@/utils/profileValidation";
import {
  consumeAnalyticsRateLimit,
  getAnalyticsClientAddress,
  LISTING_ANALYTICS_EVENT_LIMIT,
} from "@/utils/listingAnalyticsRateLimit.mjs";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import { getPublicListingFilter } from "@/utils/listingStatus.mjs";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

const MAX_EVENT_BODY_BYTES = 1024;
const noStore = { headers: { "Cache-Control": "no-store" } };

export async function POST(req) {
  let dbSession;
  try {
    const rawVisitorId = readVisitorCookie(
      req.cookies.get(LISTING_ANALYTICS_COOKIE)?.value,
      process.env.NEXTAUTH_SECRET,
    );
    if (!rawVisitorId) {
      return NextResponse.json(
        { error: "analytics.visitorSessionRequired" },
        { status: 428, ...noStore },
      );
    }
    if (isCrawler(req.headers.get("user-agent") || "")) {
      return NextResponse.json(
        { recorded: false },
        { status: 202, ...noStore },
      );
    }

    let input;
    try {
      input = JSON.parse(
        (await readBoundedBody(req.body, MAX_EVENT_BODY_BYTES)).toString(
          "utf8",
        ),
      );
    } catch (error) {
      if (error?.statusCode === 413) {
        return NextResponse.json(
          { error: "api.requestTooLarge" },
          { status: 413, ...noStore },
        );
      }
      if (error instanceof SyntaxError) {
        return NextResponse.json(
          { error: "api.requiredFields" },
          { status: 400, ...noStore },
        );
      }
      throw error;
    }

    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      Object.keys(input).some(
        (key) => !["listingId", "eventType"].includes(key),
      ) ||
      !isValidProfileId(input.listingId) ||
      !isListingAnalyticsEventType(input.eventType)
    ) {
      return NextResponse.json(
        { error: "api.requiredFields" },
        { status: 400, ...noStore },
      );
    }

    await connectDB();
    const address = getAnalyticsClientAddress(req.headers);
    if (
      address &&
      !(await consumeAnalyticsRateLimit({
        address,
        kind: "event",
        limit: LISTING_ANALYTICS_EVENT_LIMIT,
        secret: process.env.NEXTAUTH_SECRET,
        RateLimitModel: ListingAnalyticsRateLimit,
      }))
    ) {
      return NextResponse.json(
        { error: "analytics.rateLimited" },
        { status: 429, ...noStore },
      );
    }
    const profile = await Profile.findOne(
      getPublicListingFilter({
        _id: input.listingId,
        city: { $in: PUBLIC_CITY_VALUES },
      }),
    )
      .select("_id userId")
      .lean();
    if (!profile) {
      return NextResponse.json(
        { error: "api.listingMissing" },
        { status: 404, ...noStore },
      );
    }

    const session = await getServerSession(authOptions);
    if (session?.user?.email) {
      const user = await User.findOne({ email: session.user.email })
        .select("_id role")
        .lean();
      if (user && shouldExcludeAnalyticsViewer(user, profile.userId)) {
        return NextResponse.json(
          { recorded: false },
          { status: 202, ...noStore },
        );
      }
    }

    const visitorHash = hashVisitorId(
      rawVisitorId,
      process.env.NEXTAUTH_SECRET,
    );
    dbSession = await mongoose.startSession();
    const result = await recordListingAnalyticsEvent({
      listingId: profile._id,
      visitorHash,
      eventType: input.eventType,
      now: new Date(),
      repository: {
        withTransaction: (callback) => dbSession.withTransaction(callback),
        createEvent: (event) =>
          ListingAnalyticsEvent.create([event], { session: dbSession }),
        incrementListingView: async (listingId) => {
          const update = await Profile.updateOne(
            getPublicListingFilter({ _id: listingId }),
            { $inc: { views: 1 } },
            { session: dbSession },
          );
          if (update.matchedCount !== 1) {
            throw new Error("Listing is no longer published.");
          }
        },
      },
    });
    await dbSession.endSession();
    dbSession = null;

    return NextResponse.json(
      { recorded: result.status === "recorded" },
      { status: result.status === "duplicate" ? 200 : 202, ...noStore },
    );
  } catch (error) {
    const errorName = error instanceof Error ? error.name : "UnknownError";
    const errorCode = Number.isInteger(error?.code) ? error.code : "no-code";
    console.error(
      "Listing analytics event could not be recorded.",
      `${errorName} (${errorCode})`,
    );
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, ...noStore },
    );
  } finally {
    if (dbSession) await dbSession.endSession();
  }
}
