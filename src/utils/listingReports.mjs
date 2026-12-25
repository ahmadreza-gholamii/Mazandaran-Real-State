import {
  LISTING_REPORT_REASONS,
  LISTING_REPORT_STATUSES,
  LISTING_REPORT_TRANSITIONS,
} from "../constants/listingReports.mjs";
import { hashRateLimitKey } from "./passwordResetRateLimit.mjs";
import { isPubliclyPublishedListing } from "./listingStatus.mjs";

export {
  LISTING_REPORT_REASONS,
  LISTING_REPORT_STATUSES,
  LISTING_REPORT_TRANSITIONS,
};

export function validateListingReportInput(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (key) => !["listingId", "reason", "details"].includes(key),
    ) ||
    typeof input.listingId !== "string" ||
    !/^[a-f\d]{24}$/i.test(input.listingId) ||
    !LISTING_REPORT_REASONS.includes(input.reason) ||
    (input.details !== undefined &&
      (typeof input.details !== "string" || input.details.length > 1000))
  ) {
    return { error: "reports.invalidInput" };
  }
  return {
    data: {
      listingId: input.listingId,
      reason: input.reason,
      details: input.details?.trim() || "",
    },
  };
}

export function validateListingReportReview(input, currentStatus) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((key) => !["status", "note"].includes(key)) ||
    !LISTING_REPORT_STATUSES.includes(input.status) ||
    !LISTING_REPORT_TRANSITIONS[currentStatus]?.includes(input.status) ||
    (input.note !== undefined &&
      (typeof input.note !== "string" || input.note.length > 500))
  ) {
    return { error: "reports.invalidReview" };
  }
  return {
    data: {
      status: input.status,
      note: input.note?.trim() || "",
    },
  };
}

export function canManageListingReports(role) {
  return role === "ADMIN";
}

export function canSubmitListingReport(user, listing) {
  return Boolean(
    user?._id &&
    user.role !== "ADMIN" &&
    listing?._id &&
    isPubliclyPublishedListing(listing) &&
    String(user._id) !== String(listing.userId),
  );
}

export function listingReportRateLimitKey(userId, secret) {
  if (!userId || !secret) {
    throw new Error(
      "An authenticated reporter and server secret are required.",
    );
  }
  return hashRateLimitKey(`listing-report:user:${userId}`, secret);
}
