import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import ListingReviewEvent from "@/models/ListingReviewEvent";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { isValidProfileId } from "@/utils/profileValidation";
import {
  getPendingReviewFilter,
  validateReviewDecision,
} from "@/utils/listingStatus.mjs";
import {
  canReviewListing,
  isListingOwner,
} from "@/utils/listingAuthorization.mjs";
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

    const user = await User.findOne({ email: session.user.email }).select(
      "_id role",
    ).lean();
    if (!user) {
      return NextResponse.json(
        { error: "api.userMissing" },
        { status: 404 },
      );
    }

    if (!canReviewListing(user.role, user._id)) {
      return NextResponse.json({ error: "api.forbidden" }, { status: 403 });
    }

    const body = await req.text();
    let input = {};
    if (body.trim()) {
      try {
        input = JSON.parse(body);
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return NextResponse.json({ error: "api.requiredFields" }, { status: 400 });
      }
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json({ error: "api.requiredFields" }, { status: 400 });
    }
    if (!["published", "needs_revision", "rejected"].includes(input.status)) {
      return NextResponse.json(
        { error: "api.invalidListingStatus" },
        { status: 400 },
      );
    }

    const decision = validateReviewDecision(input.status, input.reason);
    if (decision.error) {
      return NextResponse.json({ error: decision.error }, { status: 400 });
    }

    const dbSession = await mongoose.startSession();
    let updatedProfile = null;
    try {
      await dbSession.withTransaction(async () => {
        updatedProfile = await Profile.findOneAndUpdate(
          getPendingReviewFilter(profileId, user._id),
          { $set: decision.data },
          { new: true, runValidators: true, session: dbSession },
        );
        if (!updatedProfile) return;

        await ListingReviewEvent.create(
          [
            {
              listingId: updatedProfile._id,
              adminId: user._id,
              previousStatus: "pending_review",
              newStatus: decision.data.status,
              actionType: decision.data.status,
              comment: decision.comment,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    if (!updatedProfile) {
      const profile = await Profile.findById(profileId).select(
        "userId status published",
      ).lean();
      if (!profile) {
        return NextResponse.json(
          { error: "api.listingMissing" },
          { status: 404 },
        );
      }
      if (isListingOwner(user._id, profile.userId)) {
        return NextResponse.json({ error: "api.forbidden" }, { status: 403 });
      }
      return NextResponse.json(
        { error: "api.invalidListingStatus" },
        { status: 409 },
      );
    }

    const message = {
      published: "dashboard.published",
      needs_revision: "dashboard.revisionRequested",
      rejected: "dashboard.rejected",
    }[updatedProfile.status];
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
      { message, status: updatedProfile.status, matchingWarning },
      { status: 200 },
    );
  } catch (error) {
    console.error("Listing moderation failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
