import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { isValidProfileId } from "@/utils/profileValidation";
import { cleanupUnusedListingImages } from "@/utils/cleanupListingImages";
import { isListingOwner } from "@/utils/listingAuthorization.mjs";
import ListingAnalyticsEvent from "@/models/ListingAnalyticsEvent";
import Lead from "@/models/Lead";

export async function DELETE(req, context) {
  try {
    await connectDB();

    const { profileId } = await context.params;
    if (!isValidProfileId(profileId)) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401 },
      );
    }

    const user = await User.findOne({ email: session.user.email })
      .select("_id")
      .lean();
    if (!user) {
      return NextResponse.json(
        { error: "api.userMissing" },
        { status: 404 },
      );
    }

    const profile = await Profile.findById(profileId).lean();

    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }

    if (!isListingOwner(user._id, profile.userId)) {
      return NextResponse.json(
        { error: "api.forbidden" },
        { status: 403 },
      );
    }

    const deletion = await Profile.deleteOne({
      _id: profileId,
      userId: user._id,
    });
    if (deletion.deletedCount !== 1) {
      return NextResponse.json(
        { error: "api.forbidden" },
        { status: 409 },
      );
    }
    let cleanupFailed = false;
    let analyticsCleanupFailed = false;
    let leadCleanupFailed = false;
    try {
      await User.updateMany(
        { favorites: profileId },
        { $pull: { favorites: profileId } },
      );
    } catch {
      console.error("Deleted listing favorite cleanup failed.");
      cleanupFailed = true;
    }

    try {
      await ListingAnalyticsEvent.deleteMany({ listingId: profile._id });
    } catch (error) {
      console.error("Deleted listing analytics cleanup failed.", {
        name: error instanceof Error ? error.name : "UnknownError",
      });
      analyticsCleanupFailed = true;
    }
    try {
      await Lead.deleteMany({ listingId: profile._id });
    } catch (error) {
      console.error("Deleted listing leads cleanup failed.", {
        name: error instanceof Error ? error.name : "UnknownError",
      });
      leadCleanupFailed = true;
    }

    cleanupFailed =
      (await cleanupUnusedListingImages(
        (profile.images || []).map((image) => image.publicId),
        profile.userId,
      )) || cleanupFailed;

    return NextResponse.json(
      {
        message: "dashboard.deleted",
        ...(cleanupFailed && { warning: "form.imageCleanupFailed" }),
        ...(analyticsCleanupFailed && {
          analyticsWarning: "analytics.cleanupFailed",
        }),
        ...(leadCleanupFailed && { leadWarning: "leads.cleanupFailed" }),
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
