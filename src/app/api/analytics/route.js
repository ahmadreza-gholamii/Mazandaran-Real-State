import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import ListingAnalyticsEvent from "@/models/ListingAnalyticsEvent";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  canAccessAnalyticsScope,
  formatListingAnalytics,
  getAnalyticsRange,
  getOwnerAnalyticsListingFilter,
  loadListingAnalytics,
} from "@/utils/listingAnalytics.mjs";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope");
    const range = getAnalyticsRange(
      searchParams.get("range") || "30d",
    );
    if (!["owner", "platform"].includes(scope) || !range) {
      return NextResponse.json(
        { error: "analytics.invalidRequest" },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email }).select(
      "_id role",
    ).lean();
    if (!user) {
      return NextResponse.json(
        { error: "api.userMissing" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!canAccessAnalyticsScope(scope, user)) {
      return NextResponse.json(
        { error: "api.forbidden" },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    const filter =
      scope === "owner" ? getOwnerAnalyticsListingFilter(user._id) : {};
    const listings =
      scope === "owner"
        ? await Profile.find(filter).select("_id title").lean()
        : [];
    const listingIds = listings.map(({ _id }) => _id);
    if (scope === "owner" && listingIds.length === 0) {
      return NextResponse.json(
        {
          range: range.range,
          ...formatListingAnalytics({
            dailyRows: [],
            uniqueRows: [],
            listings: [],
            range,
          }),
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const [aggregates, eventListingIds] = await Promise.all([
      loadListingAnalytics({
        AnalyticsEvent: ListingAnalyticsEvent,
        listingIds: scope === "owner" ? listingIds : undefined,
        range,
      }),
      scope === "platform"
        ? ListingAnalyticsEvent.distinct("listingId", {
            occurredAt: { $gte: range.startAt, $lte: range.endAt },
            eventDay: { $gte: range.startDay, $lte: range.endDay },
          })
        : Promise.resolve([]),
    ]);

    let reportListings = listings;
    if (scope === "platform") {
      reportListings = await Profile.find({
        _id: { $in: eventListingIds },
      })
        .select("_id title")
        .lean();
    }
    const report = formatListingAnalytics({
      ...aggregates,
      listings: reportListings,
      range,
      platform: scope === "platform",
    });

    return NextResponse.json(
      { range: range.range, ...report },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Listing analytics could not be loaded.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
