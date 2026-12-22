import HomePage from "@/components/template/HomePage";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { translate } from "@/i18n/translate";
import { getPublicListings } from "@/utils/publicListings";
import { getSiteUrl } from "@/utils/siteUrl";

export async function generateMetadata() {
  const language = await getServerLanguage();
  return {
    title: translate(language, "home.heroTitle"),
    description: translate(language, "home.heroDescription"),
    alternates: { canonical: "/" },
    openGraph: {
      title: translate(language, "home.heroTitle"),
      description: translate(language, "home.heroDescription"),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: translate(language, "home.heroTitle"),
      description: translate(language, "home.heroDescription"),
      images: [new URL("/images/hero-home.jpg", getSiteUrl()).toString()],
    },
  };
}

export default async function Home() {
  const language = await getServerLanguage();
  const result = await getPublicListings(
    { limit: "4", sort: "views_desc" },
    { defaultLimit: 4 },
  );
  if (result.error) {
    throw new Error(`Could not load popular listings: ${result.error}`);
  }
  return <HomePage popularListings={result.data} language={language} />;
}
