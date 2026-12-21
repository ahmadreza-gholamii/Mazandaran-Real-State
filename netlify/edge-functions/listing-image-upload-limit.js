import { getListingImageRequestBodyStatus } from "../../src/utils/listingImageUploadLimit.mjs";

export default function listingImageUploadLimit(request, context) {
  if (request.method !== "POST") return context.next();

  const bodyStatus = getListingImageRequestBodyStatus(
    request.headers.get("content-length"),
  );
  if (!bodyStatus) return context.next();

  return new Response(
    JSON.stringify({
      error: bodyStatus === 413 ? "images.tooLarge" : "images.invalidFile",
    }),
    {
      status: bodyStatus,
      headers: { "content-type": "application/json; charset=utf-8" },
    },
  );
}

export const config = { path: "/api/profile/images" };
