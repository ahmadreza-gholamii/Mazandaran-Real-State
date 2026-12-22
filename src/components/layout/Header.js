"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FiLogIn, FiPlus } from "react-icons/fi";
import { FaUserAlt, FaHome } from "react-icons/fa";
import { HiOutlineSearch } from "react-icons/hi";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/theme-toggle";

function Header() {
  const { data } = useSession();
  const { language, setLanguage, t, formatNumber } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);

  useEffect(() => {
    if (!data?.user?.email) return undefined;

    let disposed = false;
    let isLoading = false;
    let timer;
    let controller;

    const loadPendingCount = async () => {
      if (disposed || isLoading) return;
      isLoading = true;
      controller = new AbortController();

      try {
        const response = await fetch("/api/admin/pending-count", {
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "common.serverError");
        if (!Number.isSafeInteger(result.count) || result.count < 0) {
          throw new Error("Invalid pending listing count response.");
        }
        if (!disposed) setPendingApprovalCount(result.count);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Could not load the admin pending listing badge.", error);
        }
      } finally {
        isLoading = false;
        if (!disposed) timer = window.setTimeout(loadPendingCount, 20000);
      }
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === "hidden") return;
      window.clearTimeout(timer);
      void loadPendingCount();
    };

    void loadPendingCount();
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      controller?.abort();
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [data?.user?.email, pathname]);
  const visiblePendingApprovalCount = data?.user?.email
    ? pendingApprovalCount
    : 0;

  const navItems = [
    { href: "/", label: t("nav.home"), icon: <FaHome /> },
    { href: "/buy-residential", label: t("nav.listings"), icon: <HiOutlineSearch /> },
    { href: "/dashboard/add", label: t("dashboard.addListing"), icon: <FiPlus /> },
    {
      href: data ? "/dashboard" : "/signin",
      label: data ? t("nav.account") : t("nav.login"),
      icon: <FaUserAlt />,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 shadow-sm shadow-black/[0.02] backdrop-blur-xl">
        <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-lg text-primary-foreground shadow-sm">
              <FaHome />
            </span>
            <span className="text-base font-black tracking-tight text-foreground sm:text-lg">
              {t("brand.name")}
            </span>
          </Link>
          <nav aria-label={t("nav.primary")} className="hidden md:block">
            <ul className="flex items-center gap-1">
              {navItems.slice(0, 2).map(({ href, label }) => (
                <li key={href}>
                  <Link
                    aria-current={pathname === href ? "page" : undefined}
                    className={`rounded-full px-4 py-2.5 text-sm font-bold transition ${
                      pathname === href
                        ? "bg-accent text-primary"
                        : "text-muted-foreground hover:bg-accent hover:text-primary"
                    }`}
                    href={href}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button asChild className="hidden h-auto items-center gap-2 rounded-full px-4 py-2.5 text-sm font-extrabold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:inline-flex" size="lg">
              <Link href="/dashboard/add">
                <FiPlus />
                <span>{t("dashboard.addListing")}</span>
              </Link>
            </Button>
          <ThemeToggle
            labels={{
              light: t("nav.enableLight"),
              dark: t("nav.enableDark"),
            }}
            className="size-10 rounded-full bg-background text-muted-foreground transition hover:border-primary hover:text-primary"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              setLanguage(language === "fa" ? "en" : "fa");
              router.refresh();
            }}
            className="size-10 rounded-full bg-background px-3 py-2 text-xs font-bold text-muted-foreground transition hover:border-primary hover:text-primary"
            aria-label={t("nav.switchLanguage")}
          >
            {t("nav.language")}
          </Button>
          {data ? (
            <Link
              className="relative flex size-10 items-center justify-center rounded-full bg-accent text-primary transition hover:bg-primary hover:text-primary-foreground"
              href="/dashboard"
              aria-label={
                visiblePendingApprovalCount > 0
                  ? `${t("nav.account")}: ${formatNumber(visiblePendingApprovalCount)}`
                  : t("nav.account")
              }
            >
              <FaUserAlt />
              {visiblePendingApprovalCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[0.65rem] font-black leading-none text-white shadow"
                  dir="ltr"
                >
                  {visiblePendingApprovalCount > 99
                    ? "99+"
                    : formatNumber(visiblePendingApprovalCount)}
                </span>
              )}
            </Link>
          ) : (
            <Button asChild className="h-auto items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold shadow-sm transition hover:opacity-90" size="lg">
              <Link href="/signin">
                <FiLogIn />
                <span className="hidden sm:inline">{t("nav.login")}</span>
              </Link>
            </Button>
          )}
          </div>
        </div>
      </header>
      <nav
        aria-label={t("nav.primary")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(16,40,30,0.08)] backdrop-blur-xl md:hidden"
      >
        <ul className="mx-auto flex max-w-xl items-stretch justify-around">
          {navItems.map(({ href, label, icon }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li className="flex flex-1" key={href}>
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[0.68rem] font-bold transition ${
                    active
                      ? "bg-accent text-primary shadow-sm ring-1 ring-inset ring-primary/20"
                      : "text-muted-foreground hover:bg-accent/50"
                  }`}
                  href={href}
                >
                  <span className={`text-lg ${active ? "scale-110" : ""}`}>
                    {icon}
                  </span>
                  <span className="max-w-full truncate">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export default Header;
