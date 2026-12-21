import assert from "node:assert/strict";
import test from "node:test";
import {
  LISTING_STATUSES,
  canOwnerEditListing,
  getResubmissionFields,
  getListingStatus,
  validateOwnerStatusChange,
  validateReviewDecision,
} from "../src/utils/listingStatus.mjs";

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
