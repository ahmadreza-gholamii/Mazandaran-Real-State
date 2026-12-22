import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import SavedSearch from "@/models/SavedSearch";
import SavedSearchMatch from "@/models/SavedSearchMatch";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { isValidProfileId } from "@/utils/profileValidation";
import {
  getSavedSearchOwnerFilter,
  validateSavedSearchInput,
} from "@/utils/savedSearches.mjs";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return { error: "api.unauthenticated", status: 401 };
  await connectDB();
  const user = await User.findOne({ email: session.user.email }).select("_id");
  if (!user) return { error: "api.userMissing", status: 404 };
  return { user };
}

async function readInput(req) {
  const body = await readBoundedBody(req.body, 8192);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) {
      error.statusCode = 400;
    }
    throw error;
  }
}

export async function PATCH(req, context) {
  try {
    const auth = await getAuthenticatedUser();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { searchId } = await context.params;
    if (!isValidProfileId(searchId)) {
      return NextResponse.json(
        { error: "savedSearches.notFound" },
        { status: 404 },
      );
    }
    let input;
    try {
      input = await readInput(req);
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error.statusCode === 413
              ? "api.requestTooLarge"
              : "savedSearches.invalidInput",
        },
        { status: error.statusCode || 400 },
      );
    }
    const validation = validateSavedSearchInput(input);
    if (validation.error) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }
    const search = await SavedSearch.findOneAndUpdate(
      getSavedSearchOwnerFilter(searchId, auth.user._id),
      { $set: { ...validation.data.criteria, name: validation.data.name } },
      { new: true, runValidators: true },
    );
    if (!search) {
      return NextResponse.json(
        { error: "savedSearches.notFound" },
        { status: 404 },
      );
    }
    return NextResponse.json({ message: "savedSearches.updated" });
  } catch (error) {
    console.error("Saved search could not be updated.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}

export async function DELETE(_req, context) {
  let dbSession;
  try {
    const auth = await getAuthenticatedUser();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { searchId } = await context.params;
    if (!isValidProfileId(searchId)) {
      return NextResponse.json(
        { error: "savedSearches.notFound" },
        { status: 404 },
      );
    }

    dbSession = await mongoose.startSession();
    let deleted = false;
    await dbSession.withTransaction(async () => {
      const result = await SavedSearch.deleteOne(
        getSavedSearchOwnerFilter(searchId, auth.user._id),
        { session: dbSession },
      );
      if (result.deletedCount !== 1) return;
      await SavedSearchMatch.deleteMany(
        { searchId, userId: auth.user._id },
        { session: dbSession },
      );
      deleted = true;
    });
    await dbSession.endSession();
    dbSession = null;
    if (!deleted) {
      return NextResponse.json(
        { error: "savedSearches.notFound" },
        { status: 404 },
      );
    }
    return NextResponse.json({ message: "savedSearches.deleted" });
  } catch (error) {
    console.error("Saved search could not be deleted.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  } finally {
    if (dbSession) await dbSession.endSession();
  }
}
