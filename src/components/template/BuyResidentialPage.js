import Link from "next/link";
import { CITY_OPTIONS } from "@/constants/listingOptions.mjs";
import { translate } from "@/i18n/translate";
import Card from "@/components/module/Card";
import Sidebar from "../module/Sidebar";
import RangeFilterControl from "@/components/module/RangeFilterControl";
import PriceFilterControl from "@/components/module/PriceFilterControl";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card as UICard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
import SaveCurrentSearch from "@/components/module/SaveCurrentSearch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

function getPageHref(searchParams, page) {
  const params = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(searchParams)) {
    if (Array.isArray(rawValue)) {
      for (const value of rawValue) {
        if (value) params.append(key, String(value));
      }
    } else if (rawValue) {
      params.set(key, String(rawValue));
    }
  }
  params.set("page", String(page));
  return `/buy-residential?${params.toString()}`;
}

function BuyResidentialPage({
  category = "",
  searchParams = {},
  profiles = [],
  pagination = null,
  error = "",
  language = "fa",
}) {
  const t = (key, values) => translate(language, key, values);
  const initialFilters = Object.fromEntries(
    [
      "city",
      "transactionType",
      "minPrice",
      "maxPrice",
      "minArea",
      "maxArea",
      "minBedrooms",
      "neighborhood",
      "hasParking",
      "hasElevator",
      "q",
      "sort",
    ].map((key) => {
      const value = searchParams[key];
      return [key, Array.isArray(value) ? value[0] || "" : value || ""];
    }),
  );
  const firstItem = pagination?.total
    ? (pagination.page - 1) * pagination.limit + 1
    : 0;
  const searchAmenities = Array.isArray(searchParams.amenity)
    ? searchParams.amenity
    : searchParams.amenity
      ? [searchParams.amenity]
      : [];
  const lastItem = pagination
    ? Math.min(pagination.page * pagination.limit, pagination.total)
    : 0;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
      <div className="min-w-0 lg:sticky lg:top-24">
        <Sidebar category={category} language={language} />
      </div>
      <section className="min-w-0">
        <div className="mb-6">
          <p className="text-sm font-extrabold text-primary">
            {t("listing.eyebrow")}
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
            {t("listing.title")}
          </h1>
        </div>

        <form
          action="/buy-residential"
          method="get"
          className="mb-6 grid gap-3"
        >
          {category && <input type="hidden" name="category" value={category} />}
          {initialFilters.neighborhood && (
            <input
              type="hidden"
              name="neighborhood"
              value={initialFilters.neighborhood}
            />
          )}
          {initialFilters.hasParking && (
            <input
              type="hidden"
              name="hasParking"
              value={initialFilters.hasParking}
            />
          )}
          {initialFilters.hasElevator && (
            <input
              type="hidden"
              name="hasElevator"
              value={initialFilters.hasElevator}
            />
          )}
          {searchAmenities.map((amenity) => (
            <input key={amenity} type="hidden" name="amenity" value={amenity} />
          ))}
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_230px]">
            <FormField
              className="min-w-0"
              htmlFor="listing-search"
              label={t("listing.searchLabel")}
              labelClassName="sr-only"
            >
              <Input
                id="listing-search"
                type="search"
                name="q"
                defaultValue={initialFilters.q}
                placeholder={t("listing.searchPlaceholder")}
                className="h-12 min-w-0 rounded-xl bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground"
              />
            </FormField>
            <Label className="sr-only" htmlFor="listing-sort">
              {t("listing.sortLabel")}
            </Label>
            <Select
              defaultValue={initialFilters.sort || "createdAt_desc"}
              name="sort"
            >
              <SelectTrigger
                aria-label={t("listing.sortLabel")}
                className="h-12 w-full rounded-xl bg-surface px-4 py-3 text-sm text-foreground"
                id="listing-sort"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt_desc">
                  {t("listing.sortCreatedDesc")}
                </SelectItem>
                <SelectItem value="createdAt_asc">
                  {t("listing.sortCreatedAsc")}
                </SelectItem>
                <SelectItem value="constructionDate_desc">
                  {t("listing.sortConstructionDesc")}
                </SelectItem>
                <SelectItem value="constructionDate_asc">
                  {t("listing.sortConstructionAsc")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Accordion className="w-full" collapsible type="single">
            <AccordionItem className="border-0" value="advanced-filters">
              <AccordionTrigger
                className="w-fit items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-bold text-foreground hover:no-underline"
                type="button"
              >
                {t("listing.filtersTitle")}
              </AccordionTrigger>
              <AccordionContent className="pb-0" forceMount>
                <UICard className="grid gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
                  <div className="border-b border-border pb-2 sm:col-span-2 xl:col-span-3">
                    <p className="text-xs text-muted-foreground">
                      {t("listing.filtersHelp")}
                    </p>
                  </div>
                  <PriceFilterControl
                    initialTransactionType={initialFilters.transactionType}
                    initialMin={initialFilters.minPrice}
                    initialMax={initialFilters.maxPrice}
                    language={language}
                  />
                  <Label className="grid gap-2 text-sm font-semibold text-foreground">
                    {t("filter.city")}
                    <Select
                      defaultValue={initialFilters.city || undefined}
                      name="city"
                    >
                      <SelectTrigger
                        aria-label={t("filter.city")}
                        className="h-10 w-full rounded-xl bg-background px-3"
                      >
                        <SelectValue placeholder={t("filter.anyCity")} />
                      </SelectTrigger>
                      <SelectContent>
                        {CITY_OPTIONS.map(({ value }) => (
                          <SelectItem key={value} value={value}>
                            {t(`city.${value}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Label>
                  <RangeFilterControl
                    key={`area-${initialFilters.minArea}-${initialFilters.maxArea}`}
                    minName="minArea"
                    maxName="maxArea"
                    minLabel={t("filter.minArea")}
                    maxLabel={t("filter.maxArea")}
                    emptyLabel={t("filter.any")}
                    initialMin={initialFilters.minArea}
                    initialMax={initialFilters.maxArea}
                    rangeMax={10000}
                    valueStep={5}
                    unit={t("property.areaUnit")}
                    language={language}
                  />
                  <Label className="grid gap-2 text-sm font-semibold text-foreground">
                    {t("filter.minBedrooms")}
                    <Select
                      defaultValue={initialFilters.minBedrooms || undefined}
                      name="minBedrooms"
                    >
                      <SelectTrigger
                        aria-label={t("filter.minBedrooms")}
                        className="h-10 w-full rounded-xl bg-background px-3"
                      >
                        <SelectValue placeholder={t("filter.any")} />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((bedrooms) => (
                          <SelectItem key={bedrooms} value={String(bedrooms)}>
                            {bedrooms === 5
                              ? t("filter.bedroomsPlus", { count: bedrooms })
                              : new Intl.NumberFormat(
                                  language === "fa" ? "fa-IR" : "en-US",
                                ).format(bedrooms)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Label>
                  <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-3">
                    <Button
                      className="h-9 rounded-lg px-3 text-xs font-bold"
                      type="submit"
                    >
                      {t("filter.apply")}
                    </Button>
                    <Button
                      asChild
                      className="h-9 rounded-lg px-3 text-xs font-bold"
                      variant="outline"
                    >
                      <Link
                        href={
                          category
                            ? `/buy-residential?category=${category}`
                            : "/buy-residential"
                        }
                      >
                        {t("filter.clear")}
                      </Link>
                    </Button>
                  </div>
                </UICard>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </form>

        <SaveCurrentSearch
          category={category}
          filters={{ ...initialFilters, amenities: searchAmenities }}
        />

        {error && (
          <EmptyState
            className="rounded-3xl border border-dashed border-border bg-surface px-6 py-14"
            description={t(error)}
            role="alert"
            title={t("listing.errorTitle")}
          />
        )}
        {!error && profiles.length === 0 && (
          <EmptyState
            className="rounded-3xl border border-dashed border-border bg-surface px-6 py-14"
            description={t("listing.emptyDescription")}
            title={t("listing.emptyTitle")}
          />
        )}
        {!error && profiles.length > 0 && (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {t("listing.showing", {
                from: new Intl.NumberFormat(
                  language === "fa" ? "fa-IR" : "en-US",
                ).format(firstItem),
                to: new Intl.NumberFormat(
                  language === "fa" ? "fa-IR" : "en-US",
                ).format(lastItem),
                total: new Intl.NumberFormat(
                  language === "fa" ? "fa-IR" : "en-US",
                ).format(pagination.total),
              })}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {profiles.map((profile) => (
                <Card key={profile._id} data={profile} language={language} />
              ))}
            </div>
            <nav
              className="mt-8 flex flex-wrap items-center justify-center gap-3"
              aria-label={t("listing.paginationLabel")}
            >
              {pagination.page > 1 ? (
                <Button
                  asChild
                  className="h-auto rounded-xl px-4 py-2.5 text-sm font-semibold"
                  variant="outline"
                >
                  <Link href={getPageHref(searchParams, pagination.page - 1)}>
                    {t("listing.previous")}
                  </Link>
                </Button>
              ) : (
                <Button
                  className="h-auto rounded-xl px-4 py-2.5 text-sm font-semibold opacity-40"
                  disabled
                  variant="outline"
                >
                  {t("listing.previous")}
                </Button>
              )}
              <span className="text-sm text-muted-foreground">
                {t("listing.page", {
                  page: new Intl.NumberFormat(
                    language === "fa" ? "fa-IR" : "en-US",
                  ).format(pagination.page),
                  pages: new Intl.NumberFormat(
                    language === "fa" ? "fa-IR" : "en-US",
                  ).format(pagination.totalPages),
                })}
              </span>
              {pagination.page < pagination.totalPages ? (
                <Button
                  asChild
                  className="h-auto rounded-xl px-4 py-2.5 text-sm font-semibold"
                  variant="outline"
                >
                  <Link href={getPageHref(searchParams, pagination.page + 1)}>
                    {t("listing.next")}
                  </Link>
                </Button>
              ) : (
                <Button
                  className="h-auto rounded-xl px-4 py-2.5 text-sm font-semibold opacity-40"
                  disabled
                  variant="outline"
                >
                  {t("listing.next")}
                </Button>
              )}
            </nav>
          </>
        )}
      </section>
    </div>
  );
}

export default BuyResidentialPage;
