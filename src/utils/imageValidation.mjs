import { fileTypeFromBuffer } from "file-type";

export const MAX_LISTING_IMAGE_SIZE = 4 * 1024 * 1024;
export const SUPPORTED_LISTING_IMAGE_FORMATS = Object.freeze([
  "jpg",
  "jpeg",
  "jpe",
  "png",
  "gif",
  "webp",
  "bmp",
  "tif",
  "tiff",
  "ico",
  "psd",
  "heic",
  "heif",
  "avif",
  "jp2",
  "jpx",
  "jpc",
  "j2k",
  "jpf",
  "jpm",
  "jxr",
  "jxl",
]);

const supportedFormats = new Set(SUPPORTED_LISTING_IMAGE_FORMATS);

export async function validateListingImage(buffer, size) {
  if (!Number.isSafeInteger(size) || size <= 0 || buffer.length !== size) {
    return "images.invalidFile";
  }
  if (size > MAX_LISTING_IMAGE_SIZE) return "images.tooLarge";
  const detectedType = await fileTypeFromBuffer(buffer);
  if (!detectedType || !supportedFormats.has(detectedType.ext)) {
    return "images.invalidFile";
  }
  return null;
}
