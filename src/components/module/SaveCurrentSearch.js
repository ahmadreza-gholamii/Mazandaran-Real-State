"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const FILTER_FIELDS = [
  "transactionType",
  "city",
  "minPrice",
  "maxPrice",
  "minArea",
  "maxArea",
  "minBedrooms",
  "neighborhood",
  "q",
];

function SaveCurrentSearch({ category, filters }) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const criteria = { category };
      for (const field of FILTER_FIELDS) criteria[field] = filters[field] || "";
      criteria.amenities = filters.amenities || [];
      criteria.hasParking = filters.hasParking
        ? filters.hasParking === "true"
        : null;
      criteria.hasElevator = filters.hasElevator
        ? filters.hasElevator === "true"
        : null;
      const response = await fetch("/api/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, criteria }),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(t(result.error || "common.serverError"));
        return;
      }
      toast.success(t(result.message));
      setName("");
      setIsOpen(false);
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      {!isOpen ? (
        <Button
          className="rounded-xl"
          onClick={() => setIsOpen(true)}
          type="button"
          variant="outline"
        >
          {t("savedSearches.saveCurrent")}
        </Button>
      ) : (
        <form className="flex w-full flex-wrap gap-2" onSubmit={save}>
          <Input
            aria-label={t("savedSearches.name")}
            className="h-10 max-w-sm rounded-xl bg-surface"
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("savedSearches.name")}
            required
            value={name}
          />
          <Button className="rounded-xl" disabled={isSaving} type="submit">
            {t(isSaving ? "savedSearches.saving" : "savedSearches.save")}
          </Button>
          <Button
            className="rounded-xl"
            onClick={() => setIsOpen(false)}
            type="button"
            variant="outline"
          >
            {t("delete.cancel")}
          </Button>
        </form>
      )}
    </div>
  );
}

export default SaveCurrentSearch;
