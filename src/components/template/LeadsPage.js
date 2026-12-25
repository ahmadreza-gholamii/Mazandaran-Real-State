"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageContext";
import { getLeadStatusOptions } from "@/utils/leadManagement.mjs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

const LEAD_STATUSES = [
  "new",
  "contacted",
  "interested",
  "visit_scheduled",
  "negotiating",
  "converted",
  "lost",
];
const LEAD_PRIORITIES = ["low", "normal", "high"];

function getLocalDateTimeValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function LeadsPage() {
  const { t, language } = useLanguage();
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    listingId: "",
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [request, setRequest] = useState(null);
  const query = JSON.stringify({ ...appliedFilters, page, refresh });
  const data = request?.query === query ? request.data : null;
  const isLoading = request?.query !== query;
  const hasError = request?.query === query && request.error;
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (appliedFilters.q) params.set("q", appliedFilters.q);
    if (appliedFilters.status) params.set("status", appliedFilters.status);
    if (appliedFilters.listingId) {
      params.set("listingId", appliedFilters.listingId);
    }

    fetch(`/api/leads?${params}`, {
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
  }, [appliedFilters, page, query]);

  const number = (value) =>
    new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(
      value || 0,
    );
  const formatDate = (value) =>
    new Date(value).toLocaleString(language === "fa" ? "fa-IR" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  const updateLead = async (leadId, changes) => {
    const response = await fetch(`/api/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "common.serverError");
    setRefresh((value) => value + 1);
  };

  const selectedLead = data?.leads.find((lead) => lead.id === selectedId);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-bold text-primary">{t("leads.eyebrow")}</p>
        <h1 className="mt-2 text-2xl font-black text-foreground">
          {t("leads.title")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("leads.description")}
        </p>
      </header>

      {isLoading ? (
        <Card
          aria-live="polite"
          className="rounded-2xl p-6 text-muted-foreground"
        >
          {t("leads.loading")}
        </Card>
      ) : hasError ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-6">
          <p className="text-sm text-destructive" role="alert">
            {t("leads.loadError")}
          </p>
          <Button
            onClick={() => setRefresh((value) => value + 1)}
            type="button"
            variant="outline"
          >
            {t("leads.retry")}
          </Button>
        </Card>
      ) : data ? (
        <>
          <section
            aria-label={t("leads.insights")}
            className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
          >
            {[
              ["new", data.insights.new],
              ["active", data.insights.active],
              ["converted", data.insights.converted],
              ["lost", data.insights.lost],
              ["dueToday", data.insights.dueToday],
              ["conversionRate", `${number(data.insights.conversionRate)}%`],
            ].map(([key, value]) => (
              <Card
                className="gap-1 rounded-2xl border border-border bg-surface p-4 shadow-sm"
                key={key}
              >
                <p className="text-xs font-semibold text-muted-foreground">
                  {t(`leads.metric.${key}`)}
                </p>
                <strong className="text-2xl font-black tabular-nums text-primary">
                  {typeof value === "number" ? number(value) : value}
                </strong>
              </Card>
            ))}
          </section>

          <form
            className="grid gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-[minmax(0,1fr)_180px_220px_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setAppliedFilters(filters);
              setSelectedId("");
            }}
          >
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
              {t("leads.search")}
              <input
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                maxLength={100}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    q: event.target.value,
                  }))
                }
                value={filters.q}
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
              {t("leads.filterStatus")}
              <select
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    status: event.target.value,
                  }))
                }
                value={filters.status}
              >
                <option value="">{t("leads.allStatuses")}</option>
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(`leads.status.${status}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
              {t("leads.filterListing")}
              <select
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    listingId: event.target.value,
                  }))
                }
                value={filters.listingId}
              >
                <option value="">{t("leads.allListings")}</option>
                {data.listingOptions.map((listing) => (
                  <option key={listing.id} value={listing.id}>
                    {listing.title}
                  </option>
                ))}
              </select>
            </label>
            <Button className="self-end rounded-xl" type="submit">
              {t("leads.applyFilters")}
            </Button>
          </form>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
            <section aria-label={t("leads.list")} className="space-y-3">
              {data.leads.length ? (
                data.leads.map((lead) => (
                  <button
                    aria-pressed={selectedId === lead.id}
                    className={`w-full rounded-2xl border p-4 text-start transition ${
                      selectedId === lead.id
                        ? "border-primary bg-accent"
                        : "border-border bg-surface hover:border-primary/50"
                    }`}
                    key={lead.id}
                    onClick={() => setSelectedId(lead.id)}
                    type="button"
                  >
                    <span className="flex flex-wrap items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-foreground">
                          {lead.name ||
                            lead.phone ||
                            lead.email ||
                            t("leads.visitor")}
                        </span>
                        <span className="mt-1 block truncate text-sm text-primary">
                          {lead.listingTitle}
                        </span>
                      </span>
                      <span className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                          {t(`leads.status.${lead.status}`)}
                        </span>
                        <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                          {t(`leads.priority.${lead.priority}`)}
                        </span>
                      </span>
                    </span>
                    <span className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>{t(`leads.source.${lead.source}`)}</span>
                      <span>{formatDate(lead.createdAt)}</span>
                    </span>
                    {lead.nextFollowUpAt && (
                      <span
                        className={`mt-2 block text-xs font-semibold ${
                          new Date(lead.nextFollowUpAt) < new Date()
                            ? "text-destructive"
                            : "text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {new Date(lead.nextFollowUpAt) < new Date()
                          ? t("leads.overdueFollowUp", {
                              date: formatDate(lead.nextFollowUpAt),
                            })
                          : t("leads.followUpAt", {
                              date: formatDate(lead.nextFollowUpAt),
                            })}
                      </span>
                    )}
                  </button>
                ))
              ) : (
                <EmptyState
                  className="rounded-2xl border border-dashed border-border bg-surface p-8"
                  description={t("leads.emptyDescription")}
                  title={t("leads.emptyTitle")}
                />
              )}
              {data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <Button
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    type="button"
                    variant="outline"
                  >
                    {t("listing.previous")}
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {t("listing.page", {
                      page: number(data.pagination.page),
                      pages: number(data.pagination.totalPages),
                    })}
                  </span>
                  <Button
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((value) => value + 1)}
                    type="button"
                    variant="outline"
                  >
                    {t("listing.next")}
                  </Button>
                </div>
              )}
            </section>

            {selectedLead && (
              <LeadDetails
                key={selectedLead.id}
                lead={selectedLead}
                canManage={data.canManage}
                formatDate={formatDate}
                onUpdate={updateLead}
                t={t}
              />
            )}
          </div>
        </>
      ) : null}
      {!data?.canManage && data && (
        <p className="text-xs text-muted-foreground">
          {t("leads.adminReadOnly")}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {t("leads.privacyNotice")}
      </p>
    </div>
  );
}

function LeadDetails({
  lead: leadSummary,
  canManage,
  formatDate,
  onUpdate,
  t,
}) {
  const [detailRequest, setDetailRequest] = useState(null);
  const [detailRetry, setDetailRetry] = useState(0);
  const detail =
    detailRequest?.id === leadSummary.id ? detailRequest.data : null;
  const detailError =
    detailRequest?.id === leadSummary.id && detailRequest.error;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/leads/${leadSummary.id}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "common.serverError");
        setDetailRequest({ id: leadSummary.id, data: result.lead });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setDetailRequest({ id: leadSummary.id, error: true });
        }
      });
    return () => controller.abort();
  }, [detailRetry, leadSummary.id]);

  if (!detail) {
    return (
      <Card className="rounded-2xl border border-border bg-surface p-5">
        <p
          aria-live="polite"
          className={`text-sm ${
            detailError ? "text-destructive" : "text-muted-foreground"
          }`}
          role={detailError ? "alert" : "status"}
        >
          {detailError ? t("leads.loadError") : t("leads.loading")}
        </p>
        {detailError && (
          <Button
            className="mt-3 rounded-xl"
            onClick={() => setDetailRetry((value) => value + 1)}
            type="button"
            variant="outline"
          >
            {t("leads.retry")}
          </Button>
        )}
      </Card>
    );
  }

  return (
    <LeadDetailsContent
      canManage={canManage}
      formatDate={formatDate}
      lead={detail}
      onUpdate={onUpdate}
      t={t}
    />
  );
}

function LeadDetailsContent({ lead, canManage, formatDate, onUpdate, t }) {
  const [note, setNote] = useState("");
  const [followUpAt, setFollowUpAt] = useState(
    getLocalDateTimeValue(lead.nextFollowUpAt),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const save = async (changes) => {
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      await onUpdate(lead.id, changes);
      setSuccess(t("leads.updated"));
      if (Object.hasOwn(changes, "note")) setNote("");
    } catch (reason) {
      setError(t(reason.message || "common.serverError"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="gap-5 rounded-2xl border border-border bg-surface p-5 shadow-sm xl:sticky xl:top-24">
      <div>
        <h2 className="text-lg font-black text-foreground">
          {lead.name || t("leads.visitor")}
        </h2>
        <Link
          className="mt-1 block text-sm font-semibold text-primary hover:underline"
          href={`/buy-residential/${lead.listingId}`}
        >
          {lead.listingTitle}
        </Link>
        <div className="mt-3 grid gap-1 text-sm text-muted-foreground">
          {lead.phone && <a href={`tel:${lead.phone}`}>{lead.phone}</a>}
          {lead.email && <a href={`mailto:${lead.email}`}>{lead.email}</a>}
          <span>
            {t("leads.createdAt", { date: formatDate(lead.createdAt) })}
          </span>
          {(lead.phone || lead.email) && (
            <span className="text-xs">{t("leads.contactInfoNote")}</span>
          )}
        </div>
      </div>

      {canManage && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
              {t("leads.statusLabel")}
              <select
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                disabled={isSaving}
                onChange={(event) => save({ status: event.target.value })}
                value={lead.status}
              >
                {getLeadStatusOptions(lead.status).map((status) => (
                  <option key={status} value={status}>
                    {t(`leads.status.${status}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
              {t("leads.priorityLabel")}
              <select
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                disabled={isSaving}
                onChange={(event) => save({ priority: event.target.value })}
                value={lead.priority}
              >
                {LEAD_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {t(`leads.priority.${priority}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
              {t("leads.nextFollowUp")}
              <input
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                onChange={(event) => setFollowUpAt(event.target.value)}
                type="datetime-local"
                value={followUpAt}
              />
            </label>
            <Button
              className="self-end rounded-xl"
              disabled={isSaving || !followUpAt}
              onClick={() => {
                const date = new Date(followUpAt);
                if (!Number.isFinite(date.getTime())) {
                  setError(t("leads.invalidFollowUpDate"));
                  return;
                }
                save({ nextFollowUpAt: date.toISOString() });
              }}
              type="button"
              variant="secondary"
            >
              {t("leads.scheduleFollowUp")}
            </Button>
          </div>
          {lead.nextFollowUpAt && (
            <Button
              className="w-full rounded-xl"
              disabled={isSaving}
              onClick={() => save({ completeFollowUp: true })}
              type="button"
              variant="outline"
            >
              {t("leads.completeFollowUp")}
            </Button>
          )}
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              save({ note });
            }}
          >
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
              {t("leads.addNote")}
              <textarea
                className="min-h-24 rounded-xl border border-border bg-background p-3 text-sm text-foreground"
                maxLength={2000}
                onChange={(event) => setNote(event.target.value)}
                value={note}
              />
            </label>
            <Button
              className="justify-self-start rounded-xl"
              disabled={isSaving || !note.trim()}
              type="submit"
            >
              {t("leads.saveNote")}
            </Button>
          </form>
        </>
      )}

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p
          className="text-sm text-emerald-700 dark:text-emerald-300"
          role="status"
        >
          {success}
        </p>
      )}

      {lead.notes.length > 0 && (
        <section>
          <h3 className="mb-2 font-bold text-foreground">{t("leads.notes")}</h3>
          <ul className="grid gap-2">
            {[...lead.notes].reverse().map((entry, index) => (
              <li
                className="rounded-xl bg-accent p-3 text-sm"
                key={`${entry.createdAt}-${index}`}
              >
                <p className="whitespace-pre-wrap">{entry.text}</p>
                <time className="mt-2 block text-xs text-muted-foreground">
                  {formatDate(entry.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="mb-2 font-bold text-foreground">
          {t("leads.activity")}
        </h3>
        {lead.activities.length ? (
          <ol className="grid gap-3 border-s-2 border-border ps-4">
            {lead.activities.map((activity, index) => (
              <li
                className="relative text-sm"
                key={`${activity.createdAt}-${index}`}
              >
                <span className="absolute -start-[21px] top-1 size-2 rounded-full bg-primary" />
                <p className="font-semibold text-foreground">
                  {t(`leads.activity.${activity.type}`, {
                    from: activity.from
                      ? t(
                          `leads.${
                            activity.type === "priority_changed"
                              ? "priority"
                              : "status"
                          }.${activity.from}`,
                        )
                      : "",
                    to: activity.to
                      ? t(
                          `leads.${
                            activity.type === "priority_changed"
                              ? "priority"
                              : "status"
                          }.${activity.to}`,
                        )
                      : "",
                  })}
                </p>
                <time className="mt-1 block text-xs text-muted-foreground">
                  {formatDate(activity.createdAt)}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("leads.noActivity")}
          </p>
        )}
      </section>
    </Card>
  );
}

export default LeadsPage;
