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
  getResubmissionFields,
} from "@/utils/listingStatus.mjs";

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
      .select("-userId -phone -images.publicId -coordinates")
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
  try {
    await connectDB();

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

    await Profile.create({
      ...validation.data,
      userId: new Types.ObjectId(user._id),
      ...getResubmissionFields(),
    });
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
        ...(cleanupFailed && { warning: "form.imageCleanupFailed" }),
      },
      { status: 201 },
    );
  } catch (error) {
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

    const profile = await Profile.findById(input._id);

    if (!profile) {
      return NextResponse.json({ error: "api.listingMissing" }, { status: 404 });
    }

    if (!user._id.equals(profile.userId)) {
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

    Object.assign(profile, validation.data, getResubmissionFields());

    await profile.save();
    const cleanupFailed = await cleanupUnusedListingImages(
      removedImageIds,
      user._id,
    );

    return NextResponse.json(
      {
        message: "form.updated",
        status: profile.status,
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
