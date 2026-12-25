import "server-only";
import Profile from "@/models/Profile";
import connectDB from "@/utils/connectDB";
import {
  buildListingFilter,
  parseListingFilters,
} from "@/utils/listingFilters.mjs";

const categories = ["villa", "apartment", "store", "office"];
const sortOptions = {
  createdAt_desc: { createdAt: -1 },
  createdAt_asc: { createdAt: 1 },
  constructionDate_desc: { constructionDate: -1 },
  constructionDate_asc: { constructionDate: 1 },
  views_desc: { views: -1, createdAt: -1 },
};

function toURLSearchParams(input = {}) {
  if (input instanceof URLSearchParams) return input;
  const params = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(input)) {
    if (Array.isArray(rawValue)) {
      for (const value of rawValue) {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      }
    } else if (rawValue !== undefined && rawValue !== null) {
      params.set(key, String(rawValue));
    }
  }
  return params;
}

export async function getPublicListings(input, { defaultLimit = 9 } = {}) {
  const searchParams = toURLSearchParams(input);
  const query = searchParams.get("q")?.trim().slice(0, 100) || "";
  const category = searchParams.get("category") || "";
  if (category && !categories.includes(category)) {
    return { error: "api.invalidCategory", data: [], pagination: null };
  }

  const parsedFilters = parseListingFilters(searchParams);
  if (parsedFilters.error) {
    return { error: parsedFilters.error, data: [], pagination: null };
  }

  const requestedPage = Number(searchParams.get("page"));
  const requestedLimit = Number(searchParams.get("limit"));
  const pageNumber =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const limit =
    Number.isSafeInteger(requestedLimit) && requestedLimit > 0
      ? Math.min(50, requestedLimit)
      : defaultLimit;
  const sortKey = searchParams.get("sort") || "createdAt_desc";
  const sort = sortOptions[sortKey] || sortOptions.createdAt_desc;
  const filter = buildListingFilter({
    ...parsedFilters.data,
    category,
    query,
  });

  await connectDB();
  const total = await Profile.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(pageNumber, totalPages);
  const profiles = await Profile.find(filter)
    .select("-userId -phone -images.publicId -coordinates -reviewReason")
    .sort({ ...sort, _id: sort.createdAt || sort.constructionDate })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return {
    data: profiles.map((profile) => ({
      ...profile,
      _id: String(profile._id),
    })),
    pagination: { page, limit, total, totalPages },
  };
}
