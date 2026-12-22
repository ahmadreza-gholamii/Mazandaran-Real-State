import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import ListingReviewEvent from "@/models/ListingReviewEvent";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { isValidProfileId } from "@/utils/profileValidation";
import { isListingOwner } from "@/utils/listingAuthorization.mjs";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401 },
      );
    }

    const { profileId } = await context.params;
    if (!isValidProfileId(profileId)) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }

    await connectDB();
    const [user, profile] = await Promise.all([
      User.findOne({ email: session.user.email }).select("_id role").lean(),
      Profile.findById(profileId).select("userId").lean(),
    ]);
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }
    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }
    if (
      user.role !== "ADMIN" &&
      !isListingOwner(user._id, profile.userId)
    ) {
      return NextResponse.json({ error: "api.forbidden" }, { status: 403 });
    }

    const events = await ListingReviewEvent.find({ listingId: profile._id })
      .select("previousStatus newStatus actionType comment createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .limit(25)
      .lean();

    return NextResponse.json({
      data: events.map((event) => ({
        id: String(event._id),
        previousStatus: event.previousStatus,
        status: event.newStatus,
        action: event.actionType,
        comment: event.comment,
        createdAt: event.createdAt,
      })),
    });
  } catch (error) {
    console.error("Listing review history could not be loaded.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
