import { createHash } from "node:crypto";

const IDEMPOTENCY_KEY_PATTERN =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function hashListingSubmissionKey(value) {
  if (typeof value !== "string" || !IDEMPOTENCY_KEY_PATTERN.test(value)) {
    return null;
  }
  return createHash("sha256").update(value.toLowerCase()).digest("hex");
}

export function createListingSubmissionDigest(listing) {
  return createHash("sha256")
    .update(JSON.stringify(listing))
    .digest("hex");
}
