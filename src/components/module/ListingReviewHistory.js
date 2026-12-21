"use client";

import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";

function ListingReviewHistory({ profileId }) {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorKey, setErrorKey] = useState("");
  const [events, setEvents] = useState(null);

  const toggle = async () => {
    const shouldOpen = !isOpen;
    setIsOpen(shouldOpen);
    if (!shouldOpen || events !== null || isLoading) return;

    setIsLoading(true);
    setErrorKey("");
    try {
      const response = await fetch(`/api/profile/${profileId}/history`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "common.serverError");
      setEvents(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      setErrorKey(error.message || "common.serverError");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-3">
      <Button
        aria-expanded={isOpen}
        className="h-auto rounded-lg px-0 py-1 text-sm font-semibold text-primary"
        onClick={toggle}
        type="button"
        variant="ghost"
      >
        {t(isOpen ? "dashboard.hideReviewHistory" : "dashboard.showReviewHistory")}
      </Button>
      {isOpen && (
        <div className="mt-2 rounded-xl border border-border bg-background p-3">
          {isLoading && (
            <p className="text-sm text-muted-foreground" role="status">
              {t("dashboard.loadingReviewHistory")}
            </p>
          )}
          {errorKey && (
            <p className="text-sm text-destructive" role="alert">
              {t(errorKey)}
            </p>
          )}
          {!isLoading && !errorKey && events?.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t("dashboard.emptyReviewHistory")}
            </p>
          )}
          {events?.length > 0 && (
            <ol className="grid gap-3">
              {events.map((event) => (
                <li
                  className="border-s-2 border-primary/30 ps-3"
                  key={event.id}
                >
                  <p className="text-sm font-bold text-foreground">
                    {t(`dashboard.audit.${event.action}`)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("dashboard.audit.transition", {
                      from: t(`dashboard.status.${event.previousStatus}`),
                      to: t(`dashboard.status.${event.status}`),
                    })}
                    {" · "}
                    {new Date(event.createdAt).toLocaleString(
                      language === "fa" ? "fa-IR" : "en-US",
                    )}
                  </p>
                  {event.comment && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                      {event.comment}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

export default ListingReviewHistory;
