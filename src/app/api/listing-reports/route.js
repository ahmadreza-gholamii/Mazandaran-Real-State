import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import ListingReport from "@/models/ListingReport";
import PasswordResetRateLimit from "@/models/PasswordResetRateLimit";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import {
  canSubmitListingReport,
  listingReportRateLimitKey,
  validateListingReportInput,
} from "@/utils/listingReports.mjs";
import { consumeFixedWindow } from "@/utils/passwordResetRateLimit.mjs";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

const REPORTS_PER_WINDOW = 5;

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    let input;
    try {
      const body = await readBoundedBody(req.body, 4096);
      input = JSON.parse(body.toString("utf8"));
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error.statusCode === 413
              ? "api.requestTooLarge"
              : "reports.invalidInput",
        },
        { status: error.statusCode || 400 },
      );
    }
    const validation = validateListingReportInput(input);
    if (validation.error) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email }).select(
      "_id role",
    );
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }
    const listing = await Profile.findOne({
      _id: validation.data.listingId,
      published: true,
      status: { $in: ["published", null] },
      city: { $in: PUBLIC_CITY_VALUES },
    }).select("_id userId published status");
    if (!listing) {
      return NextResponse.json(
        { error: "api.listingMissing" },
        { status: 404 },
      );
    }
    if (!canSubmitListingReport(user, listing)) {
      return NextResponse.json({ error: "api.forbidden" }, { status: 403 });
    }

    const keyHash = listingReportRateLimitKey(
      user._id,
      process.env.NEXTAUTH_SECRET,
    );
    const allowed = await consumeFixedWindow({
      keyHash,
      limit: REPORTS_PER_WINDOW,
      RateLimitModel: PasswordResetRateLimit,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "reports.rateLimited" },
        { status: 429 },
      );
    }

    try {
      await ListingReport.create({
        ...validation.data,
        listingId: listing._id,
        reporterId: user._id,
      });
    } catch (error) {
      if (error?.code === 11000) {
        return NextResponse.json(
          { error: "reports.duplicate" },
          { status: 409 },
        );
      }
      throw error;
    }
    return NextResponse.json(
      { message: "reports.created" },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Listing report could not be created.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
