let visitorSessionRequest;

export async function trackListingEvent(listingId, eventType) {
  if (!visitorSessionRequest) {
    visitorSessionRequest = fetch("/api/analytics/visitor", {
      method: "POST",
    })
      .then((response) => {
        if (!response.ok) throw new Error("Analytics session unavailable.");
      })
      .catch((error) => {
        visitorSessionRequest = null;
        throw error;
      });
  }
  await visitorSessionRequest;

  const response = await fetch("/api/analytics/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ listingId, eventType }),
    keepalive: true,
  });
  if (!response.ok) throw new Error("Analytics event could not be recorded.");
}
