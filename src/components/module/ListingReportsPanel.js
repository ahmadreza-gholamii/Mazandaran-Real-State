"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { LISTING_REPORT_STATUSES, LISTING_REPORT_TRANSITIONS } from "@/constants/listingReports.mjs";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

function ListingReportsPanel({ headingLevel = "h2" }) {
  const { t, language } = useLanguage();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [selections, setSelections] = useState({});
  const [notes, setNotes] = useState({});
  const [updatingId, setUpdatingId] = useState("");
  const Heading = headingLevel;

  const loadReports = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (statusFilter) params.set("status", statusFilter);
    const response = await fetch(`/api/admin/reports?${params}`, {
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "common.serverError");
    return result;
  }, [page, statusFilter]);

  useEffect(() => {
    let active = true;
    loadReports()
      .then((result) => {
        if (active) {
          setData(result);
          setHasError(false);
        }
      })
      .catch(() => {
        if (active) setHasError(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadReports]);

  const refresh = async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      setData(await loadReports());
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const updateReport = async (report) => {
    const nextStatus =
      selections[report.id] ||
      LISTING_REPORT_TRANSITIONS[report.status]?.[0];
    if (!nextStatus) return;
    setUpdatingId(report.id);
    try {
      const response = await fetch(`/api/admin/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, note: notes[report.id] || "" }),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(t(result.error || "common.serverError"));
        return;
      }
      toast.success(t(result.message));
      await refresh();
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setUpdatingId("");
    }
  };

  const formatDate = (value) =>
    new Date(value).toLocaleString(language === "fa" ? "fa-IR" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  return (
    <section
      aria-labelledby="listing-reports-title"
      className="mt-10 space-y-4"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-primary">
            {t("reports.adminEyebrow")}
          </p>
          <Heading
            className="mt-1 text-xl font-black text-foreground"
            id="listing-reports-title"
          >
            {t("reports.adminTitle")}
          </Heading>
        </div>
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          {t("reports.filterStatus")}
          <select
            className="h-10 min-w-44 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
            onChange={(event) => {
              setIsLoading(true);
              setHasError(false);
              setPage(1);
              setStatusFilter(event.target.value);
            }}
            value={statusFilter}
          >
            <option value="">{t("reports.allStatuses")}</option>
            {LISTING_REPORT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`reports.status.${status}`)}
              </option>
            ))}
          </select>
        </label>
      </header>

      {isLoading ? (
        <Card aria-live="polite" className="rounded-2xl p-5 text-muted-foreground">
          {t("reports.loading")}
        </Card>
      ) : hasError ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
          <p className="text-sm text-destructive" role="alert">
            {t("reports.loadError")}
          </p>
          <Button onClick={refresh} type="button" variant="outline">
            {t("reports.retry")}
          </Button>
        </Card>
      ) : data?.reports.length ? (
        <>
          <div className="grid gap-3">
            {data.reports.map((report) => {
              const nextStatuses =
                LISTING_REPORT_TRANSITIONS[report.status] || [];
              const selectedStatus =
                selections[report.id] || nextStatuses[0] || "";
              return (
                <Card
                  className="gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm"
                  key={report.id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-muted-foreground">
                        {t(`reports.reason.${report.reason}`)} ·{" "}
                        {formatDate(report.createdAt)}
                      </p>
                      <h3 className="mt-1 font-bold text-foreground">
                        {report.listingTitle || t("reports.listingUnavailable")}
                      </h3>
                      {report.listingTitle && (
                        <Link
                          className="mt-1 inline-block text-sm font-semibold text-primary hover:underline"
                          href={`/buy-residential/${report.listingId}`}
                          target="_blank"
                        >
                          {t("reports.viewListing")}
                        </Link>
                      )}
                    </div>
                    <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-primary">
                      {t(`reports.status.${report.status}`)}
                    </span>
                  </div>
                  {report.details && (
                    <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                      {report.details}
                    </p>
                  )}
                  {report.reviewHistory.length > 0 && (
                    <ol className="grid gap-2 border-s border-border ps-3">
                      {report.reviewHistory.map((event, index) => (
                        <li className="text-xs text-muted-foreground" key={`${event.createdAt}-${index}`}>
                          <span className="font-semibold">
                            {t("reports.reviewTransition", {
                              from: t(`reports.status.${event.previousStatus}`),
                              to: t(`reports.status.${event.status}`),
                            })}
                          </span>
                          {event.note && <p className="mt-1">{event.note}</p>}
                          <time dateTime={new Date(event.createdAt).toISOString()}>
                            {formatDate(event.createdAt)}
                          </time>
                        </li>
                      ))}
                    </ol>
                  )}
                  {nextStatuses.length > 0 && (
                    <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-[minmax(180px,0.5fr)_minmax(0,1fr)_auto]">
                      <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                        {t("reports.changeStatus")}
                        <select
                          className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                          onChange={(event) =>
                            setSelections((current) => ({
                              ...current,
                              [report.id]: event.target.value,
                            }))
                          }
                          value={selectedStatus}
                        >
                          {nextStatuses.map((status) => (
                            <option key={status} value={status}>
                              {t(`reports.status.${status}`)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                        {t("reports.adminNote")}
                        <Textarea
                          className="min-h-10 rounded-xl bg-background"
                          maxLength={500}
                          onChange={(event) =>
                            setNotes((current) => ({
                              ...current,
                              [report.id]: event.target.value,
                            }))
                          }
                          value={notes[report.id] || ""}
                        />
                      </label>
                      <Button
                        className="self-end rounded-xl"
                        disabled={updatingId === report.id}
                        onClick={() => updateReport(report)}
                        type="button"
                      >
                        {t(
                          updatingId === report.id
                            ? "reports.updating"
                            : "reports.update",
                        )}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button
                disabled={page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setPage((current) => current - 1);
                }}
                type="button"
                variant="outline"
              >
                {t("listing.previous")}
              </Button>
              <span className="text-sm text-muted-foreground">
                {t("listing.page", {
                  page: data.pagination.page,
                  pages: data.pagination.totalPages,
                })}
              </span>
              <Button
                disabled={page >= data.pagination.totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setPage((current) => current + 1);
                }}
                type="button"
                variant="outline"
              >
                {t("listing.next")}
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card className="rounded-2xl border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">
          {t("reports.empty")}
        </Card>
      )}
    </section>
  );
}

export default ListingReportsPanel;
