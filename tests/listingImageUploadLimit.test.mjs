import assert from "node:assert/strict";
import test from "node:test";
import {
  getListingImageRequestBodyStatus,
  MAX_LISTING_IMAGE_REQUEST_SIZE,
} from "../src/utils/listingImageUploadLimit.mjs";

test("allows request bodies up to the configured request limit", () => {
  assert.equal(getListingImageRequestBodyStatus(null), null);
  assert.equal(
    getListingImageRequestBodyStatus(String(MAX_LISTING_IMAGE_REQUEST_SIZE)),
    null,
  );
});

test("rejects oversized or malformed content lengths", () => {
  assert.equal(
    getListingImageRequestBodyStatus(
      String(MAX_LISTING_IMAGE_REQUEST_SIZE + 1),
    ),
    413,
  );
  assert.equal(getListingImageRequestBodyStatus("not-a-length"), 400);
});
