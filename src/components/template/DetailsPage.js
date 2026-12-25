import { SiHomebridge } from "react-icons/si";
import { HiOutlineLocationMarker } from "react-icons/hi";
import { BiCalendarCheck } from "react-icons/bi";
import { FiCheckCircle, FiXCircle } from "react-icons/fi";
import ItemList from "@/module/ItemList";
import Title from "@/module/Title";
import ShareButton from "@/module/ShareButton";
import { icons } from "@/constants/icons";
import { translate } from "@/i18n/translate";
import ImageCarousel from "@/components/module/ImageCarousel";
import FavoriteButton from "@/components/module/FavoriteButton";
import Card from "@/components/module/Card";
import Link from "next/link";
import DeleteListingButton from "@/components/module/DeleteListingButton";
import TransactionBadge from "@/components/module/TransactionBadge";
import { getSiteUrl } from "@/utils/siteUrl";
import { containsPersianText } from "@/utils/textFormatting.mjs";
import { formatPriceInWords } from "@/utils/numberFormatting.mjs";
import { Card as UICard } from "@/components/ui/card";
import ListingContactActions from "@/components/module/ListingContactActions";
import ListingViewTracker from "@/components/module/ListingViewTracker";
import ReportListingButton from "@/components/module/ReportListingButton";
import { EmptyState } from "@/components/ui/empty-state";

function DetailsPage({
  profile,
  language = "fa",
  relatedProfiles = [],
  isOwner = false,
  canViewContact = false,
  canEdit = isOwner,
  canReport = false,
  showReport = false,
  isAuthenticated = false,
}) {
  const {
    _id,
    title,
    location,
    description,
    amenities,
    rules,
    realState,
    phone,
    price,
    transactionType,
    deposit,
    monthlyRent,
    category,
    constructionDate,
    area,
    bedrooms,
    floor,
    hasParking,
    hasElevator,
    city,
    neighborhood,
    images = [],
  } = profile;
  const t = (key, values) => translate(language, key, values);
  const formatNumber = (value) =>
    new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(value);
  const isRent = transactionType === "rent";
  const pageUrl = new URL(`/buy-residential/${_id}`, getSiteUrl()).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: pageUrl,
    mainEntity: {
      "@type": "Accommodation",
      name: title,
      description,
      image: images.map((image) => image.url),
      address: {
        "@type": "PostalAddress",
        addressLocality: t(`city.${city}`),
        addressRegion: "Mazandaran",
        addressCountry: "IR",
      },
      floorSize:
        area === null || area === undefined
          ? undefined
          : { "@type": "QuantitativeValue", value: area, unitCode: "MTK" },
      numberOfBedrooms: bedrooms ?? undefined,
    },
  };
  return (
    <div className="space-y-12">
      <ListingViewTracker
        listingId={_id}
        enabled={Boolean(profile.published)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-8">
        <UICard
          as="article"
          className="gap-0 rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-7 lg:p-8"
        >
          <ImageCarousel
            images={images}
            title={title}
            fallback={icons[category]}
          />
          <p className="text-sm font-bold text-primary">
            {t("details.eyebrow")}
          </p>
          <div className="mt-2 flex items-start justify-between gap-4">
            <h1 className="text-2xl font-black leading-relaxed sm:text-3xl">
              {title}
            </h1>
            <FavoriteButton profileId={_id} />
          </div>
          <span className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <HiOutlineLocationMarker className="text-primary" />
            {city &&
              `${t(`city.${city}`)}${neighborhood ? ` · ${neighborhood}` : ""} · `}
            {location}
          </span>
          <Title>{t("details.propertyFeatures")}</Title>
          <dl className="grid gap-3 sm:grid-cols-2">
            <UICard className="gap-0 rounded-xl bg-accent p-3 ring-0">
              <dt className="text-xs text-muted-foreground">
                {t("form.area")}
              </dt>
              <dd className="mt-1 font-bold text-foreground">
                {area === null || area === undefined
                  ? t("common.none")
                  : `${formatNumber(area)} ${t("property.areaUnit")}`}
              </dd>
            </UICard>
            <UICard className="gap-0 rounded-xl bg-accent p-3 ring-0">
              <dt className="text-xs text-muted-foreground">
                {t("form.bedrooms")}
              </dt>
              <dd className="mt-1 font-bold text-foreground">
                {bedrooms === null || bedrooms === undefined
                  ? t("common.none")
                  : formatNumber(bedrooms)}
              </dd>
            </UICard>
            {floor !== null && floor !== undefined && (
              <UICard className="gap-0 rounded-xl bg-accent p-3 ring-0">
                <dt className="text-xs text-muted-foreground">
                  {t("form.floor")}
                </dt>
                <dd className="mt-1 font-bold text-foreground">
                  {formatNumber(floor)}
                </dd>
              </UICard>
            )}
            <UICard className="gap-0 rounded-xl bg-accent p-3 ring-0">
              <dt className="text-xs text-muted-foreground">
                {t("form.parking")}
              </dt>
              <dd className="mt-1 font-bold text-foreground">
                {hasParking === undefined ? (
                  t("common.none")
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    {hasParking ? (
                      <FiCheckCircle
                        aria-hidden="true"
                        className="text-emerald-600 dark:text-emerald-400"
                      />
                    ) : (
                      <FiXCircle aria-hidden="true" className="text-red-600" />
                    )}
                    {t(hasParking ? "common.yes" : "common.no")}
                  </span>
                )}
              </dd>
            </UICard>
            <UICard className="gap-0 rounded-xl bg-accent p-3 ring-0">
              <dt className="text-xs text-muted-foreground">
                {t("form.elevator")}
              </dt>
              <dd className="mt-1 font-bold text-foreground">
                {hasElevator === undefined ? (
                  t("common.none")
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    {hasElevator ? (
                      <FiCheckCircle
                        aria-hidden="true"
                        className="text-emerald-600 dark:text-emerald-400"
                      />
                    ) : (
                      <FiXCircle aria-hidden="true" className="text-red-600" />
                    )}
                    {t(hasElevator ? "common.yes" : "common.no")}
                  </span>
                )}
              </dd>
            </UICard>
          </dl>
          <Title>{t("details.description")}</Title>
          <p className="whitespace-pre-line text-sm leading-8 text-muted-foreground">
            {description}
          </p>
          <Title>
            {t("details.amenities")}{" "}
            <span className="text-sm font-bold text-muted-foreground">
              ({formatNumber((amenities || []).length)})
            </span>
          </Title>
          <ItemList data={amenities} language={language} />
          <Title>
            {t("details.rules")}{" "}
            <span className="text-sm font-bold text-muted-foreground">
              ({formatNumber((rules || []).length)})
            </span>
          </Title>
          <ItemList data={rules} language={language} />
          {isOwner && (
            <div className="mt-8 flex flex-row items-stretch gap-2 border-t border-border pt-5">
              {canEdit && (
                <Link
                  className="inline-flex h-11 w-full min-w-0 flex-1 items-center justify-center rounded-xl bg-accent px-2 text-xs font-extrabold text-primary transition hover:bg-primary hover:text-primary-foreground sm:px-4 sm:text-sm"
                  href={`/dashboard/my-profile/${_id}`}
                >
                  {t("dashboard.edit")}
                </Link>
              )}
              <DeleteListingButton
                profileId={_id}
                redirectTo="/dashboard/my-profile"
                className="h-11 w-full min-w-0 flex-1 rounded-xl px-2 text-xs font-bold sm:px-4 sm:text-sm"
              />
            </div>
          )}
        </UICard>
        <UICard
          as="aside"
          className="gap-0 rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6 lg:sticky lg:top-24"
        >
          <div className="flex items-center gap-3 border-b border-border pb-5">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-2xl text-primary">
              <SiHomebridge />
            </span>
            <div>
              <p
                className={`font-extrabold text-foreground ${containsPersianText(realState) ? "font-persian" : ""}`}
              >
                {t("details.agency", { name: realState })}
              </p>
              {canViewContact ? (
                <ListingContactActions
                  listingId={_id}
                  phone={phone}
                  language={language}
                />
              ) : (
                <Link
                  className="mt-1 inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-primary hover:underline"
                  href="/signin"
                >
                  {t("details.signinToViewPhone")}
                </Link>
              )}
            </div>
          </div>
          <div className="my-5">
            <TransactionBadge className="mb-3">
              {t(isRent ? "transaction.rent" : "transaction.sale")}
            </TransactionBadge>
            <p className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
              <span className="text-lg text-primary">{icons[category]}</span>
              {t(`category.${category}`)}
            </p>
            <p className="mt-3 text-xl font-black text-foreground">
              {formatNumber(isRent ? monthlyRent : price)} {t("currency.toman")}
              {isRent && ` ${t("currency.perMonth")}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatPriceInWords(isRent ? monthlyRent : price, language)}
              {isRent && ` ${t("currency.perMonth")}`}
            </p>
            {isRent && deposit > 0 && (
              <div className="mt-2 text-sm font-semibold text-muted-foreground">
                <p>
                  {t("property.depositValue", {
                    amount: formatNumber(deposit),
                  })}
                </p>
                <p className="mt-1 text-xs font-normal">
                  {formatPriceInWords(deposit, language)}
                </p>
              </div>
            )}
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <BiCalendarCheck className="text-primary" />
              {new Date(constructionDate).toLocaleDateString(
                language === "fa" ? "fa-IR" : "en-US",
              )}
            </p>
          </div>
          <ShareButton />
          <ReportListingButton
            canReport={canReport}
            isAuthenticated={isAuthenticated}
            listingId={_id}
            showReport={showReport}
          />
          {!canViewContact && (
            <Link
              className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              href="/signin"
            >
              {t("details.signinToViewPhone")}
            </Link>
          )}
        </UICard>
      </div>
      {profile.published && (
        <section>
          <h2 className="mb-5 text-2xl font-black">{t("details.related")}</h2>
          {relatedProfiles.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {relatedProfiles.map((relatedProfile) => (
                <article className="space-y-2" key={relatedProfile._id}>
                  <Card data={relatedProfile} language={language} />
                  <ul className="flex flex-wrap gap-1.5 px-1">
                    {relatedProfile.reasons.map((reason) => (
                      <li
                        className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-primary"
                        key={reason}
                      >
                        {t(reason)}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              className="rounded-2xl border border-dashed border-border bg-surface p-8"
              description={t("details.relatedEmpty")}
              title={t("details.relatedEmptyTitle")}
            />
          )}
        </section>
      )}
    </div>
  );
}

export default DetailsPage;
