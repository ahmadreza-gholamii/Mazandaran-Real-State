import HomePage from "@/components/template/HomePage";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { translate } from "@/i18n/translate";
import { getPublicListings } from "@/utils/publicListings";

export async function generateMetadata() {
  const language = await getServerLanguage();
  return {
    title: translate(language, "home.heroTitle"),
    description: translate(language, "home.heroDescription"),
    openGraph: {
      title: translate(language, "home.heroTitle"),
      description: translate(language, "home.heroDescription"),
      type: "website",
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
