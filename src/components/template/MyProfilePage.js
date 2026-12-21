"use client";

import DashboardCard from "../module/DashboardCard";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageContext";
import { Toaster } from "react-hot-toast";
import { EmptyState } from "@/components/ui/empty-state";

function MyProfilePage({
  profiles,
  filterStatus = "",
  filterTransactionType = "",
}) {
  const { t } = useLanguage();
  const hasFilter = filterStatus || filterTransactionType;
  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-bold text-primary">{t("form.manage")}</p>
        <h1 className="mt-2 text-2xl font-black">
          {t("dashboard.myListingsTitle")}
          {filterStatus && ` · ${t(`dashboard.status.${filterStatus}`)}`}
          {filterTransactionType &&
            ` · ${t(`transaction.${filterTransactionType}`)}`}
        </h1>
      </div>
      {hasFilter && (
        <Link
          className="mb-5 inline-flex rounded-xl border border-border px-4 py-2.5 text-sm font-bold text-primary hover:bg-accent"
          href="/dashboard/my-profile"
        >
          {t("dashboard.clearListingFilters")}
        </Link>
      )}
      {profiles.length === 0 && (
        <EmptyState
          className="rounded-2xl border border-dashed border-border bg-surface p-8"
          title={
            hasFilter
              ? t("dashboard.noFilteredListings")
              : t("dashboard.noListings")
          }
        />
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {profiles.map((profile) => (
          <DashboardCard
            key={profile._id}
            data={JSON.parse(JSON.stringify(profile))}
          />
        ))}
      </div>
      <Toaster />
    </div>
  );
}

export default MyProfilePage;
