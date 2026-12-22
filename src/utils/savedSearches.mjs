import {
  CITY_VALUES,
  LEGACY_MAZANDARAN_CITY_VALUES,
  TRANSACTION_TYPES,
} from "../constants/listingOptions.mjs";
import { buildListingFilter, parseListingFilters } from "./listingFilters.mjs";

const CATEGORIES = ["villa", "apartment", "store", "office"];
const CRITERIA_FIELDS = new Set([
  "category",
  "transactionType",
  "city",
  "neighborhood",
  "minPrice",
  "maxPrice",
  "minArea",
  "maxArea",
  "minBedrooms",
  "amenities",
  "hasParking",
  "hasElevator",
  "q",
]);
const NUMBER_FIELDS = [
  "minPrice",
  "maxPrice",
  "minArea",
  "maxArea",
  "minBedrooms",
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFilterFromCriteria(criteria) {
  const searchParams = new URLSearchParams();
  for (const field of [
    "transactionType",
    "city",
    ...NUMBER_FIELDS,
  ]) {
    if (criteria[field] !== null && criteria[field] !== "") {
      searchParams.set(field, String(criteria[field]));
    }
  }
  const parsed = parseListingFilters(searchParams);
  if (parsed.error) throw new Error("Saved search criteria must be validated.");

  const filter = buildListingFilter({
    ...parsed.data,
    category: criteria.category,
    query: criteria.q,
    neighborhood: criteria.neighborhood,
    amenities: criteria.amenities,
    hasParking: criteria.hasParking,
    hasElevator: criteria.hasElevator,
  });
  if (criteria.neighborhood) {
    filter.neighborhood = new RegExp(
      escapeRegex(criteria.neighborhood),
      "i",
    );
  }
  if (criteria.amenities.length) filter.amenities = { $all: criteria.amenities };
  if (criteria.hasParking !== null) {
    filter.hasParking = { $exists: true, $eq: criteria.hasParking };
  }
  if (criteria.hasElevator !== null) {
    filter.hasElevator = { $exists: true, $eq: criteria.hasElevator };
  }
  return filter;
}

function parseOptionalBoolean(value) {
  if (value === undefined || value === null || value === "") return null;
  return typeof value === "boolean" ? value : undefined;
}

export function validateSavedSearchInput(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((key) => !["name", "criteria"].includes(key)) ||
    typeof input.name !== "string" ||
    !input.name.trim() ||
    input.name.trim().length > 60 ||
    !input.criteria ||
    typeof input.criteria !== "object" ||
    Array.isArray(input.criteria) ||
    Object.keys(input.criteria).some((key) => !CRITERIA_FIELDS.has(key))
  ) {
    return { error: "savedSearches.invalidInput" };
  }

  const raw = input.criteria;
  for (const field of ["category", "transactionType", "city"]) {
    if (
      raw[field] !== undefined &&
      raw[field] !== null &&
      raw[field] !== "" &&
      typeof raw[field] !== "string"
    ) {
      return { error: "savedSearches.invalidInput" };
    }
  }
  const category = raw.category || "";
  const transactionType = raw.transactionType || "";
  const requestedCity = raw.city || "";
  const city = requestedCity === "mazandaran" ? "sari" : requestedCity;
  const neighborhood = raw.neighborhood?.trim?.() || "";
  const q = raw.q?.trim?.() || "";
  if (
    (category && !CATEGORIES.includes(category)) ||
    (transactionType && !TRANSACTION_TYPES.includes(transactionType)) ||
    (city && !CITY_VALUES.includes(city)) ||
    typeof raw.neighborhood !== "undefined" &&
      (typeof raw.neighborhood !== "string" || raw.neighborhood.length > 100) ||
    typeof raw.q !== "undefined" &&
      (typeof raw.q !== "string" || raw.q.length > 100)
  ) {
    return { error: "savedSearches.invalidInput" };
  }

  const searchParams = new URLSearchParams();
  if (transactionType) searchParams.set("transactionType", transactionType);
  if (city) searchParams.set("city", city);
  for (const field of NUMBER_FIELDS) {
    const value = raw[field];
    if (value !== undefined && value !== null && value !== "") {
      if (
        (typeof value !== "number" && typeof value !== "string") ||
        !/^\d+$/.test(String(value))
      ) {
        return { error: "savedSearches.invalidInput" };
      }
      searchParams.set(field, String(value));
    }
  }
  const parsed = parseListingFilters(searchParams);
  if (parsed.error) return { error: "savedSearches.invalidInput" };

  const amenities = raw.amenities === undefined ? [] : raw.amenities;
  if (
    !Array.isArray(amenities) ||
    amenities.length > 20 ||
    amenities.some(
      (item) => typeof item !== "string" || !item.trim() || item.trim().length > 100,
    )
  ) {
    return { error: "savedSearches.invalidInput" };
  }
  const hasParking = parseOptionalBoolean(raw.hasParking);
  const hasElevator = parseOptionalBoolean(raw.hasElevator);
  if (
    (raw.hasParking !== undefined && hasParking === undefined) ||
    (raw.hasElevator !== undefined && hasElevator === undefined)
  ) {
    return { error: "savedSearches.invalidInput" };
  }

  return {
    data: {
      name: input.name.trim(),
      criteria: {
        category,
        transactionType,
        city,
        neighborhood,
        ...parsed.data,
        amenities: [...new Set(amenities.map((item) => item.trim()))],
        hasParking,
        hasElevator,
        q,
      },
    },
  };
}

export function buildSavedSearchListingFilter(search) {
  const criteria = search.criteria || search;
  return buildFilterFromCriteria({
    category: criteria.category || "",
    transactionType: criteria.transactionType || "",
    city: criteria.city || "",
    neighborhood: criteria.neighborhood || "",
    minPrice: criteria.minPrice ?? null,
    maxPrice: criteria.maxPrice ?? null,
    minArea: criteria.minArea ?? null,
    maxArea: criteria.maxArea ?? null,
    minBedrooms: criteria.minBedrooms ?? null,
    amenities: criteria.amenities || [],
    hasParking: criteria.hasParking ?? null,
    hasElevator: criteria.hasElevator ?? null,
    q: criteria.q || "",
  });
}

export function isPublishableListing(listing) {
  return (
    listing?.published === true &&
    (listing.status === undefined ||
      listing.status === null ||
      listing.status === "published")
  );
}

export function buildSavedSearchPublicationFilter(listing) {
  if (!isPublishableListing(listing)) return null;

  const clauses = [];
  const optionalEqual = (field, value) => {
    clauses.push({
      $or: [{ [field]: null }, { [field]: "" }, { [field]: value }],
    });
  };
  const optionalAtMost = (field, value) => {
    clauses.push({
      $or: [{ [field]: null }, { [field]: { $lte: value } }],
    });
  };
  const optionalAtLeast = (field, value) => {
    clauses.push({
      $or: [{ [field]: null }, { [field]: { $gte: value } }],
    });
  };

  if (listing.category) optionalEqual("category", listing.category);
  if (listing.transactionType) {
    const types =
      listing.transactionType === "sale"
        ? ["sale", null]
        : [listing.transactionType, null];
    clauses.push({ transactionType: { $in: ["", ...types] } });
  }
  if (listing.city) {
    const cities =
      listing.city === "sari"
        ? ["sari", ...LEGACY_MAZANDARAN_CITY_VALUES]
        : [listing.city];
    clauses.push({
      $or: [
        { city: null },
        { city: "" },
        { city: { $in: cities } },
      ],
    });
  }
  if (listing.neighborhood) {
    clauses.push({
      $or: [
        { neighborhood: null },
        { neighborhood: "" },
        {
          neighborhood: new RegExp(
            escapeRegex(String(listing.neighborhood)),
            "i",
          ),
        },
      ],
    });
  }

  const price =
    listing.transactionType === "rent"
      ? listing.monthlyRent
      : listing.price;
  if (typeof price === "number") {
    optionalAtMost("minPrice", price);
    optionalAtLeast("maxPrice", price);
  } else {
    clauses.push({ minPrice: null }, { maxPrice: null });
  }
  if (typeof listing.area === "number") {
    optionalAtMost("minArea", listing.area);
    optionalAtLeast("maxArea", listing.area);
  } else {
    clauses.push({ minArea: null }, { maxArea: null });
  }
  if (typeof listing.bedrooms === "number") {
    optionalAtMost("minBedrooms", listing.bedrooms);
  } else {
    clauses.push({ minBedrooms: null });
  }

  const listingAmenities = Array.isArray(listing.amenities)
    ? listing.amenities
    : [];
  clauses.push({
    $expr: {
      $setIsSubset: [
        { $ifNull: ["$amenities", []] },
        { $literal: listingAmenities },
      ],
    },
  });

  for (const field of ["hasParking", "hasElevator"]) {
    if (typeof listing[field] === "boolean") {
      optionalEqual(field, listing[field]);
    } else {
      clauses.push({ [field]: null });
    }
  }

  const searchableText = [
    listing.title,
    listing.realState,
    listing.description,
    listing.location,
    listing.neighborhood,
  ]
    .filter((value) => typeof value === "string")
    .join(" ")
    .toLowerCase();
  clauses.push({
    $expr: {
      $or: [
        { $eq: [{ $ifNull: ["$q", ""] }, ""] },
        {
          $gte: [
            {
              $indexOfCP: [
                { $literal: searchableText },
                { $toLower: { $ifNull: ["$q", ""] } },
              ],
            },
            0,
          ],
        },
      ],
    },
  });

  return { $and: clauses };
}

export function buildSavedSearchURL(search) {
  const criteria = search.criteria || search;
  const params = new URLSearchParams();
  for (const field of [
    "category",
    "transactionType",
    "city",
    "minPrice",
    "maxPrice",
    "minArea",
    "maxArea",
    "minBedrooms",
    "neighborhood",
    "q",
  ]) {
    if (criteria[field] !== undefined && criteria[field] !== null && criteria[field] !== "") {
      params.set(field, String(criteria[field]));
    }
  }
  for (const amenity of criteria.amenities || []) {
    params.append("amenity", amenity);
  }
  if (typeof criteria.hasParking === "boolean") {
    params.set("hasParking", String(criteria.hasParking));
  }
  if (typeof criteria.hasElevator === "boolean") {
    params.set("hasElevator", String(criteria.hasElevator));
  }
  return `/buy-residential?${params.toString()}`;
}

export function getSavedSearchOwnerFilter(searchId, userId) {
  if (!searchId || !userId) {
    throw new Error("A saved search and authenticated owner are required.");
  }
  return { _id: searchId, userId };
}
