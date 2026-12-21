export function isListingOwner(userId, listingOwnerId) {
  return Boolean(
    userId &&
      listingOwnerId &&
      String(userId) === String(listingOwnerId),
  );
}

export function canReviewListing(userRole, reviewerId, listingOwnerId) {
  return (
    userRole === "ADMIN" &&
    (!listingOwnerId || !isListingOwner(reviewerId, listingOwnerId))
  );
}
