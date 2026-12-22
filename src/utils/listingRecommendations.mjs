import {
  LEGACY_MAZANDARAN_CITY_VALUES,
  PUBLIC_CITY_VALUES,
} from "../constants/listingOptions.mjs";

export const RELATED_LISTINGS_LIMIT = 4;
export const RELATED_LISTINGS_CANDIDATE_LIMIT = 100;
export const RELATED_LISTINGS_MIN_SCORE = 45;

const SCORE_WEIGHTS = {
  transactionType: 25,
  category: 20,
  location: 25,
  price: 15,
  area: 10,
  features: 5,
};

function comparablePrice(profile) {
  return profile.transactionType === "rent"
    ? profile.monthlyRent
    : profile.price;
}

function relativeSimilarity(first, second) {
  if (
    typeof first !== "number" ||
    !Number.isFinite(first) ||
    typeof second !== "number" ||
    !Number.isFinite(second)
  ) {
    return null;
  }
  const scale = Math.max(Math.abs(first), Math.abs(second));
  if (scale === 0) return 1;
  return Math.max(0, 1 - Math.abs(first - second) / scale);
}

function normalizeText(value) {
  return typeof value === "string" ? value.trim().toLocaleLowerCase() : "";
}

function normalizeTransactionType(profile) {
  return profile.transactionType || "sale";
}

export function getPublicRecommendationFilter(profile) {
  const transactionType = normalizeTransactionType(profile);
  const cities =
    profile.city === "sari"
      ? ["sari", ...LEGACY_MAZANDARAN_CITY_VALUES]
      : [profile.city];
  const filter = {
    _id: { $ne: profile._id },
    published: true,
    status: { $in: ["published", null] },
    city: { $in: cities.filter((city) => PUBLIC_CITY_VALUES.includes(city)) },
  };
  if (transactionType === "sale") {
    filter.$or = [
      { transactionType: "sale" },
      { transactionType: { $exists: false } },
    ];
  } else {
    filter.transactionType = transactionType;
  }
  return filter;
}

export function scoreRelatedListing(subject, candidate) {
  let score = 0;
  const reasons = [];
  const subjectTransaction = normalizeTransactionType(subject);
  const candidateTransaction = normalizeTransactionType(candidate);

  if (subjectTransaction === candidateTransaction) {
    score += SCORE_WEIGHTS.transactionType;
  }
  if (subject.category && subject.category === candidate.category) {
    score += SCORE_WEIGHTS.category;
    reasons.push("details.recommendationReason.sameCategory");
  }

  const sameCity =
    normalizeText(subject.city) === normalizeText(candidate.city) ||
    (["sari", ...LEGACY_MAZANDARAN_CITY_VALUES].includes(subject.city) &&
      ["sari", ...LEGACY_MAZANDARAN_CITY_VALUES].includes(candidate.city));
  const sameNeighborhood =
    sameCity &&
    normalizeText(subject.neighborhood) !== "" &&
    normalizeText(subject.neighborhood) ===
      normalizeText(candidate.neighborhood);
  if (sameCity) {
    score += sameNeighborhood ? SCORE_WEIGHTS.location : 15;
    reasons.push(
      sameNeighborhood
        ? "details.recommendationReason.sameNeighborhood"
        : "details.recommendationReason.sameCity",
    );
  }

  const subjectPrice = comparablePrice(subject);
  const candidatePrice = comparablePrice(candidate);
  if (subjectTransaction === candidateTransaction) {
    const priceSimilarity = relativeSimilarity(subjectPrice, candidatePrice);
    if (priceSimilarity !== null) {
      score += SCORE_WEIGHTS.price * priceSimilarity;
      if (priceSimilarity >= 0.6) {
        reasons.push("details.recommendationReason.similarPrice");
      }
    }
  }

  const areaSimilarity = relativeSimilarity(subject.area, candidate.area);
  if (areaSimilarity !== null) {
    score += SCORE_WEIGHTS.area * areaSimilarity;
    if (areaSimilarity >= 0.7) {
      reasons.push("details.recommendationReason.similarArea");
    }
  }

  let featureScore = 0;
  if (
    typeof subject.bedrooms === "number" &&
    typeof candidate.bedrooms === "number"
  ) {
    const bedroomSimilarity = Math.max(
      0,
      1 - Math.abs(subject.bedrooms - candidate.bedrooms) / 5,
    );
    featureScore += (3 / 5) * bedroomSimilarity;
    if (Math.abs(subject.bedrooms - candidate.bedrooms) <= 1) {
      reasons.push("details.recommendationReason.similarBedrooms");
    }
  }
  const subjectAmenities = new Set(
    (subject.amenities || []).map(normalizeText).filter(Boolean),
  );
  const candidateAmenities = new Set(
    (candidate.amenities || []).map(normalizeText).filter(Boolean),
  );
  if (subjectAmenities.size && candidateAmenities.size) {
    const shared = [...subjectAmenities].filter((value) =>
      candidateAmenities.has(value),
    );
    const unionSize = new Set([...subjectAmenities, ...candidateAmenities])
      .size;
    featureScore += (2 / 5) * (shared.length / unionSize);
    if (shared.length) {
      reasons.push("details.recommendationReason.sharedAmenities");
    }
  }
  score += SCORE_WEIGHTS.features * featureScore;

  return { score: Math.round(score * 100) / 100, reasons };
}

export function recommendRelatedListings(
  subject,
  candidates,
  {
    limit = RELATED_LISTINGS_LIMIT,
    minimumScore = RELATED_LISTINGS_MIN_SCORE,
  } = {},
) {
  if (!subject?._id || !Array.isArray(candidates)) return [];
  return candidates
    .filter(
      (candidate) =>
        String(candidate._id) !== String(subject._id) &&
        candidate.published === true &&
        (candidate.status === undefined ||
          candidate.status === null ||
          candidate.status === "published") &&
        PUBLIC_CITY_VALUES.includes(candidate.city) &&
        normalizeTransactionType(candidate) ===
          normalizeTransactionType(subject),
    )
    .map((candidate) => ({
      ...candidate,
      ...scoreRelatedListing(subject, candidate),
    }))
    .filter(({ score, category, reasons }) => {
      if (score < minimumScore) return false;
      const hasStrongCrossCategorySimilarity =
        score >= 65 &&
        reasons.some((reason) =>
          [
            "details.recommendationReason.sameNeighborhood",
            "details.recommendationReason.similarPrice",
            "details.recommendationReason.similarArea",
          ].includes(reason),
        );
      return category === subject.category || hasStrongCrossCategorySimilarity;
    })
    .sort(
      (first, second) =>
        second.score - first.score ||
        new Date(second.createdAt || 0) - new Date(first.createdAt || 0),
    )
    .slice(0, Math.max(0, Math.min(RELATED_LISTINGS_LIMIT, limit)))
    .map(({ score: _score, ...candidate }) => candidate);
}
