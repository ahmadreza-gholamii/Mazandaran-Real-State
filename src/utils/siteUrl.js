export function getSiteUrl() {
  const configuredUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (!configuredUrl && process.env.NODE_ENV === "production") {
    throw new Error("Set NEXT_PUBLIC_SITE_URL to the production site origin.");
  }
  const url = configuredUrl || "http://localhost:3000";

  try {
    const parsedUrl = new URL(url);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Site URL must use HTTP or HTTPS.");
    }
    if (
      process.env.NODE_ENV === "production" &&
      (parsedUrl.protocol !== "https:" ||
        ["localhost", "127.0.0.1"].includes(parsedUrl.hostname))
    ) {
      throw new Error("The production site URL must use HTTPS.");
    }
    return parsedUrl;
  } catch (error) {
    throw new Error("Set NEXT_PUBLIC_SITE_URL to a valid absolute URL.", {
      cause: error,
    });
  }
}
