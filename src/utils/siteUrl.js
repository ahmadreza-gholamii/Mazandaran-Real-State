export function getSiteUrl() {
  const configuredUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  const url = configuredUrl || "http://localhost:3000";

  try {
    const parsedUrl = new URL(url);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Site URL must use HTTP or HTTPS.");
    }
    return parsedUrl;
  } catch (error) {
    throw new Error("Set NEXT_PUBLIC_SITE_URL to a valid absolute URL.", {
      cause: error,
    });
  }
}
