import ListingReport from "@/models/ListingReport";
import { getAuthenticatedReportAdmin } from "@/utils/adminListingReports.server";
import { isValidProfileId } from "@/utils/profileValidation";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import { validateListingReportReview } from "@/utils/listingReports.mjs";
import { NextResponse } from "next/server";

export async function PATCH(req, context) {
  try {
    const auth = await getAuthenticatedReportAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { reportId } = await context.params;
    if (!isValidProfileId(reportId)) {
      return NextResponse.json(
        { error: "reports.notFound" },
        { status: 404 },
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
              : "reports.invalidReview",
        },
        { status: error.statusCode || 400 },
      );
    }

    const report = await ListingReport.findById(reportId)
      .select("status")
      .lean();
    if (!report) {
      return NextResponse.json(
        { error: "reports.notFound" },
        { status: 404 },
      );
    }
    const validation = validateListingReportReview(input, report.status);
    if (validation.error) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const updated = await ListingReport.findOneAndUpdate(
      { _id: reportId, status: report.status },
      {
        $set: { status: validation.data.status },
        $push: {
          reviewHistory: {
            $each: [
              {
                adminId: auth.user._id,
                previousStatus: report.status,
                newStatus: validation.data.status,
                note: validation.data.note,
                createdAt: new Date(),
              },
            ],
            $slice: -20,
          },
        },
      },
      { new: true, runValidators: true },
    );
    if (!updated) {
      return NextResponse.json(
        { error: "reports.concurrentUpdate" },
        { status: 409 },
      );
    }
    return NextResponse.json({ message: "reports.updated" });
  } catch (error) {
    console.error("Listing report could not be reviewed.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
