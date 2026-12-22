"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageContext";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

const ranges = ["7d", "30d", "90d"];

function ListingAnalyticsPanel({ scope, headingLevel = "h2" }) {
  const { t, language } = useLanguage();
  const [range, setRange] = useState("30d");
  const [retryCount, setRetryCount] = useState(0);
  const [request, setRequest] = useState(null);
  const query = `${scope}:${range}:${retryCount}`;
  const data = request?.query === query ? request.data : null;
  const isLoading = request?.query !== query;
  const hasError = request?.query === query && request.error;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/analytics?scope=${scope}&range=${range}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "common.serverError");
        setRequest({ query, data: result, error: false });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setRequest({ query, data: null, error: true });
        }
      });
    return () => controller.abort();
  }, [query, range, scope]);

  const number = (value) =>
    new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(
      value || 0,
    );
  const dateLabel = (value) =>
    new Date(`${value}T00:00:00Z`).toLocaleDateString(
      language === "fa" ? "fa-IR" : "en-US",
      { month: "short", day: "numeric", timeZone: "UTC" },
    );
  const metrics = [
    ["analytics.totalViews", data?.totalViews, "eye"],
    ["analytics.uniqueViews", data?.uniqueViews, "unique"],
    ["analytics.contactInteractions", data?.contactInteractions, "contact"],
    [
      "analytics.conversionRate",
      `${number(data?.conversionRate)}%`,
      "conversion",
    ],
  ];
  const maxViews = Math.max(1, ...(data?.dailyViews || []).map((day) => day.views));
  const labelStep = Math.max(1, Math.ceil((data?.dailyViews?.length || 1) / 7));
  const Heading = headingLevel;

  return (
    <section aria-labelledby={`analytics-${scope}-title`} className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-primary">
            {t("analytics.eyebrow")}
          </p>
          <Heading
            className="mt-1 text-xl font-black text-foreground"
            id={`analytics-${scope}-title`}
          >
            {t(
              scope === "platform"
                ? "analytics.performanceTitle"
                : "analytics.ownerTitle",
            )}
          </Heading>
        </div>
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          {t("analytics.dateRange")}
          <select
            className="h-10 min-w-32 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
            onChange={(event) => setRange(event.target.value)}
            value={range}
          >
            {ranges.map((value) => (
              <option key={value} value={value}>
                {t(`analytics.range.${value}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isLoading ? (
        <Card
          aria-live="polite"
          className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted-foreground"
        >
          {t("analytics.loading")}
        </Card>
      ) : hasError ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-surface p-6">
          <p className="text-sm text-destructive" role="alert">
            {t("analytics.loadError")}
          </p>
          <Button
            className="rounded-xl"
            onClick={() => setRetryCount((count) => count + 1)}
            type="button"
            variant="outline"
          >
            {t("analytics.retry")}
          </Button>
        </Card>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {metrics.map(([label, value, key]) => (
              <Card
                className="gap-1 rounded-2xl border border-border bg-surface p-4 shadow-sm"
                key={key}
              >
                <p className="text-xs font-semibold text-muted-foreground">
                  {t(label)}
                </p>
                <strong className="text-2xl font-black tabular-nums text-primary">
                  {typeof value === "number" ? number(value) : value || "0%"}
                </strong>
              </Card>
            ))}
          </div>
          <Card className="mt-4 gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div>
              <h3 className="font-bold text-foreground">
                {t("analytics.dailyViews")}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("analytics.approximationNote")}
              </p>
            </div>
            {data.totalViews === 0 ? (
              <EmptyState
                className="rounded-xl border border-dashed border-border p-5"
                description={t("analytics.emptyDescription")}
                title={t("analytics.emptyTitle")}
              />
            ) : (
              <div
                aria-label={t("analytics.dailyViews")}
                className="flex items-end gap-1 overflow-x-auto pb-2"
                role="img"
              >
                {data.dailyViews.map((day, index) => {
                  const height = day.views
                    ? Math.max(4, Math.round((day.views / maxViews) * 112))
                    : 2;
                  return (
                    <div
                      className="flex min-w-4 flex-1 flex-col items-center justify-end gap-1"
                      key={day.date}
                      title={`${dateLabel(day.date)}: ${number(day.views)}`}
                    >
                      <span className="sr-only">
                        {dateLabel(day.date)}: {number(day.views)}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-full rounded-t-sm ${
                          day.views ? "bg-primary" : "bg-accent"
                        }`}
                        style={{ height }}
                      />
                      {(index % labelStep === 0 ||
                        index === data.dailyViews.length - 1) && (
                        <span
                          aria-hidden="true"
                          className="whitespace-nowrap text-[9px] text-muted-foreground"
                        >
                          {dateLabel(day.date)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          {scope === "owner" ? (
            <Card className="mt-4 gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
              <h3 className="font-bold text-foreground">
                {t("analytics.topListings")}
              </h3>
              {data.topListings.length ? (
                <ul className="divide-y divide-border">
                  {data.topListings.map((listing) => (
                    <li
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                      key={listing.id}
                    >
                      <Link
                        className="min-w-0 flex-1 truncate font-semibold text-primary hover:underline"
                        href={`/buy-residential/${listing.id}`}
                      >
                        {listing.title || t("analytics.untitledListing")}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {t("analytics.viewsValue", {
                          value: number(listing.views),
                        })}
                        {" · "}
                        {t("analytics.contactsValue", {
                          value: number(listing.contacts),
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("analytics.emptyDescription")}
                </p>
              )}
            </Card>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <AnalyticsListingList
                listings={data.topListings}
                title={t("analytics.mostViewed")}
                valueLabel={t("analytics.views")}
                valueKey="views"
                number={number}
                emptyLabel={t("analytics.emptyDescription")}
                untitledLabel={t("analytics.untitledListing")}
              />
              <AnalyticsListingList
                listings={data.mostContacted}
                title={t("analytics.mostContacted")}
                valueLabel={t("analytics.contacts")}
                valueKey="contacts"
                number={number}
                emptyLabel={t("analytics.emptyDescription")}
                untitledLabel={t("analytics.untitledListing")}
              />
              <Card className="gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm lg:col-span-2 sm:p-5">
                <h3 className="font-bold text-foreground">
                  {t("analytics.highActivity")}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {t("analytics.highActivityDescription", {
                    value: number(data.activityThreshold),
                  })}
                </p>
                {data.highActivity.length ? (
                  <ul className="divide-y divide-border">
                    {data.highActivity.map((item) => (
                      <li
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                        key={`${item.id}-${item.date}`}
                      >
                        <Link
                          className="font-semibold text-primary hover:underline"
                          href={`/buy-residential/${item.id}`}
                        >
                          {item.title || t("analytics.untitledListing")}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          {dateLabel(item.date)} · {number(item.views)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t("analytics.noHighActivity")}
                  </p>
                )}
              </Card>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}

function AnalyticsListingList({
  listings,
  title,
  valueLabel,
  valueKey,
  number,
  emptyLabel,
  untitledLabel,
}) {
  return (
    <Card className="gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <h3 className="font-bold text-foreground">{title}</h3>
      {listings.length ? (
        <ul className="divide-y divide-border">
          {listings.map((listing) => (
            <li
              className="flex items-center justify-between gap-3 py-3"
              key={listing.id}
            >
              <Link
                className="min-w-0 truncate font-semibold text-primary hover:underline"
                href={`/buy-residential/${listing.id}`}
              >
                {listing.title || untitledLabel}
              </Link>
              <span className="shrink-0 text-xs text-muted-foreground">
                {valueLabel}: {number(listing[valueKey])}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      )}
    </Card>
  );
}

export default ListingAnalyticsPanel;
