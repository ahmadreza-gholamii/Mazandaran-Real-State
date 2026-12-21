import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessAnalyticsScope,
  createVisitorCookieValue,
  formatListingAnalytics,
  getAnalyticsRange,
  getOwnerAnalyticsListingFilter,
  hashVisitorId,
  isCrawler,
  readVisitorCookie,
  recordListingAnalyticsEvent,
  shouldExcludeAnalyticsViewer,
} from "../src/utils/listingAnalytics.mjs";
import {
  consumeAnalyticsRateLimit,
  hashAnalyticsRateLimitKey,
} from "../src/utils/listingAnalyticsRateLimit.mjs";

const now = new Date("2026-12-21T17:00:00.000Z");
const secret = "test-analytics-secret";

function createAnalyticsRepository() {
  const events = new Set();
  const state = { views: 0, contacts: 0 };
  return {
    events,
    state,
    withTransaction: (callback) => callback(),
    createEvent: async (event) => {
      const key = [
        event.listingId,
        event.visitorHash,
        event.eventType,
        event.eventDay,
      ].join(":");
      if (events.has(key)) {
        const error = new Error("Duplicate analytics event.");
        error.code = 11000;
        throw error;
      }
      events.add(key);
      if (event.eventType === "view") state.views += 1;
      else state.contacts += 1;
    },
    incrementListingView: async () => {},
  };
}

test("signs anonymous visitor cookies and hashes identifiers without exposing them", () => {
  const cookie = createVisitorCookieValue(secret);
  const visitorId = readVisitorCookie(cookie, secret);
  assert.match(visitorId, /^[\w-]{43}$/);
  assert.equal(readVisitorCookie(cookie, "different-secret"), null);
  assert.equal(readVisitorCookie(`${visitorId}.invalid`, secret), null);
  assert.equal(
    hashVisitorId(visitorId, secret),
    hashVisitorId(visitorId, secret),
  );
  assert.notEqual(hashVisitorId(visitorId, secret), visitorId);
});

test("filters obvious crawlers without retaining their user-agent", () => {
  assert.equal(isCrawler("Googlebot/2.1"), true);
  assert.equal(isCrawler("Mozilla/5.0 Chrome/131.0"), false);
  assert.equal(isCrawler(""), false);
});

test("accepts only configured analytics ranges and builds UTC day windows", () => {
  const range = getAnalyticsRange("7d", now);
  assert.equal(range.startDay, "2026-12-15");
  assert.equal(range.endDay, "2026-12-21");
  assert.equal(range.days, 7);
  assert.equal(getAnalyticsRange("all", now), null);
});

test("deduplicates repeated daily views while counting a distinct visitor", async () => {
  const repository = createAnalyticsRepository();
  const firstView = {
    listingId: "listing-1",
    visitorHash: "visitor-1",
    eventType: "view",
    now,
    repository,
  };
  assert.deepEqual(await recordListingAnalyticsEvent(firstView), {
    status: "recorded",
  });
  assert.deepEqual(await recordListingAnalyticsEvent(firstView), {
    status: "duplicate",
  });
  assert.deepEqual(
    await recordListingAnalyticsEvent({
      ...firstView,
      visitorHash: "visitor-2",
    }),
    { status: "recorded" },
  );
  assert.equal(repository.state.views, 2);
  assert.equal(repository.events.size, 2);
});

test("records contact actions once per visitor-day without inflating views", async () => {
  const repository = createAnalyticsRepository();
  const event = {
    listingId: "listing-1",
    visitorHash: "visitor-1",
    eventType: "phone_revealed",
    now,
    repository,
  };
  assert.deepEqual(await recordListingAnalyticsEvent(event), {
    status: "recorded",
  });
  assert.deepEqual(await recordListingAnalyticsEvent(event), {
    status: "duplicate",
  });
  assert.equal(repository.state.contacts, 1);
  assert.equal(repository.state.views, 0);
});

test("counts a visitor again on a different UTC day", async () => {
  const repository = createAnalyticsRepository();
  const event = {
    listingId: "listing-1",
    visitorHash: "visitor-1",
    eventType: "view",
    now,
    repository,
  };
  await recordListingAnalyticsEvent(event);
  assert.deepEqual(
    await recordListingAnalyticsEvent({
      ...event,
      now: new Date("2026-12-22T00:01:00.000Z"),
    }),
    { status: "recorded" },
  );
  assert.equal(repository.state.views, 2);
});

test("applies persistent IP limits using only a keyed hash", async () => {
  const records = new Map();
  const RateLimitModel = {
    async findOneAndUpdate({ _id }, pipeline) {
      const current = records.get(_id);
      const set = pipeline[0].$set;
      const resetAfter = set.windowStartedAt.$cond[0].$lte[2];
      const reset = !current || current.windowStartedAt <= resetAfter;
      const record = {
        windowStartedAt: reset
          ? set.windowStartedAt.$cond[1]
          : current.windowStartedAt,
        count: reset ? 1 : current.count + 1,
        expiresAt: set.expiresAt,
      };
      records.set(_id, record);
      return record;
    },
  };
  const key = hashAnalyticsRateLimitKey("203.0.113.8", "event", secret);
  assert.notEqual(key, "203.0.113.8");
  assert.equal(
    await consumeAnalyticsRateLimit({
      address: "203.0.113.8",
      kind: "event",
      limit: 2,
      now,
      secret,
      RateLimitModel,
    }),
    true,
  );
  assert.equal(
    await consumeAnalyticsRateLimit({
      address: "203.0.113.8",
      kind: "event",
      limit: 2,
      now,
      secret,
      RateLimitModel,
    }),
    true,
  );
  assert.equal(
    await consumeAnalyticsRateLimit({
      address: "203.0.113.8",
      kind: "event",
      limit: 2,
      now,
      secret,
      RateLimitModel,
    }),
    false,
  );
  assert.equal(records.has("203.0.113.8"), false);
});

test("protects analytics scopes and filters owner listings by authenticated ID", () => {
  assert.equal(canAccessAnalyticsScope("owner", null), false);
  assert.equal(
    canAccessAnalyticsScope("owner", { _id: "user-1", role: "USER" }),
    true,
  );
  assert.equal(
    canAccessAnalyticsScope("platform", { _id: "user-1", role: "USER" }),
    false,
  );
  assert.equal(
    canAccessAnalyticsScope("platform", { _id: "admin-1", role: "ADMIN" }),
    true,
  );
  assert.equal(canAccessAnalyticsScope("unknown", { role: "ADMIN" }), false);
  assert.equal(shouldExcludeAnalyticsViewer(null, "owner-1"), false);
  assert.equal(
    shouldExcludeAnalyticsViewer(
      { _id: "owner-1", role: "USER" },
      "owner-1",
    ),
    true,
  );
  assert.equal(
    shouldExcludeAnalyticsViewer(
      { _id: "admin-1", role: "ADMIN" },
      "owner-1",
    ),
    true,
  );
  assert.deepEqual(getOwnerAnalyticsListingFilter("owner-1"), {
    userId: "owner-1",
  });
  assert.throws(() => getOwnerAnalyticsListingFilter(null));
});

test("aggregates unique views, contact conversion, daily charts, and activity flags", () => {
  const report = formatListingAnalytics({
    dailyRows: [
      { listingId: "listing-1", day: "2026-12-21", type: "view", count: 30 },
      { listingId: "listing-2", day: "2026-12-21", type: "view", count: 1 },
      { listingId: "listing-3", day: "2026-12-21", type: "view", count: 1 },
      { listingId: "listing-4", day: "2026-12-21", type: "view", count: 1 },
      {
        listingId: "listing-1",
        day: "2026-12-21",
        type: "phone_revealed",
        count: 2,
      },
      {
        listingId: "listing-1",
        day: "2026-12-21",
        type: "phone_call_clicked",
        count: 1,
      },
    ],
    uniqueRows: [
      {
        listingId: "listing-1",
        views: 2,
        contacts: 2,
        conversions: 2,
      },
      { listingId: "listing-2", views: 1, contacts: 0, conversions: 0 },
      { listingId: "listing-3", views: 1, contacts: 0, conversions: 0 },
      { listingId: "listing-4", views: 1, contacts: 0, conversions: 0 },
    ],
    listings: [
      { _id: "listing-1", title: "First" },
      { _id: "listing-2", title: "Second" },
      { _id: "listing-3", title: "Third" },
      { _id: "listing-4", title: "Fourth" },
    ],
    range: {
      days: 2,
      startAt: new Date("2026-12-20T00:00:00.000Z"),
    },
    platform: true,
  });

  assert.equal(report.totalViews, 33);
  assert.equal(report.uniqueViews, 5);
  assert.equal(report.contactInteractions, 3);
  assert.equal(report.conversionRate, 40);
  assert.deepEqual(report.dailyViews, [
    { date: "2026-12-20", views: 0 },
    { date: "2026-12-21", views: 33 },
  ]);
  assert.equal(report.topListings[0].title, "First");
  assert.equal(report.mostContacted[0].contacts, 3);
  assert.equal(report.highActivity[0].views, 30);
});
