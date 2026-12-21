import assert from "node:assert/strict";
import test from "node:test";
import {
  createListingSubmissionDigest,
  hashListingSubmissionKey,
} from "../src/utils/listingSubmissions.mjs";

const key = "550e8400-e29b-41d4-a716-446655440000";

test("hashes valid idempotency keys and rejects malformed keys", () => {
  const firstHash = hashListingSubmissionKey(key);
  assert.equal(firstHash.length, 64);
  assert.equal(hashListingSubmissionKey(key.toUpperCase()), firstHash);
  assert.equal(hashListingSubmissionKey("not-a-uuid"), null);
});

test("submission digests distinguish different validated listing content", () => {
  assert.equal(
    createListingSubmissionDigest({ title: "Home" }),
    createListingSubmissionDigest({ title: "Home" }),
  );
  assert.notEqual(
    createListingSubmissionDigest({ title: "Home" }),
    createListingSubmissionDigest({ title: "Apartment" }),
  );
});
