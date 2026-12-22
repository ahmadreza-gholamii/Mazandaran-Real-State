import assert from "node:assert/strict";
import test from "node:test";
import {
  getPublicRecommendationFilter,
  recommendRelatedListings,
  scoreRelatedListing,
} from "../src/utils/listingRecommendations.mjs";

const subject = {
  _id: "current-listing",
  published: true,
  status: "published",
  city: "sari",
  neighborhood: "Central",
  transactionType: "sale",
  category: "apartment",
  price: 10_000,
  area: 100,
  bedrooms: 2,
  amenities: ["Balcony", "Parking"],
};

function candidate(overrides = {}) {
  return {
    _id: "related-listing",
    published: true,
    status: "published",
    city: "sari",
    neighborhood: "Central",
    transactionType: "sale",
    category: "apartment",
    price: 10_000,
    area: 100,
    bedrooms: 2,
    amenities: ["Balcony", "Parking"],
    ...overrides,
  };
}

test("scores explainable matches using real listing attributes", () => {
  const result = scoreRelatedListing(subject, candidate());
  assert.equal(result.score, 100);
  assert.ok(
    result.reasons.includes("details.recommendationReason.sameNeighborhood"),
  );
  assert.ok(
    result.reasons.includes("details.recommendationReason.similarPrice"),
  );
});

test("candidate filters exclude the current listing and non-public statuses", () => {
  const filter = getPublicRecommendationFilter(subject);
  assert.deepEqual(filter._id, { $ne: subject._id });
  assert.equal(filter.published, true);
  assert.deepEqual(filter.status, { $in: ["published", null] });
  assert.deepEqual(filter.city.$in.includes("sari"), true);
});

test("recommendations exclude current, sold, expired, pending, and non-public listings", () => {
  const results = recommendRelatedListings(subject, [
    candidate({ _id: subject._id }),
    candidate({ _id: "sold", status: "sold" }),
    candidate({ _id: "expired", status: "expired" }),
    candidate({ _id: "pending", published: false, status: "pending_review" }),
    candidate({ _id: "rejected", status: "rejected" }),
    candidate({ _id: "visible-listing" }),
  ]);
  assert.deepEqual(results.map(({ _id }) => _id), ["visible-listing"]);
  assert.equal(results[0].score, undefined);
  assert.ok(results[0].reasons.length > 0);
});

test("weak and empty matches stay out of the related section", () => {
  assert.deepEqual(recommendRelatedListings(subject, []), []);
  assert.deepEqual(
    recommendRelatedListings(
      subject,
      [
        candidate({
          _id: "unrelated",
          category: "office",
          neighborhood: "Far area",
          price: 1,
          area: 20,
          bedrooms: 0,
          amenities: [],
        }),
      ],
    ),
    [],
  );
});
