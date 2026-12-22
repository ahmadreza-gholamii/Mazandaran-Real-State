import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Lead, { LEAD_STATUSES } from "@/models/Lead";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  getLeadInsightsMatch,
} from "@/utils/leadManagement.mjs";
import { isValidProfileId } from "@/utils/profileValidation";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getTodayBounds(now = new Date()) {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "api.unauthenticated" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "";
    const listingId = searchParams.get("listingId") || "";
    const search = (searchParams.get("q") || "").trim().slice(0, 100);
    const pageInput = Number(searchParams.get("page") || 1);
    const limitInput = Number(searchParams.get("limit") || 20);
    if (
      (status && !LEAD_STATUSES.includes(status)) ||
      (listingId && !isValidProfileId(listingId)) ||
      !Number.isSafeInteger(pageInput) ||
      pageInput < 1 ||
      !Number.isSafeInteger(limitInput) ||
      limitInput < 1
    ) {
      return NextResponse.json(
        { error: "leads.invalidFilter" },
        { status: 400 },
      );
    }
    const limit = Math.min(50, limitInput);
    await connectDB();
    const user = await User.findOne({ email: session.user.email }).select(
      "_id role",
    ).lean();
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }

    const isAdmin = user.role === "ADMIN";
    const filter = getLeadInsightsMatch(user._id, isAdmin);
    if (status) filter.status = status;
    if (listingId) filter.listingId = new mongoose.Types.ObjectId(listingId);
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      const matchingListings = await Profile.find(
        isAdmin ? {} : { userId: user._id },
      )
        .where("title", regex)
        .distinct("_id");
      filter.$or = [
        { name: regex },
        { phone: regex },
        { email: regex },
        { listingId: { $in: matchingListings } },
      ];
    }

    const count = await Lead.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(count / limit));
    const page = Math.min(pageInput, totalPages);
    const leads = await Lead.find(filter)
      .select(
        "_id listingId name phone email source status priority nextFollowUpAt followUpCompletedAt createdAt updatedAt",
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const listingIds = [...new Set(leads.map(({ listingId: id }) => String(id)))];
    const listings = await Profile.find({ _id: { $in: listingIds } })
      .select("_id title")
      .lean();
    const listingById = new Map(
      listings.map((listing) => [String(listing._id), listing.title]),
    );

    const { start, end } = getTodayBounds();
    const [insights] = await Lead.aggregate([
      { $match: getLeadInsightsMatch(user._id, isAdmin) },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          new: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
          active: {
            $sum: {
              $cond: [
                { $in: ["$status", ["converted", "lost"]] },
                0,
                1,
              ],
            },
          },
          converted: {
            $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
          },
          lost: { $sum: { $cond: [{ $eq: ["$status", "lost"] }, 1, 0] } },
          dueToday: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$nextFollowUpAt", start] },
                    { $lt: ["$nextFollowUpAt", end] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);
    const stats = insights || {
      total: 0,
      new: 0,
      active: 0,
      converted: 0,
      lost: 0,
      dueToday: 0,
    };
    delete stats._id;
    stats.conversionRate = stats.total
      ? Math.round((stats.converted / stats.total) * 1000) / 10
      : 0;
    const listingOptions = await Profile.find(
      isAdmin ? {} : { userId: user._id },
    )
      .select("_id title")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        leads: leads.map((lead) => ({
          id: String(lead._id),
          listingId: String(lead.listingId),
          listingTitle:
            listingById.get(String(lead.listingId)) || "Untitled listing",
          name: lead.name,
          phone: lead.phone,
          email: lead.email || "",
          source: lead.source,
          status: lead.status,
          priority: lead.priority,
          nextFollowUpAt: lead.nextFollowUpAt,
          followUpCompletedAt: lead.followUpCompletedAt,
          createdAt: lead.createdAt,
          updatedAt: lead.updatedAt,
        })),
        listingOptions: listingOptions.map((listing) => ({
          id: String(listing._id),
          title: listing.title,
        })),
        insights: stats,
        pagination: { page, limit, total: count, totalPages },
        canManage: !isAdmin,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Lead list could not be loaded.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: Number.isInteger(error?.code) ? error.code : "no-code",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
