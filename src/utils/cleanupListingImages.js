import Profile from "@/models/Profile";
import { deleteListingImages } from "@/utils/cloudinary";

export async function cleanupUnusedListingImages(publicIds, userId) {
  const ids = [...new Set(publicIds)];
  if (ids.length === 0) return false;

  try {
    const referencedIds = await Profile.distinct("images.publicId", {
      userId,
      "images.publicId": { $in: ids },
    });
    const unusedIds = ids.filter(
      (publicId) => !referencedIds.includes(publicId),
    );
    await deleteListingImages(unusedIds, userId);
    return false;
  } catch {
    console.error("Unused listing image cleanup failed.");
    return true;
  }
}
