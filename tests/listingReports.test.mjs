import assert from "node:assert/strict";
import test from "node:test";
import ListingReport from "../src/models/ListingReport.js";
import {
  canManageListingReports,
  canSubmitListingReport,
  listingReportRateLimitKey,
  validateListingReportInput,
  validateListingReportReview,
} from "../src/utils/listingReports.mjs";

const listingId = "507f1f77bcf86cd799439011";

test("validates report reason, listing ID, and optional details", () => {
  const result = validateListingReportInput({
    listingId,
    reason: "incorrect_information",
    details: "  Wrong area  ",
  });
  assert.deepEqual(result.data, {
    listingId,
    reason: "incorrect_information",
    details: "Wrong area",
  });
  assert.equal(
    validateListingReportInput({
      listingId,
      reason: "not-a-reason",
    }).error,
    "reports.invalidInput",
  );
});

test("rejects untrusted report properties and oversized details", () => {
  assert.equal(
    validateListingReportInput({
      listingId,
      reason: "other",
      reporterId: "attacker-controlled",
    }).error,
    "reports.invalidInput",
  );
  assert.equal(
    validateListingReportInput({
      listingId,
      reason: "other",
      details: "x".repeat(1001),
    }).error,
    "reports.invalidInput",
  );
});

test("only signed-in non-admin users may report a currently public listing", () => {
  const reporter = { _id: "reporter", role: "USER" };
  const listing = {
    _id: listingId,
    userId: "owner",
    published: true,
    status: "published",
  };
  assert.equal(canSubmitListingReport(reporter, listing), true);
  assert.equal(
    canSubmitListingReport(reporter, { ...listing, status: "sold" }),
    false,
  );
  assert.equal(
    canSubmitListingReport(reporter, { ...listing, userId: reporter._id }),
    false,
  );
  assert.equal(
    canSubmitListingReport({ ...reporter, role: "ADMIN" }, listing),
    false,
  );
});

test("report reviews follow moderated transitions and only admins can manage them", () => {
  assert.equal(canManageListingReports("ADMIN"), true);
  assert.equal(canManageListingReports("USER"), false);
  assert.deepEqual(
    validateListingReportReview(
      { status: "under_review", note: "Checking listing" },
      "new",
    ).data,
    { status: "under_review", note: "Checking listing" },
  );
  assert.equal(
    validateListingReportReview({ status: "new" }, "under_review").error,
    "reports.invalidReview",
  );
  assert.equal(
    validateListingReportReview(
      { status: "under_review", adminId: "untrusted" },
      "new",
    ).error,
    "reports.invalidReview",
  );
});

test("report rate-limit keys are opaque and report uniqueness prevents duplicates", () => {
  const key = listingReportRateLimitKey("reporter-id", "server-secret");
  assert.notEqual(key, "reporter-id");
  assert.equal(key.length, 64);
  const uniqueIndex = ListingReport.schema.indexes().find(
    ([keys, options]) =>
      keys.listingId === 1 &&
      keys.reporterId === 1 &&
      options.unique === true,
  );
  assert.ok(uniqueIndex);
  assert.equal(ListingReport.schema.path("reporterId").options.select, false);
});
