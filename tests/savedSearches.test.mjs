import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSavedSearchListingFilter,
  buildSavedSearchPublicationFilter,
  buildSavedSearchURL,
  getSavedSearchOwnerFilter,
  isPublishableListing,
  validateSavedSearchInput,
} from "../src/utils/savedSearches.mjs";
import {
  buildListingFilter,
  parseListingFilters,
} from "../src/utils/listingFilters.mjs";
import SavedSearchMatch from "../src/models/SavedSearchMatch.js";
import SavedSearch from "../src/models/SavedSearch.js";

test("validates and normalizes saved search criteria", () => {
  const result = validateSavedSearchInput({
    name: "  Family home  ",
    criteria: {
      category: "apartment",
      transactionType: "sale",
      city: "sari",
      minPrice: "100",
      maxArea: 200,
      amenities: ["  Garden ", "Garden"],
      hasParking: true,
    },
  });

  assert.equal(result.error, undefined);
  assert.equal(result.data.name, "Family home");
  assert.deepEqual(result.data.criteria.amenities, ["Garden"]);
  assert.equal(result.data.criteria.minPrice, 100);
  assert.equal(result.data.criteria.maxPrice, null);
});

test("rejects unknown fields and invalid ranges", () => {
  assert.equal(
    validateSavedSearchInput({
      name: "Search",
      userId: "untrusted",
      criteria: {},
    }).error,
    "savedSearches.invalidInput",
  );
  assert.equal(
    validateSavedSearchInput({
      name: "Search",
      criteria: { minArea: 500, maxArea: 100 },
    }).error,
    "savedSearches.invalidInput",
  );
});

test("search filters require constrained listing values to exist", () => {
  const filter = buildSavedSearchListingFilter({
    category: "apartment",
    city: "sari",
    minBedrooms: 2,
    neighborhood: "Central",
    amenities: ["Garden"],
    hasParking: false,
  });

  assert.equal(filter.published, true);
  assert.deepEqual(filter.status, { $in: ["published", null] });
  assert.deepEqual(filter.category, "apartment");
  assert.deepEqual(filter.bedrooms, { $gte: 2 });
  assert.deepEqual(filter.amenities, { $all: ["Garden"] });
  assert.deepEqual(filter.hasParking, { $exists: true, $eq: false });
  assert.equal(filter.neighborhood.test("Central District"), true);
  assert.equal(filter.neighborhood.test("Other"), false);
});

test("publication matching only accepts published listings and respects criteria", () => {
  assert.equal(
    isPublishableListing({ published: false, status: "pending_review" }),
    false,
  );
  assert.equal(
    isPublishableListing({ published: true, status: "rejected" }),
    false,
  );
  const filter = buildSavedSearchPublicationFilter({
    _id: "listing-id",
    published: true,
    status: "published",
    category: "villa",
    transactionType: "sale",
    city: "sari",
    price: 250,
    area: 120,
    bedrooms: 3,
    amenities: ["Garden"],
    hasParking: true,
    hasElevator: false,
    title: "Green villa",
  });

  assert.ok(
    filter.$and.some((clause) =>
      clause.$or?.some((condition) => condition.category === "villa"),
    ),
  );
  assert.ok(
    filter.$and.some((clause) =>
      clause.$or?.some((condition) => condition.minPrice?.$lte === 250),
    ),
  );
  assert.ok(
    filter.$and.some((clause) => clause.$expr?.$setIsSubset),
  );
  assert.ok(
    filter.$and.some((clause) =>
      clause.$expr?.$or?.some((condition) => condition.$gte?.[0]?.$indexOfCP),
    ),
  );
});

test("saved searches can be rerun and public search supports preference criteria", () => {
  const href = buildSavedSearchURL({
    category: "apartment",
    city: "sari",
    amenities: ["Garden", "Pool"],
    hasParking: true,
  });
  const params = new URLSearchParams(href.split("?")[1]);
  assert.equal(params.get("category"), "apartment");
  assert.equal(params.getAll("amenity").length, 2);
  assert.equal(params.get("hasParking"), "true");

  const parsed = parseListingFilters(params);
  assert.equal(parsed.error, undefined);
  const filter = buildListingFilter({
    ...parsed.data,
    category: params.get("category"),
  });
  assert.deepEqual(filter.amenities, { $all: ["Garden", "Pool"] });
  assert.deepEqual(filter.hasParking, { $exists: true, $eq: true });
});

test("public preference filters normalize amenities and cap repeated values", () => {
  const parsed = parseListingFilters(
    new URLSearchParams("amenity=%20Garden%20&amenity=Pool"),
  );
  assert.deepEqual(parsed.data.amenities, ["Garden", "Pool"]);
  const tooMany = new URLSearchParams();
  for (let index = 0; index < 21; index += 1) {
    tooMany.append("amenity", "Garden");
  }
  assert.equal(parseListingFilters(tooMany).error, "api.invalidFilters");
});

test("saved search edits are scoped to the authenticated owner", () => {
  assert.deepEqual(getSavedSearchOwnerFilter("search-id", "owner-id"), {
    _id: "search-id",
    userId: "owner-id",
  });
  assert.throws(() => getSavedSearchOwnerFilter("search-id", null));
});

test("publication match records enforce one match per saved search and listing", () => {
  const uniqueIndex = SavedSearchMatch.schema.indexes().find(
    ([keys, options]) =>
      keys.searchId === 1 && keys.listingId === 1 && options.unique === true,
  );
  assert.ok(uniqueIndex);
});

test("saved-search slots enforce the per-owner limit under concurrent creates", () => {
  const uniqueSlotIndex = SavedSearch.schema.indexes().find(
    ([keys, options]) =>
      keys.userId === 1 && keys.slot === 1 && options.unique === true,
  );
  assert.ok(uniqueSlotIndex);
});
