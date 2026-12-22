import "server-only";
import Profile from "@/models/Profile";
import { getPublicRecommendationFilter, recommendRelatedListings } from "@/utils/listingRecommendations.mjs";
import { RELATED_LISTINGS_CANDIDATE_LIMIT } from "@/utils/listingRecommendations.mjs";

export async function getRelatedListings(profile) {
  if (!profile?.published || !profile.city) return [];
  const filter = getPublicRecommendationFilter(profile);
  if (!filter.city.$in.length) return [];

  const candidates = await Profile.find(filter)
    .select(
      "-userId -phone -images.publicId -coordinates -reviewReason",
    )
    .sort({ createdAt: -1, _id: -1 })
    .limit(RELATED_LISTINGS_CANDIDATE_LIMIT)
    .lean();
  return recommendRelatedListings(profile, candidates);
}
