"use client";

import { useEffect, useRef } from "react";
import { trackListingEvent } from "@/utils/listingAnalyticsClient";

function ListingViewTracker({ listingId, enabled }) {
  const lastTrackedListingId = useRef(null);

  useEffect(() => {
    if (!enabled || !listingId || lastTrackedListingId.current === listingId) {
      return;
    }
    lastTrackedListingId.current = listingId;
    trackListingEvent(listingId, "view").catch(() => {});
  }, [enabled, listingId]);

  return null;
}

export default ListingViewTracker;
