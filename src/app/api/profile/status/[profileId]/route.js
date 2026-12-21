import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { isValidProfileId } from "@/utils/profileValidation";
import {
  getListingStatus,
  validateOwnerStatusChange,
} from "@/utils/listingStatus.mjs";

export async function PATCH(req, context) {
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

    const user = await User.findOne({ email: session.user.email }).select("_id");
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }

    const profile = await Profile.findById(profileId);
    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }
    if (!user._id.equals(profile.userId)) {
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
      {
        _id: profileId,
        userId: user._id,
        ...(currentStatus === "published"
          ? {
              $or: [{ published: true }, { status: "published" }],
            }
          : { status: currentStatus }),
      },
      { $set: transition.data },
      { new: true },
    );
    if (!updatedProfile) {
      return NextResponse.json(
        { error: "api.invalidListingStatus" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      {
        message: `dashboard.${updatedProfile.status}`,
        status: updatedProfile.status,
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
