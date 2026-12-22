"use client";

import ListingAnalyticsPanel from "@/components/module/ListingAnalyticsPanel";
import ListingReportsPanel from "@/components/module/ListingReportsPanel";
import { useLanguage } from "@/i18n/LanguageContext";

function AdminSystemOverviewPage() {
  const { t } = useLanguage();

  return (
    <section
      aria-labelledby="admin-system-overview"
      className="rounded-3xl border border-border bg-background/50 p-4 sm:p-6"
    >
      <header className="mb-6">
        <p className="text-sm font-bold text-primary">{t("dashboard.admin")}</p>
        <h1
          className="mt-2 text-2xl font-black text-foreground"
          id="admin-system-overview"
        >
          {t("analytics.platformTitle")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t("dashboard.adminWelcome")}
        </p>
      </header>
      <ListingAnalyticsPanel scope="platform" headingLevel="h2" />
      <ListingReportsPanel headingLevel="h2" />
    </section>
  );
}

export default AdminSystemOverviewPage;
