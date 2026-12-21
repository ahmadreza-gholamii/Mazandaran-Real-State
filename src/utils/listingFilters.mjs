import {
  CITY_VALUES,
  LEGACY_MAZANDARAN_CITY_VALUES,
  TRANSACTION_TYPES,
} from "../constants/listingOptions.mjs";
import { parseListingFilterInteger } from "./listingFields.mjs";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function parseListingFilters(searchParams) {
  const transactionType = searchParams.get("transactionType") || "";
  const requestedCity = searchParams.get("city") || "";
  const city = requestedCity === "mazandaran" ? "sari" : requestedCity;
  if (transactionType && !TRANSACTION_TYPES.includes(transactionType)) {
    return { error: "api.invalidTransactionType" };
  }
  if (city && !CITY_VALUES.includes(city)) {
    return { error: "api.invalidCity" };
  }

  const ranges = {};
  for (const [param, max] of [
    ["minPrice", Number.MAX_SAFE_INTEGER],
    ["maxPrice", Number.MAX_SAFE_INTEGER],
    ["minArea", 1_000_000],
    ["maxArea", 1_000_000],
    ["minBedrooms", 30],
  ]) {
    const parsed = parseListingFilterInteger(searchParams.get(param), { max });
    if (parsed.error) return { error: "api.invalidFilters" };
    ranges[param] = parsed.value;
  }
  if (
    ranges.minPrice !== null &&
    ranges.maxPrice !== null &&
    ranges.minPrice > ranges.maxPrice
  ) {
    return { error: "api.invalidFilters" };
  }
  if (
    ranges.minArea !== null &&
    ranges.maxArea !== null &&
    ranges.minArea > ranges.maxArea
  ) {
    return { error: "api.invalidFilters" };
  }

  return {
    data: {
      transactionType,
      city,
      ...ranges,
    },
  };
}

export function buildListingFilter({ category, query, ...filters }) {
  const filter = { published: true };
  const clauses = [];
  if (category) filter.category = category;
  filter.city = filters.city
    ? {
        $in:
          filters.city === "sari"
            ? ["sari", ...LEGACY_MAZANDARAN_CITY_VALUES]
            : [filters.city],
      }
    : { $in: [...CITY_VALUES, ...LEGACY_MAZANDARAN_CITY_VALUES] };

  if (filters.transactionType === "sale") {
    clauses.push({
      $or: [
        { transactionType: "sale" },
        { transactionType: { $exists: false } },
      ],
    });
  } else if (filters.transactionType) {
    filter.transactionType = filters.transactionType;
  }

  const priceRange = {};
  if (filters.minPrice !== null) priceRange.$gte = filters.minPrice;
  if (filters.maxPrice !== null) priceRange.$lte = filters.maxPrice;
  if (Object.keys(priceRange).length > 0) {
    if (filters.transactionType === "sale") {
      filter.price = priceRange;
    } else if (filters.transactionType === "rent") {
      filter.monthlyRent = priceRange;
    } else {
      clauses.push({
        $or: [
          { transactionType: "sale", price: priceRange },
          { transactionType: "rent", monthlyRent: priceRange },
          { transactionType: { $exists: false }, price: priceRange },
        ],
      });
    }
  }

  const areaRange = {};
  if (filters.minArea !== null) areaRange.$gte = filters.minArea;
  if (filters.maxArea !== null) areaRange.$lte = filters.maxArea;
  if (Object.keys(areaRange).length > 0) filter.area = areaRange;
  if (filters.minBedrooms !== null) {
    filter.bedrooms = { $gte: filters.minBedrooms };
  }

  if (query) {
    const search = new RegExp(escapeRegex(query), "i");
    clauses.push({
      $or: [
        { title: search },
        { realState: search },
        { description: search },
        { location: search },
        { neighborhood: search },
      ],
    });
  }
  if (clauses.length > 0) filter.$and = clauses;

  return filter;
}
