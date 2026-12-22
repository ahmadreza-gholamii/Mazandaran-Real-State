import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { Types } from "mongoose";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { isValidProfileId, validateProfileInput } from "@/utils/profileValidation";
import { cleanupUnusedListingImages } from "@/utils/cleanupListingImages";
import {
  buildListingFilter,
  parseListingFilters,
} from "@/utils/listingFilters.mjs";
import {
  canOwnerEditListing,
  getOwnerEditableFilter,
  getResubmissionFields,
} from "@/utils/listingStatus.mjs";
import {
  createListingSubmissionDigest,
  hashListingSubmissionKey,
} from "@/utils/listingSubmissions.mjs";
import { isListingOwner } from "@/utils/listingAuthorization.mjs";

const categories = ["villa", "apartment", "store", "office"];
const sortOptions = {
  createdAt_desc: { createdAt: -1 },
  createdAt_asc: { createdAt: 1 },
  constructionDate_desc: { constructionDate: -1 },
  constructionDate_asc: { constructionDate: 1 },
  views_desc: { views: -1, createdAt: -1 },
};

function logProfileFailure(action, error) {
  const details = {
    name: error instanceof Error ? error.name : "UnknownError",
    ...(Number.isInteger(error?.code) && { code: error.code }),
    ...(error?.name === "ValidationError" && {
      fields: Object.keys(error.errors || {}),
    }),
  };
  console.error(`${action} failed.`, details);
}

export async function GET(req) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim().slice(0, 100) || "";
    const category = searchParams.get("category");
    const sortKey = searchParams.get("sort") || "createdAt_desc";
    const requestedPage = Number(searchParams.get("page"));
    const requestedLimit = Number(searchParams.get("limit"));
    const pageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
    const limit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0
      ? Math.min(50, requestedLimit)
      : 9;
    if (category && !categories.includes(category)) {
      return NextResponse.json({ error: "api.invalidCategory" }, { status: 400 });
    }
    const parsedFilters = parseListingFilters(searchParams);
    if (parsedFilters.error) {
      return NextResponse.json(
        { error: parsedFilters.error },
        { status: 400 },
      );
    }
    const filter = buildListingFilter({
      ...parsedFilters.data,
      category,
      query,
    });

    const total = await Profile.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(pageNumber, totalPages);
    const sort = sortOptions[sortKey] || sortOptions.createdAt_desc;
    const profiles = await Profile.find(filter)
      .select("-userId -phone -images.publicId -coordinates -reviewReason")
      .sort({ ...sort, _id: sort.createdAt || sort.constructionDate })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return NextResponse.json(
      {
        data: profiles.map((profile) => ({
          ...profile,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      },
      { status: 200 },
    );
  } catch {
    console.error("Profile listing failed.");
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}

export async function POST(req) {
  let submissionKeyHash;
  let submissionDigest;
  let submittingUserId;
  try {
    await connectDB();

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

    let input;
    try {
      input = await req.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json({ error: "api.requiredFields" }, { status: 400 });
      }
      throw error;
    }

    const validation = validateProfileInput(input, user._id);
    if (validation.error) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 },
      );
    }

    submissionKeyHash = hashListingSubmissionKey(
      req.headers.get("idempotency-key"),
    );
    if (!submissionKeyHash) {
      return NextResponse.json(
        { error: "api.invalidSubmissionKey" },
        { status: 400 },
      );
    }
    submissionDigest = createListingSubmissionDigest({
      ...validation.data,
      removedImageIds: validation.removedImageIds,
    });
    submittingUserId = user._id;

    const [profile] = await Profile.create([{
      ...validation.data,
      userId: new Types.ObjectId(user._id),
      submissionKeyHash,
      submissionDigest,
      ...getResubmissionFields(),
    }]);
    const retainedImageIds = new Set(
      validation.data.images.map((image) => image.publicId),
    );
    const cleanupFailed = await cleanupUnusedListingImages(
      validation.removedImageIds.filter(
        (publicId) => !retainedImageIds.has(publicId),
      ),
      user._id,
    );
    return NextResponse.json(
      {
        message: "form.created",
        listingId: String(profile._id),
        ...(cleanupFailed && { warning: "form.imageCleanupFailed" }),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error?.code === 11000 && submissionKeyHash && submittingUserId) {
      const existing = await Profile.findOne({
        userId: submittingUserId,
        submissionKeyHash,
      })
        .select("+submissionDigest")
        .lean();
      if (existing) {
        if (existing.submissionDigest !== submissionDigest) {
          return NextResponse.json(
            { error: "api.duplicateSubmission" },
            { status: 409 },
          );
        }
        return NextResponse.json(
          {
            message: "form.created",
            listingId: String(existing._id),
          },
          { status: 201 },
        );
      }
    }
    logProfileFailure("Profile creation", error);
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}

export async function PATCH(req) {
  try {
    await connectDB();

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

    let input;
    try {
      input = await req.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json({ error: "api.requiredFields" }, { status: 400 });
      }
      throw error;
    }
    if (!isValidProfileId(input?._id)) {
      return NextResponse.json(
        { error: "api.requiredFields" },
        { status: 400 },
      );
    }
    const validation = validateProfileInput(input, user._id);
    if (validation.error) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 },
      );
    }

    const profile = await Profile.findById(input._id).lean();

    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }

    if (!isListingOwner(user._id, profile.userId)) {
      return NextResponse.json(
        { error: "api.forbidden" },
        { status: 403 },
      );
    }
    if (!canOwnerEditListing(profile)) {
      return NextResponse.json(
        { error: "api.listingNotEditable" },
        { status: 403 },
      );
    }

    const retainedImageIds = new Set(
      validation.data.images.map((image) => image.publicId),
    );
    const removedImageIds = [
      ...validation.removedImageIds,
      ...(profile.images || [])
        .map((image) => image.publicId)
        .filter((publicId) => !retainedImageIds.has(publicId)),
    ].filter((publicId) => !retainedImageIds.has(publicId));

    const updatedProfile = await Profile.findOneAndUpdate(
      getOwnerEditableFilter(input._id, user._id),
      {
        $set: {
          ...validation.data,
          ...getResubmissionFields(),
        },
      },
      { new: true, runValidators: true },
    );
    if (!updatedProfile) {
      return NextResponse.json(
        { error: "api.listingNotEditable" },
        { status: 409 },
      );
    }
    const cleanupFailed = await cleanupUnusedListingImages(
      removedImageIds,
      user._id,
    );

    return NextResponse.json(
      {
        message: "form.updated",
        status: updatedProfile.status,
        ...(cleanupFailed && { warning: "form.imageCleanupFailed" }),
      },
      { status: 200 },
    );
  } catch (error) {
    logProfileFailure("Profile update", error);
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
