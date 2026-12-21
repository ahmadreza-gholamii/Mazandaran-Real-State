import Link from "next/link";
import { translate } from "@/i18n/translate";

function Footer({ language = "fa" }) {
  const t = (key) => translate(language, key);
  return (
    <footer className="mt-16 border-t border-border bg-surface pb-20 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] md:py-12 lg:px-8">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-black text-foreground">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">م</span>
            {t("brand.name")}
          </Link>
          <h3 className="mt-4 text-lg font-extrabold text-foreground">{t("footer.title")}</h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">{t("footer.description")}</p>
        </div>
        <div>
          <h4 className="font-extrabold text-foreground">{t("footer.quickAccess")}</h4>
          <ul className="mt-4 grid gap-3 text-sm">
            <li><Link className="text-muted-foreground transition hover:text-primary" href="/">{t("nav.home")}</Link></li>
            <li><Link className="text-muted-foreground transition hover:text-primary" href="/buy-residential">{t("nav.listings")}</Link></li>
            <li><Link className="text-muted-foreground transition hover:text-primary" href="/dashboard/favorites">{t("favorites.title")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-extrabold text-foreground">{t("footer.accountLinks")}</h4>
          <ul className="mt-4 grid gap-3 text-sm">
            <li><Link className="text-muted-foreground transition hover:text-primary" href="/dashboard">{t("nav.account")}</Link></li>
            <li><Link className="text-muted-foreground transition hover:text-primary" href="/dashboard/add">{t("dashboard.addListing")}</Link></li>
            <li className="text-muted-foreground">{t("footer.legal")}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
          {t("footer.copyright")}
        </p>
      </div>
    </footer>
  );
}

export default Footer;
