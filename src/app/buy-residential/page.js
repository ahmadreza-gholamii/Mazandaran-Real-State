import BuyResidentialPage from "@/components/template/BuyResidentialPage";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { translate } from "@/i18n/translate";
import { getPublicListings } from "@/utils/publicListings";
import {
  CITY_VALUES,
  TRANSACTION_TYPES,
} from "@/constants/listingOptions.mjs";

const categories = ["villa", "apartment", "store", "office"];

async function getParams(props) {
  return (await props.searchParams) || {};
}

function getValue(params, key) {
  const value = params[key];
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function getCanonicalQuery(params) {
  const canonicalParams = new URLSearchParams();
  for (const key of ["category", "city", "transactionType"]) {
    const value = getValue(params, key);
    if (value) canonicalParams.set(key, value);
  }
  const query = canonicalParams.toString();
  return query ? `/buy-residential?${query}` : "/buy-residential";
}

export async function generateMetadata(props) {
  const [params, language] = await Promise.all([
    getParams(props),
    getServerLanguage(),
  ]);
  const category = getValue(params, "category");
  const city = getValue(params, "city");
  const transactionType = getValue(params, "transactionType");
  const titleParts = [
    category ? translate(language, `category.${category}`) : "",
    city ? translate(language, `city.${city}`) : "",
    transactionType ? translate(language, `transaction.${transactionType}`) : "",
    translate(language, "listing.title"),
  ].filter(Boolean);
  const title = titleParts.join(" | ");
  const description = translate(language, "home.heroDescription");
  const indexableParams = new Set([
    "category",
    "city",
    "transactionType",
    "page",
    "sort",
  ]);
  const hasNonCanonicalFilters = Object.keys(params).some(
    (key) => !indexableParams.has(key),
  );
  const page = getValue(params, "page");
  const sort = getValue(params, "sort");
  const invalidPublicFilter =
    (category && !categories.includes(category)) ||
    (city && !CITY_VALUES.includes(city) && city !== "mazandaran") ||
    (transactionType && !TRANSACTION_TYPES.includes(transactionType));
  const noindex =
    hasNonCanonicalFilters ||
    invalidPublicFilter ||
    (Boolean(page) && Number(page) !== 1) ||
    (Boolean(sort) && sort !== "createdAt_desc");

  return {
    title,
    description,
    alternates: { canonical: getCanonicalQuery(params) },
    robots: { index: !noindex, follow: true },
    openGraph: {
      title,
      description,
      type: "website",
      url: getCanonicalQuery(params),
    },
  };
}

export default async function BuyResidential(props) {
  const [searchParams, language] = await Promise.all([
    getParams(props),
    getServerLanguage(),
  ]);
  const category = getValue(searchParams, "category");
  const result = await getPublicListings(searchParams);

  return (
    <BuyResidentialPage
      category={category}
      searchParams={searchParams}
      profiles={result.data}
      pagination={result.pagination}
      error={result.error || ""}
      language={language}
    />
  );
}
