"use client";

import AdminCard from "../module/AdminCard";
import { useLanguage } from "@/i18n/LanguageContext";
import { EmptyState } from "@/components/ui/empty-state";

function AdminPage({ profiles }) {
  const { t } = useLanguage();
  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-bold text-primary">{t("dashboard.admin")}</p>
        <h1 className="mt-2 text-2xl font-black">
          {t("dashboard.adminPageTitle")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t("dashboard.adminWelcome")}
        </p>
      </div>
      <section aria-labelledby="admin-pending-listings" className="mt-8">
        <h2
          className="mb-5 text-2xl font-black text-foreground"
          id="admin-pending-listings"
        >
          {t("dashboard.adminTitle")}
        </h2>
        {profiles.length === 0 ? (
          <EmptyState
            className="mb-5 rounded-2xl border border-dashed border-border bg-surface p-8"
            title={t("dashboard.noPending")}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {profiles.map((profile) => (
              <AdminCard
                key={profile._id}
                profile={JSON.parse(JSON.stringify(profile))}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminPage;
