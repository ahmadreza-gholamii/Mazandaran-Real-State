"use client";

import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { isValidIranianMobile } from "@/utils/validation";
import {
  formatIranianMobile,
  normalizeNumericInput,
} from "@/utils/numberFormatting.mjs";
import { containsPersianText } from "@/utils/textFormatting.mjs";
import {
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiEdit3,
  FiHeart,
  FiHome,
  FiKey,
  FiTag,
  FiXCircle,
} from "react-icons/fi";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast, { Toaster } from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import ListingAnalyticsPanel from "@/components/module/ListingAnalyticsPanel";

function DashboardPage({ account }) {
  const { t, language } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fullName, setFullName] = useState(account.fullName || "");
  const [phone, setPhone] = useState(account.phone || "");
  const router = useRouter();
  const stats = account.listingStats;
  const summaryItems = [
    ["dashboard.stats.total", stats.total, "/dashboard/my-profile", FiHome],
    ["dashboard.stats.sale", stats.sale, "/dashboard/my-profile?transactionType=sale", FiDollarSign],
    ["dashboard.stats.rent", stats.rent, "/dashboard/my-profile?transactionType=rent", FiKey],
    ["dashboard.stats.published", stats.published, "/dashboard/my-profile?status=published", FiCheckCircle],
    ["dashboard.stats.pendingReview", stats.pendingReview, "/dashboard/my-profile?status=pending_review", FiClock],
    ["dashboard.stats.needsRevision", stats.needsRevision, "/dashboard/my-profile?status=needs_revision", FiEdit3],
    ["dashboard.stats.rejected", stats.rejected, "/dashboard/my-profile?status=rejected", FiXCircle],
    ["dashboard.stats.sold", stats.sold, "/dashboard/my-profile?status=sold", FiTag],
    ["dashboard.stats.expired", stats.expired, "/dashboard/my-profile?status=expired", FiCalendar],
    ["dashboard.stats.favorites", account.favoriteCount, "/dashboard/favorites", FiHeart],
  ];

  const saveAccount = async (event) => {
    event.preventDefault();
    if (!fullName.trim() || fullName.trim().length > 80) {
      toast.error(t("account.invalidName"));
      return;
    }
    if (!isValidIranianMobile(phone)) {
      toast.error(t("form.phoneInvalid"));
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(t(result.error || "common.serverError"));
        return;
      }

      toast.success(t("account.saved"));
      setIsEditing(false);
      router.refresh();
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="gap-0 rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <p className="text-sm font-bold text-primary">{t("dashboard.account")}</p>
      <h1 className="mt-2 text-2xl font-black text-foreground">{t("dashboard.welcome")}</h1>
      <p className="mt-2 text-muted-foreground">{t("dashboard.manage")}</p>
      {isEditing ? (
        <Card as="form" className="mt-8 grid gap-5 rounded-2xl bg-accent p-5" onSubmit={saveAccount}>
          <FormField
            label={t("account.fullName")}
            labelClassName="text-sm font-bold text-foreground"
          >
            <Input
              className={`h-12 rounded-xl bg-background px-4 py-3 text-sm font-normal ${
                containsPersianText(fullName) ? "font-persian" : ""
              }`}
              maxLength={80}
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </FormField>
          <FormField
            label={t("account.phone")}
            labelClassName="text-sm font-bold text-foreground"
          >
            <Input
              className="h-12 rounded-xl bg-background px-4 py-3 text-sm font-normal tabular-nums"
              inputMode="numeric"
              dir="ltr"
              maxLength={11}
              required
              value={phone}
              onChange={(event) =>
                setPhone(normalizeNumericInput(event.target.value))
              }
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button
              className="h-10 min-w-0 rounded-xl px-3 text-sm font-bold"
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? t("account.saving") : t("account.save")}
            </Button>
            <Button
              className="h-10 min-w-0 rounded-xl px-3 text-sm font-bold"
              variant="outline"
              type="button"
              disabled={isSaving}
              onClick={() => {
                setFullName(account.fullName || "");
                setPhone(account.phone || "");
                setIsEditing(false);
              }}
            >
              {t("account.cancel")}
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="mt-8 grid gap-4 rounded-2xl bg-accent p-5 sm:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{t("account.email")}</p>
            <p className="mt-1 break-all font-bold text-foreground">{account.email}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{t("account.fullName")}</p>
            <p className={`mt-1 font-bold text-foreground ${containsPersianText(account.fullName) ? "font-persian" : ""}`}>
              {account.fullName || t("common.none")}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{t("account.phone")}</p>
            <p className="mt-1 text-sm font-medium tabular-nums text-foreground">
              {account.phone
                ? (
                  <bdi dir="ltr">
                    {formatIranianMobile(account.phone, language)}
                  </bdi>
                )
                : t("common.none")}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{t("account.role")}</p>
            <p className="mt-1 font-bold text-foreground">
              {account.role === "ADMIN" ? t("dashboard.admin") : t("dashboard.account")}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{t("dashboard.memberSince")}</p>
            <p className="mt-1 font-bold text-foreground">
              {new Date(account.createdAt).toLocaleDateString(
                language === "fa" ? "fa-IR" : "en-US",
              )}
            </p>
          </div>
          <div className="sm:col-span-2">
            <Button
              className="h-10 rounded-xl px-4 text-sm font-bold"
              type="button"
              onClick={() => setIsEditing(true)}
            >
              {t("account.edit")}
            </Button>
          </div>
        </Card>
      )}
      <section aria-labelledby="account-listing-stats" className="mt-8">
        <h2
          className="mb-4 text-lg font-extrabold text-foreground"
          id="account-listing-stats"
        >
          {t("dashboard.stats.title")}
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {summaryItems.map(([label, value, href, Icon]) => (
            <Card
              as="li"
              className="overflow-hidden rounded-2xl border border-border bg-background p-0 transition hover:border-primary hover:bg-accent"
              key={label}
            >
              <Link
                aria-label={`${t(label)}: ${value || 0}`}
                className="grid min-h-16 h-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-0.5 p-2 sm:flex sm:gap-2.5 sm:p-3"
                href={href}
              >
                <span className="row-span-2 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary sm:size-9">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0 break-words text-[11px] font-semibold leading-4 text-muted-foreground [overflow-wrap:anywhere] sm:flex-1 sm:text-xs">
                  {t(label)}
                </span>
                <strong className="col-start-2 min-w-0 break-words text-sm font-extrabold leading-5 tabular-nums text-primary [overflow-wrap:anywhere] sm:ms-auto sm:text-lg">
                  {new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(
                    value || 0,
                  )}
                </strong>
              </Link>
            </Card>
          ))}
        </ul>
      </section>
      {account.role !== "ADMIN" && <ListingAnalyticsPanel scope="owner" />}
      <Toaster />
    </Card>
  );
}

export default DashboardPage;
