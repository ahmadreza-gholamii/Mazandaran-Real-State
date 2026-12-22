import assert from "node:assert/strict";
import test from "node:test";
import {
  LISTING_STATUSES,
  canOwnerEditListing,
  getOwnerEditableFilter,
  getOwnerStatusFilter,
  getPendingReviewFilter,
  getPublicListingFilter,
  isPubliclyPublishedListing,
  getResubmissionFields,
  getListingStatus,
  validateOwnerStatusChange,
  validateReviewDecision,
} from "../src/utils/listingStatus.mjs";

test("public listing filters and guards exclude terminal or inconsistent states", () => {
  assert.deepEqual(
    getPublicListingFilter({ city: "sari" }),
    {
      city: "sari",
      published: true,
      status: { $in: ["published", null] },
    },
  );
  assert.equal(isPubliclyPublishedListing({ published: true }), true);
  assert.equal(
    isPubliclyPublishedListing({ published: true, status: "published" }),
    true,
  );
  for (const status of ["sold", "expired", "rejected", "pending_review", ""]) {
    assert.equal(
      isPubliclyPublishedListing({ published: true, status }),
      false,
    );
  }
});

test("resolves legacy listing status from the published flag", () => {
  assert.equal(LISTING_STATUSES.includes("draft"), false);
  assert.equal(getListingStatus({ published: true }), "published");
  assert.equal(getListingStatus({ published: false }), "pending_review");
  assert.equal(getListingStatus({ status: "needs_revision" }), "needs_revision");
  assert.equal(getListingStatus({ status: "draft", published: false }), "pending_review");
});

test("rejected listings are not editable by their owners", () => {
  assert.equal(canOwnerEditListing({ status: "rejected", published: false }), false);
  assert.equal(canOwnerEditListing({ status: "sold", published: false }), false);
  assert.equal(canOwnerEditListing({ status: "expired", published: false }), false);
  assert.equal(canOwnerEditListing({ status: "needs_revision", published: false }), true);
  assert.equal(canOwnerEditListing({ status: "published", published: true }), true);
});

test("resubmitting an edited listing always clears publication and review notes", () => {
  assert.deepEqual(getResubmissionFields(), {
    status: "pending_review",
    published: false,
    reviewReason: "",
  });
});

test("owner edits are scoped to the owner and only editable statuses", () => {
  const filter = getOwnerEditableFilter("listing-id", "owner-id");
  assert.equal(filter._id, "listing-id");
  assert.equal(filter.userId, "owner-id");
  assert.ok(filter.$or.some((clause) => clause.published === true));
  assert.ok(
    filter.$or.some((clause) =>
      Array.isArray(clause.status?.$in) &&
      clause.status.$in.includes("pending_review"),
    ),
  );
  assert.ok(
    filter.$or.every(
      (clause) =>
        clause.status !== "rejected" &&
        clause.status !== "sold" &&
        clause.status !== "expired",
    ),
  );
});

test("admin review updates exclude self-approval and only match pending listings", () => {
  const filter = getPendingReviewFilter("listing-id", "admin-id");
  assert.equal(filter._id, "listing-id");
  assert.deepEqual(filter.userId, { $ne: "admin-id" });
  assert.deepEqual(filter.published, { $ne: true });
  assert.ok(filter.$or.some((clause) => clause.status === "pending_review"));
});

test("requires a reason to request changes or reject a listing", () => {
  assert.equal(
    validateReviewDecision("needs_revision", "").error,
    "api.invalidReviewReason",
  );
  assert.equal(
    validateReviewDecision("rejected", "   ").error,
    "api.invalidReviewReason",
  );
  assert.equal(
    validateReviewDecision("rejected", "x".repeat(1001)).error,
    "api.invalidReviewReason",
  );
});

test("applies review outcomes consistently with public visibility", () => {
  assert.deepEqual(validateReviewDecision("published", "").data, {
    status: "published",
    published: true,
    reviewReason: "",
  });
  assert.deepEqual(validateReviewDecision("needs_revision", "Fix photos").data, {
    status: "needs_revision",
    published: false,
    reviewReason: "Fix photos",
  });
  assert.equal(
    validateReviewDecision("sold", "").error,
    "api.invalidListingStatus",
  );
});

test("owners can mark only published listings sold or expired", () => {
  assert.deepEqual(validateOwnerStatusChange("published", "sold").data, {
    status: "sold",
    published: false,
    reviewReason: "",
  });
  assert.equal(
    validateOwnerStatusChange("pending_review", "sold").error,
    "api.invalidListingStatus",
  );
  assert.equal(
    validateOwnerStatusChange("pending_review", "published").error,
    "api.invalidListingStatus",
  );
});

test("owners can restore sold or expired listings to published", () => {
  for (const currentStatus of ["sold", "expired"]) {
    assert.deepEqual(
      validateOwnerStatusChange(currentStatus, "published").data,
      {
        status: "published",
        published: true,
        reviewReason: "",
      },
    );
  }
  assert.equal(
    validateOwnerStatusChange("sold", "expired").error,
    "api.invalidListingStatus",
  );
});

test("owner status updates include the expected current state and owner", () => {
  assert.deepEqual(getOwnerStatusFilter("listing-id", "owner-id", "sold"), {
    _id: "listing-id",
    userId: "owner-id",
    status: "sold",
    published: { $ne: true },
  });
  assert.deepEqual(
    getOwnerStatusFilter("listing-id", "owner-id", "published"),
    {
      _id: "listing-id",
      userId: "owner-id",
      $or: [{ published: true }, { status: "published" }],
    },
  );
});
