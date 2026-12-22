import Profile from "@/models/Profile";
import connectDB from "@/utils/connectDB";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import { getSiteUrl } from "@/utils/siteUrl";
import { getPublicListingFilter } from "@/utils/listingStatus.mjs";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  await connectDB();
  const profiles = await Profile.find(
    getPublicListingFilter({ city: { $in: PUBLIC_CITY_VALUES } }),
  )
    .select("_id updatedAt createdAt")
    .sort({ updatedAt: -1 })
    .limit(50000)
    .lean();

  return [
    {
      url: siteUrl.toString(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: new URL("/buy-residential", siteUrl).toString(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...profiles.map((profile) => ({
      url: new URL(`/buy-residential/${profile._id}`, siteUrl).toString(),
      lastModified: profile.updatedAt || profile.createdAt,
      changeFrequency: "weekly",
      priority: 0.8,
    })),
  ];
}
