import assert from "node:assert/strict";
import test from "node:test";
import {
  getListingImageRequestBodyStatus,
  MAX_LISTING_IMAGE_REQUEST_SIZE,
} from "../src/utils/listingImageUploadLimit.mjs";
import { readBoundedBody } from "../src/utils/readBoundedBody.mjs";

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

test("bounds streamed bodies even when Content-Length is unavailable", async () => {
  const body = await readBoundedBody(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2]));
        controller.enqueue(new Uint8Array([3, 4]));
        controller.close();
      },
    }),
    4,
  );
  assert.deepEqual([...body], [1, 2, 3, 4]);

  await assert.rejects(
    () =>
      readBoundedBody(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new Uint8Array([1, 2, 3]));
            controller.enqueue(new Uint8Array([4]));
            controller.close();
          },
        }),
        3,
      ),
    { statusCode: 413 },
  );
});

test("parses multipart form data after bounded request buffering", async () => {
  const formData = new FormData();
  formData.append(
    "image",
    new Blob(["image-data"], { type: "image/png" }),
    "home.png",
  );
  const originalRequest = new Request(
    "https://example.test/api/profile/images",
    {
      method: "POST",
      body: formData,
    },
  );
  const body = await readBoundedBody(originalRequest.body, 1024);
  const parsed = await new Request(originalRequest.url, {
    method: "POST",
    headers: originalRequest.headers,
    body,
  }).formData();

  assert.equal(parsed.get("image").name, "home.png");
  assert.equal(parsed.get("image").type, "image/png");
});
