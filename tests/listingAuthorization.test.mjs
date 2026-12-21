import assert from "node:assert/strict";
import test from "node:test";
import {
  canReviewListing,
  isListingOwner,
} from "../src/utils/listingAuthorization.mjs";

test("listing ownership requires a matching authenticated user ID", () => {
  assert.equal(isListingOwner("owner-id", "owner-id"), true);
  assert.equal(isListingOwner("other-id", "owner-id"), false);
  assert.equal(isListingOwner(null, "owner-id"), false);
  assert.equal(isListingOwner("owner-id", null), false);
});

test("only admins may review listings and never their own", () => {
  assert.equal(canReviewListing("USER", "user-id", "owner-id"), false);
  assert.equal(canReviewListing("ADMIN", "admin-id", "owner-id"), true);
  assert.equal(canReviewListing("ADMIN", "admin-id", "admin-id"), false);
});
