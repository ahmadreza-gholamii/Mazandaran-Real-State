import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_LISTING_IMAGE_SIZE,
  validateListingImage,
} from "../src/utils/imageValidation.mjs";

test("accepts image signatures across common raster formats", async () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff]);
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZywAAAAASUVORK5CYII=",
    "base64",
  );
  const gif = Buffer.from("GIF89a");
  const webp = Buffer.alloc(12);
  webp.write("RIFF", 0, "ascii");
  webp.write("WEBP", 8, "ascii");
  const makeContainerImage = (brand) => {
    const buffer = Buffer.alloc(24);
    buffer.writeUInt32BE(buffer.length, 0);
    buffer.write("ftyp", 4, "ascii");
    buffer.write(brand, 8, "ascii");
    buffer.write(brand, 16, "ascii");
    return buffer;
  };
  const avif = makeContainerImage("avif");
  const heic = makeContainerImage("heic");

  for (const payload of [jpeg, png, gif, webp, avif, heic]) {
    assert.equal(await validateListingImage(payload, payload.length), null);
  }
});

test("rejects non-image and active SVG content regardless of MIME", async () => {
  const payload = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>");

  assert.equal(
    await validateListingImage(payload, payload.length),
    "images.invalidFile",
  );
  assert.equal(
    await validateListingImage(Buffer.alloc(0), 0),
    "images.invalidFile",
  );
});

test("enforces the configured upload size limit", async () => {
  const payload = Buffer.alloc(MAX_LISTING_IMAGE_SIZE + 1);
  payload.set([0xff, 0xd8, 0xff]);

  assert.equal(
    await validateListingImage(payload, payload.length),
    "images.tooLarge",
  );
});
