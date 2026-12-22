import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { isValidProfileId } from "@/utils/profileValidation";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import { getPublicListingFilter } from "@/utils/listingStatus.mjs";

async function updateFavorite(context, shouldFavorite) {
  try {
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

    await connectDB();
    const user = await User.findOne({ email: session.user.email })
      .select("_id")
      .lean();
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }

    if (shouldFavorite) {
      const profile = await Profile.findOne(
        getPublicListingFilter({
          _id: profileId,
          city: { $in: PUBLIC_CITY_VALUES },
        }),
      ).select("_id").lean();
      if (!profile) {
        return NextResponse.json(
          { error: "api.listingMissing" },
          { status: 404 },
        );
      }

      await User.updateOne(
        { _id: user._id },
        { $addToSet: { favorites: profile._id } },
      );
    } else {
      await User.updateOne(
        { _id: user._id },
        { $pull: { favorites: profileId } },
      );
    }

    return NextResponse.json({
      message: shouldFavorite ? "favorites.added" : "favorites.removed",
    });
  } catch {
    console.error("Favorite update failed.");
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}

export async function POST(req, context) {
  return updateFavorite(context, true);
}

export async function DELETE(req, context) {
  return updateFavorite(context, false);
}
