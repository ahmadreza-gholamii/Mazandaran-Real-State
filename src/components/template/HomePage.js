import Image from "next/image";
import CategoryCard from "../module/CategoryCard";
import { FaCity, FaHome, FaKey, FaPlus } from "react-icons/fa";
import { HiOutlineArrowLeft, HiOutlineSearch } from "react-icons/hi";
import Link from "next/link";
import Card from "@/components/module/Card";
import { translate } from "@/i18n/translate";
import {
  CITY_OPTIONS,
  POPULAR_CITY_VALUES,
} from "@/constants/listingOptions.mjs";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card as UICard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Label } from "@/components/ui/label";

function HomePage({ popularListings, language = "fa" }) {
  const t = (key, values) => translate(language, key, values);

  return (
    <div className="space-y-14 sm:space-y-20">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-primary text-primary-foreground shadow-xl shadow-black/10">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.12),transparent_52%)]" />
        <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:p-14">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/10 px-3.5 py-2 text-sm font-bold text-primary-foreground">
              <FaHome aria-hidden="true" />
              {t("home.badge")}
            </span>
            <h1 className="mt-6 max-w-2xl text-3xl font-black leading-[1.65] tracking-tight sm:mt-7 sm:text-5xl sm:leading-[1.7]">
              {t("home.heroTitle")}
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-8 text-primary-foreground/85 sm:mt-7 sm:text-base sm:leading-9">
              {t("home.heroDescription")}
            </p>
            <UICard
              as="form"
              className="mt-7 grid gap-3 rounded-2xl border border-border bg-background p-3 text-foreground shadow-xl shadow-black/10 sm:grid-cols-[minmax(8rem,0.8fr)_minmax(9rem,1fr)_auto] sm:items-end sm:p-2"
              action="/buy-residential"
              method="get"
            >
              <Label className="grid gap-1 px-2 text-xs font-bold text-muted-foreground">
                {t("filter.transactionType")}
                <Select defaultValue="sale" name="transactionType">
                  <SelectTrigger
                    aria-label={t("filter.transactionType")}
                    className="h-10 w-full rounded-lg bg-background px-3 text-sm font-bold text-foreground"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sale">
                      {t("transaction.sale")}
                    </SelectItem>
                    <SelectItem value="rent">
                      {t("transaction.rent")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Label>
              <Label className="grid gap-1 px-2 text-xs font-bold text-muted-foreground">
                {t("filter.city")}
                <Select name="city">
                  <SelectTrigger
                    aria-label={t("filter.city")}
                    className="h-10 w-full rounded-lg bg-background px-3 text-sm font-bold text-foreground"
                  >
                    <SelectValue placeholder={t("filter.anyCity")} />
                  </SelectTrigger>
                  <SelectContent>
                    {CITY_OPTIONS.map(({ value }) => (
                      <SelectItem key={value} value={value}>
                        {t(`city.${value}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Label>
              <Button
                className="h-10 rounded-xl px-4 text-sm font-extrabold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:min-w-32"
                type="submit"
              >
                <HiOutlineSearch className="text-lg" aria-hidden="true" />
                {t("home.searchListings")}
              </Button>
            </UICard>
            <Link
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary-foreground/80 transition hover:text-primary-foreground"
              href="/dashboard/add"
            >
              <FaPlus className="text-xs" aria-hidden="true" />
              {t("home.createListing")}
              <HiOutlineArrowLeft aria-hidden="true" />
            </Link>
          </div>
          <div className="relative min-h-[14rem] overflow-hidden rounded-[1.75rem] border border-border bg-muted shadow-2xl sm:min-h-[20rem] lg:min-h-[22rem]">
            <Image
              alt={t("home.heroTitle")}
              className="object-cover"
              fill
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 45vw, 560px"
              src="/images/hero-home.jpg"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-x-5 bottom-5 rounded-2xl border border-white/20 bg-white/15 p-4 text-white shadow-xl backdrop-blur-md">
              <p className="flex items-center gap-2 text-sm font-bold">
                <FaKey aria-hidden="true" />
                {t("home.photoCaption")}
              </p>
              <p className="mt-1 text-xs text-white/80">
                {t("home.heroDescription")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="pathways-title" className="page-section">
        <div className="mb-6">
          <p className="text-sm font-extrabold text-primary">
            {t("home.servicesEyebrow")}
          </p>
          <h2
            className="mt-2 text-2xl font-black tracking-tight sm:text-3xl"
            id="pathways-title"
          >
            {t("home.servicesTitle")}
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: t("service.buy"),
              description: t("home.buyDescription"),
              href: "/buy-residential?transactionType=sale",
              icon: <HiOutlineSearch />,
            },
            {
              title: t("service.rent"),
              description: t("home.rentDescription"),
              href: "/buy-residential?transactionType=rent",
              icon: <FaKey />,
            },
            {
              title: t("home.createListing"),
              description: t("home.postDescription"),
              href: "/dashboard/add",
              icon: <FaPlus />,
            },
          ].map((item) => (
            <UICard
              as={Link}
              className="group flex items-start gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              href={item.href}
              key={item.title}
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-xl text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                {item.icon}
              </span>
              <span>
                <strong className="block text-base font-extrabold text-foreground">
                  {item.title}
                </strong>
                <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                  {item.description}
                </span>
              </span>
              <HiOutlineArrowLeft
                className="ms-auto shrink-0 text-muted-foreground transition group-hover:-translate-x-1 group-hover:text-primary"
                aria-hidden="true"
              />
            </UICard>
          ))}
        </div>
      </section>

      <section aria-labelledby="categories-title" className="page-section">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold text-primary">
              {t("home.categoriesEyebrow")}
            </p>
            <h2
              className="mt-2 text-2xl font-black tracking-tight sm:text-3xl"
              id="categories-title"
            >
              {t("home.categoriesTitle")}
            </h2>
          </div>
          <Link
            href="/buy-residential"
            className="hidden items-center gap-1 text-sm font-bold text-primary sm:inline-flex"
          >
            {t("home.allListings")} <HiOutlineArrowLeft aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <CategoryCard title="خانه ویلایی" name="villa" language={language} />
          <CategoryCard title="آپارتمان" name="apartment" language={language} />
          <CategoryCard title="مغازه" name="store" language={language} />
          <CategoryCard title="دفتر" name="office" language={language} />
        </div>
      </section>

      <section
        aria-labelledby="popular-listings-title"
        className="page-section"
      >
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold text-primary">
              {t("home.popularListingsEyebrow")}
            </p>
            <h2
              className="mt-2 text-2xl font-black tracking-tight sm:text-3xl"
              id="popular-listings-title"
            >
              {t("home.popularListings")}
            </h2>
          </div>
          <Link
            href="/buy-residential"
            className="hidden items-center gap-1 text-sm font-bold text-primary sm:inline-flex"
          >
            {t("home.allListings")} <HiOutlineArrowLeft aria-hidden="true" />
          </Link>
        </div>
        {popularListings.length === 0 && (
          <EmptyState
            className="rounded-2xl border border-border bg-surface p-6"
            title={t("listing.emptyDescription")}
          />
        )}
        {popularListings.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {popularListings.map((profile) => (
              <Card key={profile._id} data={profile} language={language} />
            ))}
          </div>
        )}
      </section>

      <UICard
        as="section"
        aria-labelledby="cities-title"
        className="page-section gap-0 rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-8"
      >
        <div className="mb-5">
          <p className="text-sm font-extrabold text-primary">
            {t("home.citiesEyebrow")}
          </p>
          <h2
            className="mt-2 text-2xl font-black tracking-tight"
            id="cities-title"
          >
            {t("home.citiesTitle")}
          </h2>
        </div>
        <ul className="flex flex-wrap gap-2.5">
          {POPULAR_CITY_VALUES.map((value) => (
            <li key={value}>
              <Link
                href={{ pathname: "/buy-residential", query: { city: value } }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-bold text-muted-foreground transition hover:border-primary hover:bg-accent hover:text-primary"
              >
                <FaCity aria-hidden="true" />
                {t(`city.${value}`)}
              </Link>
            </li>
          ))}
        </ul>
      </UICard>
    </div>
  );
}

export default HomePage;
