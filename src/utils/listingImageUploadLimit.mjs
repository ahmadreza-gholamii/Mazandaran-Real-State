export const MAX_LISTING_IMAGE_REQUEST_SIZE = 4_500_000;

export function getListingImageRequestBodyStatus(contentLength) {
  if (contentLength === null) return null;
  if (!/^\d+$/.test(contentLength)) return 400;
  return Number(contentLength) > MAX_LISTING_IMAGE_REQUEST_SIZE ? 413 : null;
}
