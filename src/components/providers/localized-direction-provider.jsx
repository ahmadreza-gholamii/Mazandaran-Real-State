"use client";

import { DirectionProvider } from "@/components/providers/direction-provider";
import { useLanguage } from "@/i18n/LanguageContext";

export function LocalizedDirectionProvider({ children }) {
  const { language, setLanguage } = useLanguage();

  return (
    <DirectionProvider
      dir={language === "fa" ? "rtl" : "ltr"}
      onDirChange={(direction) =>
        setLanguage(direction === "rtl" ? "fa" : "en")
      }
    >
      {children}
    </DirectionProvider>
  );
}
