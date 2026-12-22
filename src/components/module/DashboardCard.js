"use client";

import { useState } from "react";
import { FiEdit } from "react-icons/fi";
import Card from "./Card";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageContext";
import DeleteListingButton from "./DeleteListingButton";
import toast from "react-hot-toast";
import {
  canOwnerEditListing,
  getListingStatus,
} from "@/utils/listingStatus.mjs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card as UICard } from "@/components/ui/card";
import ListingReviewHistory from "@/components/module/ListingReviewHistory";

function DashboardCard({ data }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState("");
  const status = getListingStatus(data);
  const canEdit = canOwnerEditListing(data);

  const editHandler = () => {
    router.push(`/dashboard/my-profile/${data._id}`);
  };

  const updateStatus = async (nextStatus) => {
    setIsUpdatingStatus(true);
    setUpdatingStatus(nextStatus);
    try {
      const response = await fetch(`/api/profile/status/${data._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "common.serverError");
      toast.success(t(result.message));
      if (result.matchingWarning) toast.error(t(result.matchingWarning));
      router.refresh();
    } catch (error) {
      toast.error(t(error.message || "common.serverError"));
    } finally {
      setIsUpdatingStatus(false);
      setUpdatingStatus("");
    }
  };

  return (
    <UICard as="article" className="gap-0 flex flex-col rounded-3xl border border-border bg-surface p-3 shadow-sm sm:p-4">
      <Badge
        className={`mb-3 h-auto w-fit rounded-full px-3 py-1 text-xs font-bold ${
          status === "published"
            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
            : status === "rejected"
              ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
              : status === "sold" || status === "expired"
                ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
        }`}
      >
        {t(`dashboard.status.${status}`)}
      </Badge>
      {data.reviewReason &&
        (status === "needs_revision" || status === "rejected") && (
          <aside
            aria-label={t("dashboard.reviewReason")}
            className={`mb-3 rounded-2xl border-s-4 p-4 ${
              status === "rejected"
                ? "border-red-500 bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-100"
                : "border-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
            }`}
          >
            <p className="flex items-center gap-2 font-bold">
              <span aria-hidden="true">{status === "rejected" ? "⛔" : "✏️"}</span>
              {t(
                status === "rejected"
                  ? "dashboard.rejectionNoteTitle"
                  : "dashboard.revisionNoteTitle",
              )}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {data.reviewReason}
            </p>
          </aside>
      )}
      <ListingReviewHistory profileId={data._id} />
      <Card data={data} showFavorite={false} />
      <div className="mt-3 flex flex-row items-stretch gap-2">
        {canEdit && (
          <Button className="h-11 min-w-0 w-full flex-1 rounded-xl px-2 text-xs font-bold text-primary transition hover:opacity-80 sm:px-3 sm:text-sm" onClick={editHandler} variant="secondary">
            {t("dashboard.edit")}
            <FiEdit />
          </Button>
        )}
        <DeleteListingButton
          profileId={data._id}
          className="h-11 min-w-0 w-full flex-1 rounded-xl px-2 text-xs font-bold sm:px-3 sm:text-sm"
        />
      </div>
      {["published", "sold", "expired"].includes(status) && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button
            className="h-auto min-h-10 min-w-0 whitespace-normal rounded-xl px-2 py-2 text-xs font-semibold leading-tight text-muted-foreground sm:text-sm"
            variant="outline"
            size="lg"
            aria-pressed={status === "sold"}
            aria-busy={isUpdatingStatus && updatingStatus === "sold"}
            disabled={isUpdatingStatus || status !== "published"}
            onClick={() => updateStatus("sold")}
            type="button"
          >
            {isUpdatingStatus && updatingStatus === "sold" ? (
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {t("dashboard.markSold")}
              </span>
            ) : t("dashboard.markSold")}
          </Button>
          <Button
            className="h-auto min-h-10 min-w-0 whitespace-normal rounded-xl px-2 py-2 text-xs font-semibold leading-tight text-muted-foreground sm:text-sm"
            variant="outline"
            size="lg"
            aria-pressed={status === "expired"}
            aria-busy={isUpdatingStatus && updatingStatus === "expired"}
            disabled={isUpdatingStatus || status !== "published"}
            onClick={() => updateStatus("expired")}
            type="button"
          >
            {isUpdatingStatus && updatingStatus === "expired" ? (
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {t("dashboard.markExpired")}
              </span>
            ) : t("dashboard.markExpired")}
          </Button>
          {status !== "published" && (
            <Button
              className="col-span-2 h-auto min-h-10 whitespace-normal rounded-xl px-2 py-2 text-xs font-semibold leading-tight text-primary sm:text-sm"
              aria-busy={isUpdatingStatus && updatingStatus === "published"}
              disabled={isUpdatingStatus}
              onClick={() => updateStatus("published")}
              size="lg"
              type="button"
              variant="secondary"
            >
              {isUpdatingStatus && updatingStatus === "published" ? (
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  {t("dashboard.restorePublished")}
                </span>
              ) : t("dashboard.restorePublished")}
            </Button>
          )}
        </div>
      )}
    </UICard>
  );
}

export default DashboardCard;
