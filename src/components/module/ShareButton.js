"use client";

import toast from "react-hot-toast";
import { LuShare2 } from "react-icons/lu";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";

function ShareButton() {
  const { t } = useLanguage();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("details.linkCopied"));
    } catch (error) {
      console.error("Could not copy the listing URL.", error);
      toast.error(t("details.linkCopyFailed"));
    }
  };

  return (
    <Button
      className="h-11 w-full rounded-xl border-border px-4 text-sm font-bold text-primary transition hover:bg-accent"
      onClick={copyLink}
      type="button"
      variant="outline"
    >
      <LuShare2 />
      {t("details.share")}
    </Button>
  );
}

export default ShareButton;
