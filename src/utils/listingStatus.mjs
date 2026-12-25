export const LISTING_STATUSES = Object.freeze([
  "pending_review",
  "needs_revision",
  "rejected",
  "published",
  "sold",
  "expired",
]);

export function getPublicListingFilter(criteria = {}) {
  return {
    ...criteria,
    published: true,
    status: { $in: ["published", null] },
  };
}

export function isPubliclyPublishedListing(listing) {
  return (
    listing?.published === true &&
    (listing.status === undefined ||
      listing.status === null ||
      listing.status === "published")
  );
}

const ADMIN_REVIEW_STATUSES = new Set([
  "published",
  "needs_revision",
  "rejected",
]);

export function getListingStatus(profile) {
  if (profile?.published === true) return "published";
  if (LISTING_STATUSES.includes(profile?.status)) return profile.status;
  return "pending_review";
}

export function canOwnerEditListing(profile) {
  return !["rejected", "sold", "expired"].includes(getListingStatus(profile));
}

export function getResubmissionFields() {
  return {
    status: "pending_review",
    published: false,
    reviewReason: "",
  };
}

export function getPendingReviewFilter(profileId, adminId) {
  return {
    _id: profileId,
    published: { $ne: true },
    userId: { $ne: adminId },
    $or: [
      { status: "pending_review" },
      { status: "draft" },
      { status: { $exists: false } },
    ],
  };
}

export function getOwnerEditableFilter(profileId, userId) {
  return {
    _id: profileId,
    userId,
    $or: [
      { published: true },
      { status: { $in: ["pending_review", "needs_revision", "published"] } },
      { status: "draft", published: false },
      { status: { $exists: false }, published: false },
    ],
  };
}

export function getOwnerStatusFilter(profileId, userId, currentStatus) {
  return {
    _id: profileId,
    userId,
    ...(currentStatus === "published"
      ? { $or: [{ published: true }, { status: "published" }] }
      : { status: currentStatus, published: { $ne: true } }),
  };
}

export function validateReviewDecision(status, reason) {
  if (!ADMIN_REVIEW_STATUSES.has(status)) {
    return { error: "api.invalidListingStatus" };
  }

  const normalizedReason = typeof reason === "string" ? reason.trim() : "";
  if (
    (status === "needs_revision" || status === "rejected") &&
    (!normalizedReason || normalizedReason.length > 1000)
  ) {
    return { error: "api.invalidReviewReason" };
  }
  if (normalizedReason.length > 1000) {
    return { error: "api.invalidReviewReason" };
  }

  return {
    data: {
      status,
      published: status === "published",
      reviewReason: status === "published" ? "" : normalizedReason,
    },
    comment: normalizedReason,
  };
}

export function validateOwnerStatusChange(currentStatus, nextStatus) {
  if (currentStatus === "published") {
    if (nextStatus !== "sold" && nextStatus !== "expired") {
      return { error: "api.invalidListingStatus" };
    }
    return {
      data: {
        status: nextStatus,
        published: false,
        reviewReason: "",
      },
    };
  }

  if (
    (currentStatus === "sold" || currentStatus === "expired") &&
    nextStatus === "published"
  ) {
    return {
      data: {
        status: "published",
        published: true,
        reviewReason: "",
      },
    };
  }

  return { error: "api.invalidListingStatus" };
}
