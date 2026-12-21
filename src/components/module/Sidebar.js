import Link from "next/link";
import { HiFilter } from "react-icons/hi";
import { translate } from "@/i18n/translate";
import { Card } from "@/components/ui/card";

const categories = ["villa", "apartment", "office", "store"];

function Sidebar({ category: activeCategory = "", language = "fa" }) {
  const t = (key) => translate(language, key);
  return (
    <Card as="aside" className="h-fit gap-0 rounded-2xl border border-border bg-surface p-3 shadow-sm sm:p-4">
      <p className="mb-2 hidden items-center gap-2 px-2 font-extrabold text-foreground md:flex">
        <HiFilter className="text-primary" />
        {t("listing.categoryTitle")}
      </p>
      <nav aria-label={t("listing.categoryTitle")} className="flex gap-2 overflow-x-auto md:grid md:gap-1">
        <Link
          aria-current={!activeCategory ? "page" : undefined}
          className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold transition md:py-3 ${
            !activeCategory ? "bg-accent text-primary" : "text-muted-foreground hover:bg-accent hover:text-primary"
          }`}
          href="/buy-residential"
        >
          {t("listing.categoryAll")}
        </Link>
        {categories.map((categoryValue) => (
          <Link
            aria-current={categoryValue === activeCategory ? "page" : undefined}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition md:py-3 ${
              categoryValue === activeCategory
                ? "bg-accent text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-primary"
            }`}
            href={{
              pathname: "/buy-residential",
              query: { category: categoryValue },
            }}
            key={categoryValue}
          >
            {t(`category.${categoryValue}`)}
          </Link>
        ))}
      </nav>
    </Card>
  );
}

export default Sidebar;
