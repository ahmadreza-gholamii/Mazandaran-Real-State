import {
  consumeFixedWindow,
  hashRateLimitKey,
} from "./passwordResetRateLimit.mjs";

export const LISTING_ANALYTICS_EVENT_LIMIT = 120;
export const LEAD_CONTACT_EVENT_LIMIT = 40;

export function getAnalyticsClientAddress(headers) {
  const platformAddress =
    headers.get("x-vercel-forwarded-for") ||
    headers.get("cf-connecting-ip");
  const realAddress = headers.get("x-real-ip");
  const forwardedAddress = headers.get("x-forwarded-for");
  return (
    platformAddress?.split(",")[0]?.trim() ||
    realAddress?.trim() ||
    forwardedAddress?.split(",").pop()?.trim() ||
    null
  );
}

export function hashAnalyticsRateLimitKey(address, kind, secret) {
  return hashRateLimitKey(`listing-analytics-rate:${kind}:${address}`, secret);
}

export async function consumeAnalyticsRateLimit({
  address,
  kind,
  limit,
  now = new Date(),
  secret,
  RateLimitModel,
}) {
  const key = hashAnalyticsRateLimitKey(address, kind, secret);
  return consumeFixedWindow({
    keyHash: key,
    limit,
    now,
    RateLimitModel,
  });
}
