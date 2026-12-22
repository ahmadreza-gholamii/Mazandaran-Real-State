"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { LISTING_REPORT_REASONS } from "@/constants/listingReports.mjs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function ReportListingButton({
  listingId,
  canReport,
  showReport,
  isAuthenticated,
}) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!showReport) return null;
  if (!isAuthenticated) {
    return (
      <Link
        className="mt-4 inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:underline"
        href="/signin"
      >
        {t("reports.signInToReport")}
      </Link>
    );
  }

  const submit = async (event) => {
    event.preventDefault();
    if (!canReport || !reason) return;
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/listing-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, reason, details }),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(t(result.error || "common.serverError"));
        return;
      }
      setSubmitted(true);
      setIsOpen(false);
      setReason("");
      setDetails("");
      toast.success(t(result.message));
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-4 border-t border-border pt-4">
      {submitted ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("reports.submitted")}
        </p>
      ) : (
        <Button
          className="w-full rounded-xl"
          onClick={() => setIsOpen((open) => !open)}
          type="button"
          variant="outline"
        >
          {t(isOpen ? "reports.cancel" : "reports.reportListing")}
        </Button>
      )}
      {isOpen && (
        <form className="mt-4 grid gap-3" onSubmit={submit}>
          <label className="grid gap-1 text-sm font-semibold text-foreground">
            {t("reports.reason")}
            <select
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm"
              onChange={(event) => setReason(event.target.value)}
              required
              value={reason}
            >
              <option value="">{t("reports.chooseReason")}</option>
              {LISTING_REPORT_REASONS.map((value) => (
                <option key={value} value={value}>
                  {t(`reports.reason.${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold text-foreground">
            {t("reports.details")}
            <Textarea
              className="min-h-24 rounded-xl bg-background"
              maxLength={1000}
              onChange={(event) => setDetails(event.target.value)}
              value={details}
            />
          </label>
          <Button
            className="rounded-xl"
            disabled={isSubmitting || !reason}
            type="submit"
          >
            {t(isSubmitting ? "reports.sending" : "reports.submit")}
          </Button>
          <p className="text-xs leading-5 text-muted-foreground">
            {t("reports.privacyNotice")}
          </p>
        </form>
      )}
    </div>
  );
}

export default ReportListingButton;
