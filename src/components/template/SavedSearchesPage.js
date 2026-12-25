"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CITY_OPTIONS,
  TRANSACTION_TYPES,
} from "@/constants/listingOptions.mjs";
import { useLanguage } from "@/i18n/LanguageContext";
import { buildSavedSearchURL } from "@/utils/savedSearches.mjs";
import ListingCard from "@/components/module/Card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";

const CATEGORIES = ["villa", "apartment", "store", "office"];
const EMPTY_CRITERIA = {
  category: "",
  transactionType: "",
  city: "",
  neighborhood: "",
  minPrice: "",
  maxPrice: "",
  minArea: "",
  maxArea: "",
  minBedrooms: "",
  amenities: "",
  hasParking: "",
  hasElevator: "",
  q: "",
};

function criteriaToForm(criteria = {}) {
  return {
    ...EMPTY_CRITERIA,
    category: criteria.category || "",
    transactionType: criteria.transactionType || "",
    city: criteria.city || "",
    neighborhood: criteria.neighborhood || "",
    minPrice: criteria.minPrice ?? "",
    maxPrice: criteria.maxPrice ?? "",
    minArea: criteria.minArea ?? "",
    maxArea: criteria.maxArea ?? "",
    minBedrooms: criteria.minBedrooms ?? "",
    amenities: (criteria.amenities || []).join(", "),
    hasParking:
      typeof criteria.hasParking === "boolean"
        ? String(criteria.hasParking)
        : "",
    hasElevator:
      typeof criteria.hasElevator === "boolean"
        ? String(criteria.hasElevator)
        : "",
    q: criteria.q || "",
  };
}

function criteriaToPayload(criteria) {
  const result = { ...criteria };
  for (const field of [
    "minPrice",
    "maxPrice",
    "minArea",
    "maxArea",
    "minBedrooms",
  ]) {
    result[field] =
      criteria[field] === ""
        ? null
        : /^\d+$/.test(criteria[field]) &&
            Number.isSafeInteger(Number(criteria[field]))
          ? Number(criteria[field])
          : criteria[field];
  }
  result.amenities = criteria.amenities
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  for (const field of ["hasParking", "hasElevator"]) {
    result[field] = criteria[field] === "" ? null : criteria[field] === "true";
  }
  return result;
}

function SavedSearchesPage() {
  const { t, language } = useLanguage();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [name, setName] = useState("");
  const [criteria, setCriteria] = useState(EMPTY_CRITERIA);
  const [editingId, setEditingId] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fetchSearches = useCallback(async () => {
    const response = await fetch("/api/saved-searches", {
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "common.serverError");
    return result;
  }, []);

  const loadSearches = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      setData(await fetchSearches());
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [fetchSearches]);

  useEffect(() => {
    let active = true;
    fetchSearches()
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchSearches]);

  const resetForm = () => {
    setName("");
    setCriteria(EMPTY_CRITERIA);
    setEditingId("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/saved-searches/${editingId}` : "/api/saved-searches",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, criteria: criteriaToPayload(criteria) }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        toast.error(t(result.error || "common.serverError"));
        return;
      }
      toast.success(t(result.message));
      resetForm();
      await loadSearches();
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (searchId) => {
    try {
      const response = await fetch(`/api/saved-searches/${searchId}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(t(result.error || "common.serverError"));
        return;
      }
      toast.success(t(result.message));
      if (editingId === searchId) resetForm();
      await loadSearches();
    } catch {
      toast.error(t("common.serverError"));
    }
  };

  const number = (value) =>
    new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(
      value || 0,
    );

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-bold text-primary">
          {t("savedSearches.eyebrow")}
        </p>
        <h1 className="mt-2 text-2xl font-black text-foreground">
          {t("savedSearches.title")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("savedSearches.description", {
            maximum: number(data?.maximum || 20),
          })}
        </p>
      </header>

      <Card className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-bold">
          {t(editingId ? "savedSearches.edit" : "savedSearches.create")}
        </h2>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <label className="grid gap-1 text-sm font-semibold text-foreground sm:col-span-2">
            {t("savedSearches.name")}
            <Input
              className="h-11 rounded-xl bg-background"
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {t("form.category")}
            <select
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm"
              onChange={(event) =>
                setCriteria((current) => ({
                  ...current,
                  category: event.target.value,
                }))
              }
              value={criteria.category}
            >
              <option value="">{t("filter.any")}</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {t(`category.${category}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {t("form.transactionType")}
            <select
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm"
              onChange={(event) =>
                setCriteria((current) => ({
                  ...current,
                  transactionType: event.target.value,
                }))
              }
              value={criteria.transactionType}
            >
              <option value="">{t("filter.any")}</option>
              {TRANSACTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`transaction.${type}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {t("filter.city")}
            <select
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm"
              onChange={(event) =>
                setCriteria((current) => ({
                  ...current,
                  city: event.target.value,
                }))
              }
              value={criteria.city}
            >
              <option value="">{t("filter.anyCity")}</option>
              {CITY_OPTIONS.map(({ value }) => (
                <option key={value} value={value}>
                  {t(`city.${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {t("form.neighborhood")}
            <Input
              className="h-11 rounded-xl bg-background"
              maxLength={100}
              onChange={(event) =>
                setCriteria((current) => ({
                  ...current,
                  neighborhood: event.target.value,
                }))
              }
              value={criteria.neighborhood}
            />
          </label>
          {[
            ["minPrice", "savedSearches.minPrice"],
            ["maxPrice", "savedSearches.maxPrice"],
            ["minArea", "filter.minArea"],
            ["maxArea", "filter.maxArea"],
            ["minBedrooms", "filter.minBedrooms"],
          ].map(([field, label]) => (
            <label className="grid gap-1 text-sm font-semibold" key={field}>
              {t(label)}
              <Input
                className="h-11 rounded-xl bg-background"
                inputMode="numeric"
                max={
                  field === "minArea" || field === "maxArea"
                    ? 1_000_000
                    : field === "minBedrooms"
                      ? 30
                      : Number.MAX_SAFE_INTEGER
                }
                min="0"
                onChange={(event) =>
                  setCriteria((current) => ({
                    ...current,
                    [field]: event.target.value,
                  }))
                }
                type="number"
                value={criteria[field]}
              />
            </label>
          ))}
          <label className="grid gap-1 text-sm font-semibold sm:col-span-2">
            {t("savedSearches.amenities")}
            <Input
              className="h-11 rounded-xl bg-background"
              maxLength={1000}
              onChange={(event) =>
                setCriteria((current) => ({
                  ...current,
                  amenities: event.target.value,
                }))
              }
              placeholder={t("savedSearches.amenitiesPlaceholder")}
              value={criteria.amenities}
            />
          </label>
          {[
            ["hasParking", "form.parking"],
            ["hasElevator", "form.elevator"],
          ].map(([field, label]) => (
            <label className="grid gap-1 text-sm font-semibold" key={field}>
              {t(label)}
              <select
                className="h-11 rounded-xl border border-border bg-background px-3 text-sm"
                onChange={(event) =>
                  setCriteria((current) => ({
                    ...current,
                    [field]: event.target.value,
                  }))
                }
                value={criteria[field]}
              >
                <option value="">{t("filter.any")}</option>
                <option value="true">{t("savedSearches.required")}</option>
                <option value="false">{t("savedSearches.notRequired")}</option>
              </select>
            </label>
          ))}
          <label className="grid gap-1 text-sm font-semibold sm:col-span-2">
            {t("listing.searchLabel")}
            <Input
              className="h-11 rounded-xl bg-background"
              maxLength={100}
              onChange={(event) =>
                setCriteria((current) => ({
                  ...current,
                  q: event.target.value,
                }))
              }
              value={criteria.q}
            />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button className="rounded-xl" disabled={isSaving} type="submit">
              {t(isSaving ? "savedSearches.saving" : "savedSearches.save")}
            </Button>
            {editingId && (
              <Button
                className="rounded-xl"
                onClick={resetForm}
                type="button"
                variant="outline"
              >
                {t("delete.cancel")}
              </Button>
            )}
          </div>
        </form>
      </Card>

      {isLoading ? (
        <Card
          aria-live="polite"
          className="rounded-2xl p-6 text-muted-foreground"
        >
          {t("savedSearches.loading")}
        </Card>
      ) : loadError ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-6">
          <p className="text-sm text-destructive" role="alert">
            {t("savedSearches.loadError")}
          </p>
          <Button onClick={loadSearches} type="button" variant="outline">
            {t("savedSearches.retry")}
          </Button>
        </Card>
      ) : data?.searches.length ? (
        <section className="space-y-5">
          {data.searches.map((search) => (
            <Card
              className="gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm"
              key={search.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{search.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("savedSearches.matchCount", {
                      count: number(search.matchCount),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild className="rounded-xl" variant="outline">
                    <Link href={buildSavedSearchURL(search.criteria)}>
                      {t("savedSearches.run")}
                    </Link>
                  </Button>
                  <Button
                    className="rounded-xl"
                    onClick={() => {
                      setEditingId(search.id);
                      setName(search.name);
                      setCriteria(criteriaToForm(search.criteria));
                    }}
                    type="button"
                    variant="outline"
                  >
                    {t("savedSearches.edit")}
                  </Button>
                  <Button
                    className="rounded-xl"
                    onClick={() => remove(search.id)}
                    type="button"
                    variant="destructive"
                  >
                    {t("savedSearches.delete")}
                  </Button>
                </div>
              </div>
              {search.listings.length ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {search.listings.slice(0, 3).map((listing) => (
                    <ListingCard
                      data={listing}
                      key={listing._id}
                      language={language}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("savedSearches.noMatches")}
                </p>
              )}
            </Card>
          ))}
        </section>
      ) : (
        <EmptyState
          className="rounded-3xl border border-dashed border-border bg-surface px-6 py-14"
          description={t("savedSearches.emptyDescription")}
          title={t("savedSearches.emptyTitle")}
        />
      )}
    </div>
  );
}

export default SavedSearchesPage;
