export const LISTING_REPORT_REASONS = Object.freeze([
  "incorrect_information",
  "duplicate_listing",
  "suspicious_contact",
  "misleading_images",
  "sold_or_unavailable",
  "other",
]);

export const LISTING_REPORT_STATUSES = Object.freeze([
  "new",
  "under_review",
  "resolved",
  "dismissed",
]);

export const LISTING_REPORT_TRANSITIONS = Object.freeze({
  new: Object.freeze(["under_review", "resolved", "dismissed"]),
  under_review: Object.freeze(["resolved", "dismissed"]),
  resolved: Object.freeze(["under_review"]),
  dismissed: Object.freeze(["under_review"]),
});
