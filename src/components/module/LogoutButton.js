"use client";

import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FiLogOut } from "react-icons/fi";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";

function LogoutButton() {
  const { t } = useLanguage();
  const router = useRouter();

  const singOutHandler = () => {
    signOut();
    router.push("/signin");
  };
  return (
    <Button className="mt-4 h-auto w-full justify-start rounded-xl px-4 py-3 text-sm font-semibold" onClick={singOutHandler} size="lg" variant="destructive">
      <FiLogOut />
      {t("dashboard.logout")}
    </Button>
  );
}

export default LogoutButton;
