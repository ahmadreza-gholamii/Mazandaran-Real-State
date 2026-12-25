import {
  isValidIranianMobile,
  normalizeIranianPhone,
} from "@/utils/validation";
import { isOwnedListingImage, isOwnedListingImageId } from "@/utils/cloudinary";
import { validateListingFields } from "@/utils/listingFields.mjs";

const categories = ["villa", "apartment", "store", "office"];
const textLimits = {
  title: 120,
  description: 5000,
  location: 200,
  realState: 120,
};

export function isValidProfileId(value) {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}

export function validateProfileInput(input, userId) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "api.requiredFields" };
  }

  const result = {};
  for (const [field, maxLength] of Object.entries(textLimits)) {
    const value = input[field];
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.trim().length > maxLength
    ) {
      return { error: "api.invalidListing" };
    }
    result[field] = value.trim();
  }

  if (typeof input.phone !== "string" || !isValidIranianMobile(input.phone)) {
    return { error: "form.phoneInvalid" };
  }
  result.phone = normalizeIranianPhone(input.phone);

  const listingFields = validateListingFields(input);
  if (listingFields.error) return { error: listingFields.error };
  Object.assign(result, listingFields.data);

  if (!categories.includes(input.category)) {
    return { error: "api.invalidCategory" };
  }
  result.category = input.category;

  if (
    typeof input.constructionDate !== "string" ||
    input.constructionDate.length > 64 ||
    !Number.isFinite(Date.parse(input.constructionDate))
  ) {
    return { error: "api.invalidListing" };
  }
  result.constructionDate = input.constructionDate;

  for (const field of ["rules", "amenities"]) {
    const values = input[field] === undefined ? [] : input[field];
    if (
      !Array.isArray(values) ||
      values.length > 30 ||
      values.some((value) => typeof value !== "string" || value.length > 100)
    ) {
      return { error: "api.invalidListing" };
    }
    result[field] = values.map((value) => value.trim()).filter(Boolean);
  }

  const images = input.images === undefined ? [] : input.images;
  if (
    !Array.isArray(images) ||
    images.length > 5 ||
    images.some((image) => !isOwnedListingImage(image, userId))
  ) {
    return { error: "api.invalidImages" };
  }
  result.images = images.map(({ url, publicId }) => ({ url, publicId }));

  const removedImageIds =
    input.removedImageIds === undefined ? [] : input.removedImageIds;
  if (
    !Array.isArray(removedImageIds) ||
    removedImageIds.length > 10 ||
    removedImageIds.some((publicId) => !isOwnedListingImageId(publicId, userId))
  ) {
    return { error: "api.invalidImages" };
  }

  return { data: result, removedImageIds: [...new Set(removedImageIds)] };
}
