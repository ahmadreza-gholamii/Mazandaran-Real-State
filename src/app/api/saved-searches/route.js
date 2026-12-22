import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import SavedSearch from "@/models/SavedSearch";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  buildSavedSearchListingFilter,
  validateSavedSearchInput,
} from "@/utils/savedSearches.mjs";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

const MAX_SAVED_SEARCHES = 20;
const MATCH_PREVIEW_LIMIT = 6;

async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return { error: "api.unauthenticated", status: 401 };
  await connectDB();
  const user = await User.findOne({ email: session.user.email }).select("_id");
  if (!user) return { error: "api.userMissing", status: 404 };
  return { user };
}

function parseSavedSearchBody(req) {
  return readBoundedBody(req.body, 8192).then((body) => {
    try {
      return JSON.parse(body.toString("utf8"));
    } catch (error) {
      if (error instanceof SyntaxError) {
        error.statusCode = 400;
      }
      throw error;
    }
  });
}

export async function GET() {
  try {
    const auth = await getAuthenticatedUser();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const searches = await SavedSearch.find({ userId: auth.user._id })
      .sort({ updatedAt: -1, _id: -1 })
      .limit(MAX_SAVED_SEARCHES)
      .lean();
    const result = await Promise.all(
      searches.map(async (search) => {
        const filter = buildSavedSearchListingFilter(search);
        const [matchCount, listings] = await Promise.all([
          Profile.countDocuments(filter),
          Profile.find(filter)
            .select("-userId -phone -images.publicId -coordinates -reviewReason")
            .sort({ createdAt: -1, _id: -1 })
            .limit(MATCH_PREVIEW_LIMIT)
            .lean(),
        ]);
        return {
          id: String(search._id),
          name: search.name,
          criteria: {
            category: search.category,
            transactionType: search.transactionType,
            city: search.city,
            neighborhood: search.neighborhood,
            minPrice: search.minPrice,
            maxPrice: search.maxPrice,
            minArea: search.minArea,
            maxArea: search.maxArea,
            minBedrooms: search.minBedrooms,
            amenities: search.amenities,
            hasParking: search.hasParking,
            hasElevator: search.hasElevator,
            q: search.q,
          },
          updatedAt: search.updatedAt,
          matchCount,
          listings: listings.map((listing) => ({
            ...listing,
            _id: String(listing._id),
          })),
        };
      }),
    );
    return NextResponse.json(
      { searches: result, maximum: MAX_SAVED_SEARCHES },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Saved searches could not be loaded.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(req) {
  try {
    const auth = await getAuthenticatedUser();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    let input;
    try {
      input = await parseSavedSearchBody(req);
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
    const occupiedSlots = new Set(
      await SavedSearch.distinct("slot", { userId: auth.user._id }),
    );
    let search = null;
    for (let slot = 0; slot < MAX_SAVED_SEARCHES; slot += 1) {
      if (occupiedSlots.has(slot)) continue;
      try {
        [search] = await SavedSearch.create([
          {
            ...validation.data.criteria,
            name: validation.data.name,
            userId: auth.user._id,
            slot,
          },
        ]);
        break;
      } catch (error) {
        if (error?.code !== 11000) throw error;
      }
    }
    if (!search) {
      return NextResponse.json(
        { error: "savedSearches.limitReached" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      {
        message: "savedSearches.created",
        id: String(search._id),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Saved search could not be created.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
