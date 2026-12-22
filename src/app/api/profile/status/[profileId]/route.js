import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { isValidProfileId } from "@/utils/profileValidation";
import {
  getOwnerStatusFilter,
  getListingStatus,
  validateOwnerStatusChange,
} from "@/utils/listingStatus.mjs";
import { isListingOwner } from "@/utils/listingAuthorization.mjs";
import { recordPublishedListingMatches } from "@/utils/savedSearchMatching.server";

export async function PATCH(req, context) {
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
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }

    const profile = await Profile.findById(profileId).lean();
    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }
    if (!isListingOwner(user._id, profile.userId)) {
      return NextResponse.json({ error: "api.forbidden" }, { status: 403 });
    }

    let input;
    try {
      input = await req.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json({ error: "api.requiredFields" }, { status: 400 });
      }
      throw error;
    }
    const currentStatus = getListingStatus(profile);
    const transition = validateOwnerStatusChange(currentStatus, input?.status);
    if (transition.error) {
      return NextResponse.json({ error: transition.error }, { status: 400 });
    }

    const updatedProfile = await Profile.findOneAndUpdate(
      getOwnerStatusFilter(profileId, user._id, currentStatus),
      { $set: transition.data },
      { new: true, runValidators: true },
    );
    if (!updatedProfile) {
      return NextResponse.json(
        { error: "api.invalidListingStatus" },
        { status: 409 },
      );
    }
    let matchingWarning;
    if (updatedProfile.status === "published") {
      try {
        await recordPublishedListingMatches(updatedProfile);
      } catch (error) {
        console.error("Saved-search matches could not be recorded.", {
          name: error instanceof Error ? error.name : "UnknownError",
        });
        matchingWarning = "savedSearches.matchingDelayed";
      }
    }
    return NextResponse.json(
      {
        message: `dashboard.${updatedProfile.status}`,
        status: updatedProfile.status,
        matchingWarning,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Listing status update failed.", error);
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
