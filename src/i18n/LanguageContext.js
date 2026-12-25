"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { translate } from "./translate";

const LanguageContext = createContext(null);

export function LanguageProvider({ children, initialLanguage = "fa" }) {
  const router = useRouter();
  const [language, setCurrentLanguage] = useState(initialLanguage);

  const setLanguage = useCallback((nextLanguage) => {
    const normalizedLanguage = nextLanguage === "en" ? "en" : "fa";
    setCurrentLanguage(normalizedLanguage);
    window.localStorage.setItem("language", normalizedLanguage);
    document.cookie = `language=${normalizedLanguage}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem("language");
    const hasLanguageCookie = document.cookie
      .split("; ")
      .some((cookie) => cookie.startsWith("language="));
    if (
      !hasLanguageCookie &&
      (savedLanguage === "fa" || savedLanguage === "en")
    ) {
      const timer = window.setTimeout(() => {
        setLanguage(savedLanguage);
        router.refresh();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [router, setLanguage]);

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US"),
    [language],
  );
  const formatNumber = useCallback(
    (value) => numberFormatter.format(value),
    [numberFormatter],
  );
  const t = useCallback(
    (key, values = {}) => translate(language, key, values),
    [language],
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "fa" ? "rtl" : "ltr";
  }, [language]);

  const value = useMemo(
    () => ({ language, setLanguage, t, formatNumber }),
    [formatNumber, language, setLanguage, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}
