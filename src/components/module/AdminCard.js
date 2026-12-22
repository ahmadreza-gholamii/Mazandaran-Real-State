"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { icons } from "@/constants/icons";
import { HiOutlineLocationMarker } from "react-icons/hi";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import TransactionBadge from "@/components/module/TransactionBadge";
import ListingReviewHistory from "@/components/module/ListingReviewHistory";

function AdminCard({ profile }) {
  const { t, formatNumber } = useLanguage();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    _id,
    title,
    category,
    images = [],
    city,
    neighborhood,
    location,
    area,
    bedrooms,
    transactionType,
    price,
    monthlyRent,
    deposit,
    reviewReason = "",
  } = profile;
  const isRent = transactionType === "rent";
  const displayPrice = isRent ? monthlyRent : price;

  const reviewHandler = async (status) => {
    if (status !== "published" && !reason.trim()) {
      toast.error(t("api.invalidReviewReason"));
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/profile/publish/${_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reason }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "common.serverError");
      toast.success(t(result.message));
      if (result.matchingWarning) toast.error(t(result.matchingWarning));
      router.refresh();
    } catch (error) {
      toast.error(t(error.message || "common.serverError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card as="article" className="gap-0 rounded-2xl border border-border bg-surface p-3 shadow-sm sm:p-5">
      <div className="grid gap-4 sm:grid-cols-[144px_minmax(0,1fr)]">
        <Link
          aria-label={`${t("listing.view")}: ${title}`}
          className="relative aspect-[16/10] overflow-hidden rounded-xl bg-accent sm:aspect-square"
          href={`/buy-residential/${_id}`}
        >
          {images[0]?.url ? (
            <Image
              alt={title}
              className="object-cover"
              fill
              sizes="(max-width: 640px) 100vw, 144px"
              src={images[0].url}
            />
          ) : (
            <span className="flex h-full items-center justify-center text-4xl text-primary">
              {icons[category] || icons.villa}
            </span>
          )}
        </Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="h-auto rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-100">
              {t("dashboard.pending")}
            </Badge>
            <TransactionBadge transactionType={transactionType}>
              {t(isRent ? "transaction.rent" : "transaction.sale")}
            </TransactionBadge>
          </div>
          <Link
            className="mt-2 block text-base font-extrabold text-foreground hover:text-primary"
            href={`/buy-residential/${_id}`}
          >
            <h2 className="line-clamp-2">{title}</h2>
          </Link>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">
            {t(`city.${city}`)}{neighborhood ? ` · ${neighborhood}` : ""}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <HiOutlineLocationMarker className="shrink-0 text-primary" />
            <span className="line-clamp-1">{location}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-muted-foreground">
            {area ? (
              <span className="rounded-lg bg-background px-2.5 py-1.5">
                {formatNumber(area)} {t("property.areaUnit")}
              </span>
            ) : null}
            {bedrooms !== undefined ? (
              <span className="rounded-lg bg-background px-2.5 py-1.5">
                {t("property.bedroomsCount", { count: formatNumber(bedrooms) })}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-base font-black text-primary">
            {displayPrice !== null && displayPrice !== undefined
              ? formatNumber(displayPrice)
              : t("common.none")}{" "}
            {t("currency.toman")}
            {isRent && ` ${t("currency.perMonth")}`}
            {isRent && deposit > 0 && (
              <span className="ms-2 text-xs font-semibold text-muted-foreground">
                {t("property.depositValue", { amount: formatNumber(deposit) })}
              </span>
            )}
          </p>
        </div>
      </div>
      {reviewReason && (
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          {reviewReason}
        </p>
      )}
      <ListingReviewHistory profileId={_id} />
      <FormField
        className="mt-3"
        label={t("dashboard.reviewReason")}
      >
        <Textarea
          className="min-h-20 rounded-xl bg-background px-3 py-2.5 text-sm"
          maxLength={1000}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t("dashboard.reviewReasonPlaceholder")}
          value={reason}
        />
      </FormField>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          className="h-11 min-w-0 rounded-xl px-2 text-xs font-bold sm:text-sm"
          disabled={isSubmitting}
          onClick={() => reviewHandler("published")}
          type="button"
        >
          {t("dashboard.publish")}
        </Button>
        <Button
          className="h-11 min-w-0 rounded-xl px-2 text-xs font-bold sm:text-sm"
          disabled={isSubmitting || !reason.trim()}
          onClick={() => reviewHandler("needs_revision")}
          type="button"
          variant="outline"
        >
          {t("dashboard.requestRevision")}
        </Button>
        <Button
          className="col-span-2 h-11 w-full rounded-xl px-3 text-sm font-bold"
          disabled={isSubmitting || !reason.trim()}
          onClick={() => reviewHandler("rejected")}
          type="button"
          variant="destructive"
        >
          {t("dashboard.reject")}
        </Button>
      </div>
    </Card>
  );
}

export default AdminCard;
