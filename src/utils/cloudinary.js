import { v2 as cloudinary } from "cloudinary";
import { SUPPORTED_LISTING_IMAGE_FORMATS } from "@/utils/imageValidation.mjs";

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

function getCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error("Cloudinary is not configured");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });
  return cloudinary;
}

function userImageFolder(userId) {
  return `khanehyar/users/${userId}`;
}

export function isOwnedListingImage(image, userId) {
  if (
    !image ||
    typeof image.url !== "string" ||
    typeof image.publicId !== "string"
  ) {
    return false;
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !isOwnedListingImageId(image.publicId, userId)) return false;

  try {
    const url = new URL(image.url);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`)
    );
  } catch {
    return false;
  }
}

export function isOwnedListingImageId(publicId, userId) {
  if (typeof publicId !== "string" || !userId) return false;

  const publicIdPrefix = `${userImageFolder(userId)}/`;
  if (!publicId.startsWith(publicIdPrefix)) return false;

  return /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(
    publicId.slice(publicIdPrefix.length),
  );
}

export function uploadListingImage(buffer, userId, publicId) {
  const client = getCloudinary();
  const assetId = `${userImageFolder(userId)}/${publicId}`;

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        public_id: assetId,
        resource_type: "image",
        overwrite: false,
        allowed_formats: SUPPORTED_LISTING_IMAGE_FORMATS,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary did not return an image"));
          return;
        }
        resolve({
          url: client.url(result.public_id, {
            secure: true,
            fetch_format: "auto",
            quality: "auto",
          }),
          publicId: result.public_id,
        });
      },
    );
    stream.end(buffer);
  });
}

export async function deleteListingImages(publicIds, userId) {
  if (publicIds.length === 0) return;

  const client = getCloudinary();
  const ids = [...new Set(publicIds)];
  if (ids.some((publicId) => !isOwnedListingImageId(publicId, userId))) {
    throw new Error("Cannot delete an image outside the user's folder");
  }

  const results = await Promise.all(
    ids.map((publicId) =>
      client.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
      }),
    ),
  );
  if (results.some((result) => !["ok", "not found"].includes(result.result))) {
    throw new Error("Cloudinary did not delete all listing images");
  }
}
