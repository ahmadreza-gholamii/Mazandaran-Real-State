import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isListingOwner } from "./listingAuthorization.mjs";

export const LISTING_ANALYTICS_COOKIE = "listing_visitor";
export const LISTING_ANALYTICS_COOKIE_MAX_AGE = 60 * 60 * 24 * 90;
export const LISTING_ANALYTICS_EVENT_TYPES = [
  "view",
  "phone_revealed",
  "phone_call_clicked",
];
const DAY_MS = 24 * 60 * 60 * 1000;

export function createVisitorCookieValue(secret) {
  if (!secret) throw new Error("Analytics signing secret is required.");
  const visitorId = randomBytes(32).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(`listing-visitor:${visitorId}`)
    .digest("base64url");
  return `${visitorId}.${signature}`;
}

export function readVisitorCookie(value, secret) {
  if (typeof value !== "string" || !secret) return null;
  const [visitorId, signature, ...extra] = value.split(".");
  if (
    extra.length ||
    !/^[\w-]{43}$/.test(visitorId || "") ||
    !/^[\w-]{43}$/.test(signature || "")
  ) {
    return null;
  }
  const expected = createHmac("sha256", secret)
    .update(`listing-visitor:${visitorId}`)
    .digest();
  const provided = Buffer.from(signature, "base64url");
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return null;
  }
  return visitorId;
}

export function hashVisitorId(visitorId, secret) {
  if (typeof visitorId !== "string" || !visitorId || !secret) {
    throw new Error("Analytics visitor and signing secret are required.");
  }
  return createHmac("sha256", secret)
    .update(`listing-analytics:${visitorId}`)
    .digest("hex");
}

export function isCrawler(userAgent = "") {
  return /(bot|crawler|spider|slurp|headless|preview|facebookexternalhit|whatsapp)/i.test(
    userAgent,
  );
}

export function isListingAnalyticsEventType(value) {
  return LISTING_ANALYTICS_EVENT_TYPES.includes(value);
}

export function getAnalyticsRange(range, now = new Date()) {
  const daysByRange = { "7d": 7, "30d": 30, "90d": 90 };
  const days = daysByRange[range];
  if (!days) return null;

  const endAt = new Date(now);
  const endDay = endAt.toISOString().slice(0, 10);
  const startAt = new Date(
    Date.UTC(
      endAt.getUTCFullYear(),
      endAt.getUTCMonth(),
      endAt.getUTCDate() - days + 1,
    ),
  );
  return {
    range,
    days,
    startAt,
    endAt,
    startDay: startAt.toISOString().slice(0, 10),
    endDay,
  };
}

export async function recordListingAnalyticsEvent({
  listingId,
  visitorHash,
  eventType,
  now,
  repository,
}) {
  const occurredAt = new Date(now);
  try {
    return await repository.withTransaction(async () => {
      await repository.createEvent({
        listingId,
        visitorHash,
        eventType,
        eventDay: occurredAt.toISOString().slice(0, 10),
        occurredAt,
      });
      if (eventType === "view") {
        await repository.incrementListingView(listingId);
      }
      return { status: "recorded" };
    });
  } catch (error) {
    if (error?.code === 11000) return { status: "duplicate" };
    throw error;
  }
}

export function canAccessAnalyticsScope(scope, user) {
  if (!user) return false;
  if (scope === "owner") return true;
  return scope === "platform" && user.role === "ADMIN";
}

export function shouldExcludeAnalyticsViewer(user, ownerId) {
  return Boolean(
    user && (user.role === "ADMIN" || isListingOwner(user._id, ownerId)),
  );
}

export function getOwnerAnalyticsListingFilter(userId) {
  if (!userId) throw new Error("An authenticated listing owner is required.");
  return { userId };
}

export async function loadListingAnalytics({
  AnalyticsEvent,
  listingIds,
  range,
}) {
  const match = {
    occurredAt: { $gte: range.startAt, $lte: range.endAt },
    eventDay: { $gte: range.startDay, $lte: range.endDay },
  };
  if (listingIds) match.listingId = { $in: listingIds };

  const [dailyRows, uniqueRows] = await Promise.all([
    AnalyticsEvent.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            listingId: "$listingId",
            day: "$eventDay",
            type: "$eventType",
          },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          listingId: "$_id.listingId",
          day: "$_id.day",
          type: "$_id.type",
          count: 1,
        },
      },
    ]),
    AnalyticsEvent.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            listingId: "$listingId",
            visitorHash: "$visitorHash",
          },
          hasView: {
            $max: {
              $cond: [{ $eq: ["$eventType", "view"] }, 1, 0],
            },
          },
          hasContact: {
            $max: {
              $cond: [{ $ne: ["$eventType", "view"] }, 1, 0],
            },
          },
        },
      },
      {
        $group: {
          _id: "$_id.listingId",
          views: { $sum: "$hasView" },
          contacts: { $sum: "$hasContact" },
          conversions: {
            $sum: { $multiply: ["$hasView", "$hasContact"] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          listingId: "$_id",
          views: 1,
          contacts: 1,
          conversions: 1,
        },
      },
    ]),
  ]);
  return { dailyRows, uniqueRows };
}

export function formatListingAnalytics({
  dailyRows,
  uniqueRows,
  listings,
  range,
  platform = false,
}) {
  const listingById = new Map(
    listings.map((listing) => [
      String(listing._id),
      { id: String(listing._id), title: listing.title },
    ]),
  );
  const statsByListing = new Map();
  const getStats = (listingId) => {
    const key = String(listingId);
    if (!statsByListing.has(key)) {
      statsByListing.set(key, {
        ...(listingById.get(key) || { id: key, title: "" }),
        views: 0,
        uniqueViews: 0,
        contacts: 0,
        uniqueContacts: 0,
      });
    }
    return statsByListing.get(key);
  };

  let totalViews = 0;
  let contactInteractions = 0;
  const viewsByDay = new Map();
  for (const row of dailyRows) {
    const listing = getStats(row.listingId);
    if (row.type === "view") {
      totalViews += row.count;
      listing.views += row.count;
      viewsByDay.set(row.day, (viewsByDay.get(row.day) || 0) + row.count);
    } else {
      contactInteractions += row.count;
      listing.contacts += row.count;
    }
  }

  let uniqueViews = 0;
  let uniqueConversions = 0;
  for (const row of uniqueRows) {
    const listing = getStats(row.listingId);
    uniqueViews += row.views;
    uniqueConversions += row.conversions;
    listing.uniqueViews += row.views;
    listing.uniqueContacts += row.contacts;
  }

  const dailyViews = Array.from({ length: range.days }, (_, index) => {
    const date = new Date(range.startAt.getTime() + index * DAY_MS)
      .toISOString()
      .slice(0, 10);
    return { date, views: viewsByDay.get(date) || 0 };
  });
  const topListings = [...statsByListing.values()]
    .sort(
      (left, right) =>
        right.views - left.views || right.contacts - left.contacts,
    )
    .slice(0, 5);
  const mostContacted = [...statsByListing.values()]
    .filter((listing) => listing.contacts > 0)
    .sort(
      (left, right) =>
        right.contacts - left.contacts || right.views - left.views,
    )
    .slice(0, 5);
  const positiveDailyViews = dailyRows
    .filter((row) => row.type === "view" && row.count > 0)
    .map((row) => row.count)
    .sort((left, right) => left - right);
  const middle = Math.floor(positiveDailyViews.length / 2);
  const median =
    positiveDailyViews.length === 0
      ? 0
      : positiveDailyViews.length % 2
        ? positiveDailyViews[middle]
        : (positiveDailyViews[middle - 1] + positiveDailyViews[middle]) / 2;
  const activityThreshold = Math.max(10, Math.ceil(median * 3));
  const highActivity = platform
    ? dailyRows
        .filter((row) => row.type === "view" && row.count >= activityThreshold)
        .map((row) => ({
          ...(listingById.get(String(row.listingId)) || {
            id: String(row.listingId),
            title: "",
          }),
          date: row.day,
          views: row.count,
        }))
        .sort((left, right) => right.views - left.views)
        .slice(0, 10)
    : [];

  return {
    totalViews,
    uniqueViews,
    contactInteractions,
    conversionRate:
      uniqueViews === 0
        ? 0
        : Math.round((uniqueConversions / uniqueViews) * 1000) / 10,
    dailyViews,
    topListings,
    mostContacted,
    highActivity,
    activityThreshold: platform ? activityThreshold : undefined,
  };
}
