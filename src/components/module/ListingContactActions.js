"use client";

import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { formatIranianMobile } from "@/utils/numberFormatting.mjs";
import { trackListingEvent } from "@/utils/listingAnalyticsClient";
import { AiOutlinePhone } from "react-icons/ai";

function recordContactInterest(listingId, source) {
  fetch("/api/leads/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ listingId, source }),
    keepalive: true,
  }).catch(() => {});
}

function ListingContactActions({ listingId, phone, language }) {
  const { t } = useLanguage();
  const [isRevealed, setIsRevealed] = useState(false);

  const revealPhone = () => {
    setIsRevealed(true);
    trackListingEvent(listingId, "phone_revealed").catch(() => {});
    recordContactInterest(listingId, "phone_revealed");
  };
  const trackCall = () => {
    trackListingEvent(listingId, "phone_call_clicked").catch(() => {});
    recordContactInterest(listingId, "phone_call_clicked");
  };
  const formattedPhone = formatIranianMobile(phone, language);

  return (
    <>
      {isRevealed ? (
        <a
          className="mt-1 inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-primary hover:underline"
          href={`tel:${phone}`}
          onClick={trackCall}
        >
          <AiOutlinePhone aria-hidden="true" />
          <bdi dir="ltr" className="tabular-nums">
            {formattedPhone}
          </bdi>
        </a>
      ) : (
        <button
          className="mt-1 inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-primary hover:underline"
          onClick={revealPhone}
          type="button"
        >
          <AiOutlinePhone aria-hidden="true" />
          {t("details.revealPhone")}
        </button>
      )}
      {isRevealed && (
        <a
          className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          href={`tel:${phone}`}
          onClick={trackCall}
        >
          <AiOutlinePhone aria-hidden="true" />
          {t("details.callAgent")}
        </a>
      )}
    </>
  );
}

export default ListingContactActions;
