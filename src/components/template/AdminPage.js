"use client";

import AdminCard from "../module/AdminCard";
import { useLanguage } from "@/i18n/LanguageContext";
import { EmptyState } from "@/components/ui/empty-state";
import ListingAnalyticsPanel from "@/components/module/ListingAnalyticsPanel";
import ListingReportsPanel from "@/components/module/ListingReportsPanel";

function AdminPage({ profiles }) {
  const { t } = useLanguage();
  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-bold text-primary">{t("dashboard.admin")}</p>
        <h1 className="mt-2 text-2xl font-black">{t("dashboard.adminTitle")}</h1>
        <p className="mt-2 text-muted-foreground">{t("dashboard.adminWelcome")}</p>
      </div>
      <ListingAnalyticsPanel scope="platform" />
      <ListingReportsPanel />
      {profiles.length === 0 && (
        <EmptyState
          className="mb-5 rounded-2xl border border-dashed border-border bg-surface p-8"
          title={t("dashboard.noPending")}
        />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {profiles.map((profile) => (
          <AdminCard
            key={profile._id}
            profile={JSON.parse(JSON.stringify(profile))}
          />
        ))}
      </div>
    </div>
  );
}

export default AdminPage;
