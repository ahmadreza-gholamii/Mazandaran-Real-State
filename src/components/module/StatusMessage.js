"use client";

import { useLanguage } from "@/i18n/LanguageContext";
import { EmptyState } from "@/components/ui/empty-state";

function StatusMessage({ messageKey }) {
  const { t } = useLanguage();
  return (
    <EmptyState
      className="rounded-2xl border border-dashed border-border bg-surface p-8"
      title={t(messageKey)}
    />
  );
}

export default StatusMessage;
