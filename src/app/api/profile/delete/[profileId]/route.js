import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { isValidProfileId } from "@/utils/profileValidation";
import { cleanupUnusedListingImages } from "@/utils/cleanupListingImages";

export async function DELETE(req, context) {
  try {
    await connectDB();

    const { profileId } = await context.params;
    if (!isValidProfileId(profileId)) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401 },
      );
    }

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json(
        { error: "api.userMissing" },
        { status: 404 },
      );
    }

    const profile = await Profile.findById(profileId);

    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }

    const isOwner = user._id.equals(profile.userId);
    if (!isOwner) {
      return NextResponse.json(
        { error: "api.forbidden" },
        { status: 403 },
      );
    }

    await Profile.deleteOne({ _id: profileId });
    let cleanupFailed = false;
    try {
      await User.updateMany(
        { favorites: profileId },
        { $pull: { favorites: profileId } },
      );
    } catch {
      console.error("Deleted listing favorite cleanup failed.");
      cleanupFailed = true;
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
