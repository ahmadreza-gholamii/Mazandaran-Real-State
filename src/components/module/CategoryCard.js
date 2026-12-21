import Image from "next/image";
import Link from "next/link";
import { translate } from "@/i18n/translate";
import { Card } from "@/components/ui/card";

function CategoryCard({ title, name, language = "fa" }) {
  const t = (key) => translate(language, key);
  return (
    <Card
      as={Link}
      href={`/buy-residential?category=${name}`}
      className="group gap-0 overflow-hidden rounded-3xl border border-border bg-surface p-0 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-accent">
        <Image
          src={`/images/${name}.png`}
          alt={t(`category.${name}`) || title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 280px"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <h3 className="absolute inset-x-4 bottom-4 text-start text-lg font-black text-white drop-shadow sm:text-xl">
          {t(`category.${name}`) || title}
        </h3>
      </div>
      <div className="flex items-center justify-between px-4 py-3 text-sm font-bold text-muted-foreground">
        <span>{t("listing.view")}</span>
        <span aria-hidden="true" className="text-primary">←</span>
      </div>
    </Card>
  );
}

export default CategoryCard;
