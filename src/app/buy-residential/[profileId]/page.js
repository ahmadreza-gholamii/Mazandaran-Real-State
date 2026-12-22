import DetailsPage from "@/components/template/DetailsPage";
import Profile from "@/models/Profile";
import User from "@/models/User";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectDB from "@/utils/connectDB";
import { notFound } from "next/navigation";
import { isValidProfileId } from "@/utils/profileValidation";
import { isListingOwner } from "@/utils/listingAuthorization.mjs";
import { getServerSession } from "next-auth";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import {
  canOwnerEditListing,
  getListingStatus,
  getPublicListingFilter,
  isPubliclyPublishedListing,
} from "@/utils/listingStatus.mjs";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { translate } from "@/i18n/translate";
import { getSiteUrl } from "@/utils/siteUrl";
import { getRelatedListings } from "@/utils/listingRecommendations.server";
import { canSubmitListingReport } from "@/utils/listingReports.mjs";

async function ProfileDetails({ params }) {
  const { profileId } = await params;
  if (!isValidProfileId(profileId)) notFound();
  await connectDB();
  const profile = await Profile.findById(profileId).lean();
  if (!profile) notFound();

  const session = await getServerSession(authOptions);
  let isOwner = false;
  const user = session?.user?.email
    ? await User.findOne({ email: session.user.email })
        .select("_id role")
        .lean()
    : null;
  if (user) isOwner = isListingOwner(user._id, profile.userId);

  if (!profile.published) {
    if (
      !user ||
      (!isOwner && user.role !== "ADMIN")
    ) {
      notFound();
    }
  }
  if (
    profile.published &&
    !isPubliclyPublishedListing(profile) &&
    (!user || (!isOwner && user.role !== "ADMIN"))
  ) {
    notFound();
  }
  if (profile.published && !PUBLIC_CITY_VALUES.includes(profile.city)) notFound();

  const relatedProfiles = isPubliclyPublishedListing(profile)
    ? await getRelatedListings(profile)
    : [];
  const profileData = { ...profile };
  const listingStatus = getListingStatus(profile);
  delete profileData.userId;
  delete profileData.coordinates;
  delete profileData.reviewReason;
  if (!user) delete profileData.phone;
  profileData.images = (profileData.images || []).map(({ url }) => ({ url }));
  const relatedData = relatedProfiles;

  const language = await getServerLanguage();
  return (
    <DetailsPage
      profile={JSON.parse(JSON.stringify(profileData))}
      relatedProfiles={JSON.parse(JSON.stringify(relatedData))}
      language={language}
      isOwner={isOwner}
      canViewContact={Boolean(user)}
      canEdit={isOwner && canOwnerEditListing({ ...profileData, status: listingStatus })}
      canReport={canSubmitListingReport(user, profile)}
      showReport={Boolean(
        profile.published && (!user || canSubmitListingReport(user, profile)),
      )}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default ProfileDetails;

export const generateMetadata = async ({ params }) => {
  const { profileId } = await params;
  const language = await getServerLanguage();
  if (!isValidProfileId(profileId)) {
    return {
      title: "Property not found | ملک پیدا نشد",
      description: "Property details are unavailable | اطلاعات ملک در دسترس نیست.",
      robots: { index: false, follow: false },
    };
  }
  await connectDB();
  const profile = await Profile.findOne(
    getPublicListingFilter({
      _id: profileId,
      city: { $in: PUBLIC_CITY_VALUES },
    }),
  )
    .select("-userId")
    .lean();
  if (!profile) {
    return {
      title: "Property not found | ملک پیدا نشد",
      description: "Property details are unavailable | اطلاعات ملک در دسترس نیست.",
      robots: { index: false, follow: false },
    };
  }
  const description = String(profile.description || "").replace(/\s+/g, " ").slice(0, 160);
  const canonical = new URL(`/buy-residential/${profileId}`, getSiteUrl()).toString();
  const images = (profile.images || []).map(({ url }) => ({ url, alt: profile.title }));
  return {
    title: profile.title,
    description,
    authors: [{ name: profile.realState }],
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title: profile.title,
      description,
      url: canonical,
      siteName: translate(language, "meta.title"),
      locale: language === "fa" ? "fa_IR" : "en_US",
      type: "article",
      images,
    },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title: profile.title,
      description,
      images: images.map(({ url }) => url),
    },
  };
};
