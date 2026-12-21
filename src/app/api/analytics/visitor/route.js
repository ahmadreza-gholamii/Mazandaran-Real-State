import {
  createVisitorCookieValue,
  LISTING_ANALYTICS_COOKIE,
  LISTING_ANALYTICS_COOKIE_MAX_AGE,
  readVisitorCookie,
} from "@/utils/listingAnalytics.mjs";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const secret = process.env.NEXTAUTH_SECRET;
    const currentValue = req.cookies.get(LISTING_ANALYTICS_COOKIE)?.value;
    const value = readVisitorCookie(currentValue, secret)
      ? currentValue
      : createVisitorCookieValue(secret);
    const response = NextResponse.json(
      { ready: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    if (value !== currentValue) {
      response.cookies.set(LISTING_ANALYTICS_COOKIE, value, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: LISTING_ANALYTICS_COOKIE_MAX_AGE,
      });
    }
    return response;
  } catch (error) {
    console.error("Analytics visitor session could not be initialized.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
