import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { isValidProfileId } from "@/utils/profileValidation";
import {
  getListingStatus,
  validateReviewDecision,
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

    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json(
        { error: "api.userMissing" },
        { status: 404 },
      );
    }

    if (user.role !== "ADMIN") {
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

    const profile = await Profile.findById(profileId);
    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }
    if (getListingStatus(profile) !== "pending_review") {
      return NextResponse.json(
        { error: "api.invalidListingStatus" },
        { status: 409 },
      );
    }

    Object.assign(profile, decision.data);
    await profile.save();

    const message = {
      published: "dashboard.published",
      needs_revision: "dashboard.revisionRequested",
      rejected: "dashboard.rejected",
    }[profile.status];
    return NextResponse.json(
      { message, status: profile.status },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
