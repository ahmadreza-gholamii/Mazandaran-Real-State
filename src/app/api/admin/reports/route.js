import Profile from "@/models/Profile";
import ListingReport from "@/models/ListingReport";
import { getAuthenticatedReportAdmin } from "@/utils/adminListingReports.server";
import { isValidProfileId } from "@/utils/profileValidation";
import { LISTING_REPORT_STATUSES } from "@/constants/listingReports.mjs";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    const auth = await getAuthenticatedReportAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "";
    const requestedPage = Number(searchParams.get("page") || 1);
    const requestedLimit = Number(searchParams.get("limit") || 20);
    if (
      (status && !LISTING_REPORT_STATUSES.includes(status)) ||
      !Number.isSafeInteger(requestedPage) ||
      requestedPage < 1 ||
      !Number.isSafeInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      return NextResponse.json(
        { error: "reports.invalidFilter" },
        { status: 400 },
      );
    }

    const filter = status ? { status } : {};
    const limit = Math.min(requestedLimit, 50);
    const total = await ListingReport.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(requestedPage, totalPages);
    const reports = await ListingReport.find(filter)
      .select(
        "listingId reason details status reviewHistory createdAt updatedAt",
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const listingIds = [
      ...new Set(reports.map((report) => String(report.listingId))),
    ];
    const listings = await Profile.find({
      _id: { $in: listingIds.filter(isValidProfileId) },
    })
      .select("_id title city status published")
      .lean();
    const listingById = new Map(
      listings.map((listing) => [String(listing._id), listing]),
    );

    return NextResponse.json(
      {
        reports: reports.map((report) => {
          const listing = listingById.get(String(report.listingId));
          return {
            id: String(report._id),
            listingId: String(report.listingId),
            listingTitle: listing?.title || "",
            listingCity: listing?.city || "",
            listingStatus: listing?.published
              ? "published"
              : listing?.status || "unavailable",
            reason: report.reason,
            details: report.details,
            status: report.status,
            createdAt: report.createdAt,
            updatedAt: report.updatedAt,
            reviewHistory: (report.reviewHistory || []).map((event) => ({
              adminId: String(event.adminId),
              previousStatus: event.previousStatus,
              status: event.newStatus,
              note: event.note,
              createdAt: event.createdAt,
            })),
          };
        }),
        pagination: { page, limit, total, totalPages },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Listing reports could not be loaded.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
