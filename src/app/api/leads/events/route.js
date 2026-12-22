import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Lead from "@/models/Lead";
import ListingAnalyticsRateLimit from "@/models/ListingAnalyticsRateLimit";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  createLeadFromContact,
} from "@/utils/leadManagement.mjs";
import { isValidProfileId } from "@/utils/profileValidation";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import { getPublicListingFilter } from "@/utils/listingStatus.mjs";
import {
  consumeAnalyticsRateLimit,
  getAnalyticsClientAddress,
  LEAD_CONTACT_EVENT_LIMIT,
} from "@/utils/listingAnalyticsRateLimit.mjs";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

const noStore = { headers: { "Cache-Control": "no-store" } };
const MAX_LEAD_EVENT_BODY_BYTES = 1024;

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401, ...noStore },
      );
    }

    let input;
    try {
      input = JSON.parse(
        (await readBoundedBody(req.body, MAX_LEAD_EVENT_BODY_BYTES)).toString(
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
      Object.keys(input).some((key) => !["listingId", "source"].includes(key)) ||
      !isValidProfileId(input.listingId)
    ) {
      return NextResponse.json(
        { error: "api.requiredFields" },
        { status: 400, ...noStore },
      );
    }
    await connectDB();
    const [user, listing] = await Promise.all([
      User.findOne({ email: session.user.email }).select(
        "_id role fullName phone email",
      ).lean(),
      Profile.findOne(
        getPublicListingFilter({
          _id: input.listingId,
          city: { $in: PUBLIC_CITY_VALUES },
        }),
      )
        .select("_id userId")
        .lean(),
    ]);
    if (!user) {
      return NextResponse.json(
        { error: "api.userMissing" },
        { status: 404, ...noStore },
      );
    }
    if (!listing) {
      return NextResponse.json(
        { error: "api.listingMissing" },
        { status: 404, ...noStore },
      );
    }
    const address = getAnalyticsClientAddress(req.headers) || String(user._id);
    if (
      !(await consumeAnalyticsRateLimit({
        address,
        kind: "lead-contact",
        limit: LEAD_CONTACT_EVENT_LIMIT,
        secret: process.env.NEXTAUTH_SECRET,
        RateLimitModel: ListingAnalyticsRateLimit,
      }))
    ) {
      return NextResponse.json(
        { error: "analytics.rateLimited" },
        { status: 429, ...noStore },
      );
    }
    const now = new Date();
    const result = await createLeadFromContact({
      listing,
      user,
      source: input.source,
      now,
      repository: {
        upsert: async (filter, fields) => {
          const outcome = await Lead.updateOne(
            filter,
            { $setOnInsert: fields },
            { upsert: true, setDefaultsOnInsert: true },
          );
          return Boolean(outcome.upsertedCount);
        },
      },
    });
    if (result.status === "invalid") {
      return NextResponse.json(
        { error: "leads.invalidSource" },
        { status: 400, ...noStore },
      );
    }
    if (result.status === "ineligible") {
      return NextResponse.json(
        { created: false },
        { status: 202, ...noStore },
      );
    }
    return NextResponse.json(
      { created: result.status === "created" },
      { status: result.status === "created" ? 201 : 200, ...noStore },
    );
  } catch (error) {
    console.error("Contact lead could not be recorded.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, ...noStore },
    );
  }
}
