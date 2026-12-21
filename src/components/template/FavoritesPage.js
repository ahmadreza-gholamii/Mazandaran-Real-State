"use client";

import Card from "@/components/module/Card";
import { useLanguage } from "@/i18n/LanguageContext";
import { EmptyState } from "@/components/ui/empty-state";

function FavoritesPage({ profiles }) {
  const { t } = useLanguage();

  return (
    <section>
      <p className="text-sm font-bold text-primary">{t("favorites.eyebrow")}</p>
      <h1 className="mb-6 mt-2 text-2xl font-black">{t("favorites.title")}</h1>
      {profiles.length === 0 ? (
        <EmptyState
          className="rounded-2xl border border-dashed border-border bg-surface p-8"
          title={t("favorites.empty")}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {profiles.map((profile) => (
            <Card key={profile._id} data={profile} />
          ))}
        </div>
      )}
    </section>
  );
}

export default FavoritesPage;
