import { createHmac } from "node:crypto";
import { PASSWORD_RESET_RATE_WINDOW_MS } from "./passwordRecovery.mjs";

export const PASSWORD_RESET_EMAIL_LIMIT = 5;
export const PASSWORD_RESET_IP_LIMIT = 20;
export const AUTH_LOGIN_LIMIT = 10;
export const AUTH_SIGNUP_LIMIT = 10;

function readHeader(headers, name) {
  if (typeof headers?.get === "function") return headers.get(name);
  const value = headers?.[name] ?? headers?.[name.toLowerCase()];
  if (Array.isArray(value)) return value.join(",");
  return typeof value === "string" ? value : "";
}

export function hashRateLimitKey(value, secret) {
  if (typeof value !== "string" || !value || !secret) {
    throw new Error("Rate-limit key and secret are required.");
  }
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function getAuthRateLimitKey(action, address, secret, email = "") {
  if (!["login", "signup"].includes(action) || !address) {
    throw new Error(
      "A supported authentication action and client address are required.",
    );
  }
  const identity =
    action === "login"
      ? `${String(email).trim().toLowerCase()}:${address}`
      : address;
  return hashRateLimitKey(`auth:${action}:${identity}`, secret);
}

export function getClientAddress(headers) {
  const platformAddress =
    readHeader(headers, "x-vercel-forwarded-for") ||
    readHeader(headers, "x-nf-client-connection-ip") ||
    readHeader(headers, "cf-connecting-ip");
  const forwardedFor = readHeader(headers, "x-forwarded-for");
  const realIp = readHeader(headers, "x-real-ip");
  return (
    platformAddress?.split(",")[0]?.trim() ||
    realIp?.trim() ||
    forwardedFor?.split(",")[0]?.trim() ||
    "unknown"
  ).slice(0, 100);
}

export async function consumeFixedWindow({
  keyHash,
  limit,
  now = new Date(),
  RateLimitModel,
  retryDuplicate = true,
}) {
  const windowStartedAt = new Date(
    now.getTime() - PASSWORD_RESET_RATE_WINDOW_MS,
  );
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_RATE_WINDOW_MS);
  try {
    const record = await RateLimitModel.findOneAndUpdate(
      { _id: keyHash },
      [
        {
          $set: {
            windowStartedAt: {
              $cond: [
                {
                  $lte: [
                    { $ifNull: ["$windowStartedAt", new Date(0)] },
                    windowStartedAt,
                  ],
                },
                now,
                "$windowStartedAt",
              ],
            },
            count: {
              $cond: [
                {
                  $lte: [
                    { $ifNull: ["$windowStartedAt", new Date(0)] },
                    windowStartedAt,
                  ],
                },
                1,
                { $add: [{ $ifNull: ["$count", 0] }, 1] },
              ],
            },
            expiresAt,
          },
        },
      ],
      {
        upsert: true,
        returnDocument: "after",
        updatePipeline: true,
      },
    );
    return record.count <= limit;
  } catch (error) {
    if (error?.code === 11000 && retryDuplicate) {
      return consumeFixedWindow({
        keyHash,
        limit,
        now,
        RateLimitModel,
        retryDuplicate: false,
      });
    }
    throw error;
  }
}

export async function isPasswordResetRequestAllowed({
  email,
  address,
  now = new Date(),
  secret,
  RateLimitModel,
}) {
  const emailKey = hashRateLimitKey(`password-reset:email:${email}`, secret);
  const ipKey = hashRateLimitKey(`password-reset:ip:${address}`, secret);
  const [emailAllowed, ipAllowed] = await Promise.all([
    consumeFixedWindow({
      keyHash: emailKey,
      limit: PASSWORD_RESET_EMAIL_LIMIT,
      now,
      RateLimitModel,
    }),
    consumeFixedWindow({
      keyHash: ipKey,
      limit: PASSWORD_RESET_IP_LIMIT,
      now,
      RateLimitModel,
    }),
  ]);
  return emailAllowed && ipAllowed;
}
