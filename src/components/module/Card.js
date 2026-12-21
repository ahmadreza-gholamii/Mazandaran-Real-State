import Link from "next/link";
import Image from "next/image";
import { BiLeftArrowAlt } from "react-icons/bi";
import { HiOutlineLocationMarker } from "react-icons/hi";
import { icons } from "@/constants/icons";
import { translate } from "@/i18n/translate";
import FavoriteButton from "@/components/module/FavoriteButton";
import { Card as ShadcnCard } from "@/components/ui/card";
import TransactionBadge from "@/components/module/TransactionBadge";

function Card({ data, language = "fa", showFavorite = true }) {
  const {
    _id,
    category,
    title,
    location,
    price,
    transactionType,
    monthlyRent,
    deposit,
    city,
    neighborhood,
    area,
    bedrooms,
    images = [],
  } = data;
  const t = (key, values) => translate(language, key, values);
  const formatNumber = (value) =>
    new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(value);
  const isRent = transactionType === "rent";
  const displayPrice = isRent ? monthlyRent : price;
  const cityLabel = city ? t(`city.${city}`) : "";
  return (
    <ShadcnCard as="article" className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface p-3 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl sm:p-4">
      <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-accent">
        {images[0]?.url ? (
          <Image
            src={images[0].url}
            alt={title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-4xl text-primary">
            {icons[category] || icons.villa}
          </div>
        )}
        <TransactionBadge className="absolute inset-s-3 top-3 shadow" transactionType={transactionType}>
          {t(isRent ? "transaction.rent" : "transaction.sale")}
        </TransactionBadge>
        {showFavorite && (
          <div className="absolute inset-e-3 top-3">
            <FavoriteButton profileId={_id} />
          </div>
        )}
      </div>
      <p className="mt-3 line-clamp-1 text-base font-extrabold text-foreground sm:mt-4 sm:text-lg">{title}</p>
      {cityLabel && (
        <p className="mt-1.5 text-sm font-semibold text-muted-foreground">
          {cityLabel}
          {neighborhood ? ` · ${neighborhood}` : ""}
        </p>
      )}
      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
        <HiOutlineLocationMarker className="shrink-0 text-primary" />
        <span className="line-clamp-1">{location}</span>
      </p>
      {(area || bedrooms !== undefined) && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-muted-foreground">
          {area ? (
            <span className="rounded-lg bg-background px-2.5 py-1.5">
              {formatNumber(area)} {t("property.areaUnit")}
            </span>
          ) : null}
          {bedrooms !== undefined ? (
            <span className="rounded-lg bg-background px-2.5 py-1.5">
              {t("property.bedroomsCount", { count: formatNumber(bedrooms) })}
            </span>
          ) : null}
        </div>
      )}
      <p className="mt-4 border-t border-border pt-3 text-lg font-black text-primary">
        {displayPrice !== null && displayPrice !== undefined
          ? formatNumber(displayPrice)
          : t("common.none")}{" "}
        {t("currency.toman")}
        {isRent && ` ${t("currency.perMonth")}`}
      </p>
      {isRent && deposit > 0 && (
        <p className="mt-1 mb-3 text-xs font-semibold text-muted-foreground">
          {t("property.depositValue", { amount: formatNumber(deposit) })}
        </p>
      )}
      <Link className="mt-auto inline-flex min-h-10 items-center justify-between rounded-xl bg-accent px-3 py-2.5 text-sm font-extrabold text-primary transition hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground sm:px-4 sm:py-3" href={`/buy-residential/${_id}`} prefetch={false}>
        {t("listing.view")}
        <BiLeftArrowAlt aria-hidden="true" />
      </Link>
    </ShadcnCard>
  );
}

export default Card;
