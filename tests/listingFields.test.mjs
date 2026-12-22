import assert from "node:assert/strict";
import test from "node:test";
import {
  CITY_OPTIONS,
  CITY_VALUES,
  LEGACY_MAZANDARAN_CITY_VALUES,
  POPULAR_CITY_VALUES,
} from "../src/constants/listingOptions.mjs";
import {
  buildListingFilter,
  parseListingFilters,
} from "../src/utils/listingFilters.mjs";
import { validateListingFields } from "../src/utils/listingFields.mjs";

const baseListing = {
  city: "babol",
  neighborhood: "Central",
  area: "100.5",
  bedrooms: "2",
  floor: "-1",
  hasParking: false,
  hasElevator: true,
};

test("validates sale and rent data with their different price fields", () => {
  const sale = validateListingFields({
    ...baseListing,
    transactionType: "sale",
    price: "۲,۵۰۰,۰۰۰",
  });
  assert.equal(sale.data.price, 2500000);
  assert.equal(sale.data.monthlyRent, null);
  assert.equal(sale.data.area, 100.5);
  assert.equal(sale.data.floor, -1);

  const rent = validateListingFields({
    ...baseListing,
    transactionType: "rent",
    deposit: "0",
    monthlyRent: "45,000",
  });
  assert.equal(rent.data.price, null);
  assert.equal(rent.data.deposit, 0);
  assert.equal(rent.data.monthlyRent, 45000);
});

test("validates listings without a map location", () => {
  const listing = validateListingFields({
    ...baseListing,
    transactionType: "sale",
    price: "1000",
  });

  assert.equal(listing.error, undefined);
  assert.equal("coordinates" in listing.data, false);
});

test("rejects missing rent amounts", () => {
  const rent = validateListingFields({
    ...baseListing,
    transactionType: "rent",
    deposit: "0",
    monthlyRent: "0",
  });
  assert.equal(rent.error, "api.invalidPrice");
});

test("parses search filters and queries rent by monthly rent", () => {
  const parsed = parseListingFilters(
    new URLSearchParams(
      "city=babol&transactionType=rent&minPrice=20000&maxPrice=50000&minArea=80&minBedrooms=2",
    ),
  );
  assert.equal(parsed.error, undefined);
  const filter = buildListingFilter(parsed.data);
  assert.deepEqual(filter.status, { $in: ["published", null] });
  assert.equal(filter.published, true);
  assert.deepEqual(filter.city, { $in: ["babol"] });
  assert.deepEqual(filter.monthlyRent, { $gte: 20000, $lte: 50000 });
  assert.deepEqual(filter.area, { $gte: 80 });
  assert.deepEqual(filter.bedrooms, { $gte: 2 });
});

test("limits city filters to Mazandaran cities", () => {
  assert.equal(CITY_OPTIONS.length, 15);
  assert.equal(new Set(CITY_VALUES).size, 15);
  assert.equal(POPULAR_CITY_VALUES.length, 6);
  assert.ok(POPULAR_CITY_VALUES.every((city) => CITY_VALUES.includes(city)));

  const invalidFilter = parseListingFilters(new URLSearchParams("city=tehran"));
  assert.equal(invalidFilter.error, "api.invalidCity");

  const allCities = parseListingFilters(new URLSearchParams());
  const publicFilter = buildListingFilter(allCities.data);
  assert.deepEqual(publicFilter.city.$in, [
    ...CITY_VALUES,
    ...LEGACY_MAZANDARAN_CITY_VALUES,
  ]);
  const sariFilter = buildListingFilter({
    ...allCities.data,
    city: "sari",
  });
  assert.deepEqual(sariFilter.city.$in, ["sari", "mazandaran"]);
});

test("includes legacy listings in sale filters and escapes free-text search", () => {
  const filter = buildListingFilter({
    transactionType: "sale",
    minPrice: 1,
    maxPrice: null,
    minArea: null,
    maxArea: null,
    minBedrooms: null,
    city: "",
    category: "",
    query: "[",
  });
  assert.deepEqual(filter.price, { $gte: 1 });
  assert.equal(filter.$and[0].$or[1].transactionType.$exists, false);
  assert.equal(filter.$and[1].$or[0].title.source, "\\[");
});
