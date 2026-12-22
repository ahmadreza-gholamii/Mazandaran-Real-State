"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "../module/LogoutButton";
import { CgProfile } from "react-icons/cg";
import {
  FiClock,
  FiGrid,
  FiHeart,
  FiList,
  FiPlusCircle,
  FiSearch,
  FiBarChart2,
  FiUsers,
} from "react-icons/fi";
import { useLanguage } from "@/i18n/LanguageContext";
import { Card } from "@/components/ui/card";

function DashboardSidebar({ children, role, email }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const navItems = [
    { href: "/dashboard", label: t("dashboard.account"), icon: <FiGrid /> },
    { href: "/dashboard/my-profile", label: t("dashboard.myListings"), icon: <FiList /> },
    { href: "/dashboard/leads", label: t("leads.nav"), icon: <FiUsers /> },
    { href: "/dashboard/preferences", label: t("savedSearches.nav"), icon: <FiSearch /> },
    { href: "/dashboard/favorites", label: t("favorites.title"), icon: <FiHeart /> },
    { href: "/dashboard/add", label: t("dashboard.addListing"), icon: <FiPlusCircle /> },
    ...(role === "ADMIN"
      ? [
          {
            href: "/admin/overview",
            label: t("analytics.platformTitle"),
            icon: <FiBarChart2 />,
          },
          { href: "/admin", label: t("dashboard.pending"), icon: <FiClock /> },
        ]
      : []),
  ];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <Card as="aside" className="h-fit gap-0 rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-5 lg:sticky lg:top-24">
        <div className="mb-5 flex items-center gap-3 border-b border-border pb-5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-2xl text-primary">
            <CgProfile />
          </span>
          <div className="min-w-0">
            <p className="font-bold text-foreground">{role === "ADMIN" ? t("dashboard.admin") : t("dashboard.account")}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
        </div>
        <nav aria-label={t("nav.primary")} className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          {navItems.map(({ href, label, icon }) => {
            const active =
              href === "/dashboard"
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                  active
                    ? "bg-accent text-primary ring-1 ring-primary/15"
                    : "text-muted-foreground hover:bg-background hover:text-foreground"
                }`}
                href={href}
                key={href}
              >
                <span className="text-lg">{icon}</span>
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-4 border-t border-border pt-4">
          <LogoutButton />
        </div>
      </Card>
      <section className="min-w-0">{children}</section>
    </div>
  );
}

export default DashboardSidebar;
