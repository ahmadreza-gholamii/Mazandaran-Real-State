import { translate } from "@/i18n/translate";

function ItemList({ data = [], language = "fa" }) {
  const t = (key) => translate(language, key);
  return (
    <div>
      {data.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {data.map((amenity, index) => (
            <li className="rounded-xl bg-accent px-4 py-3 text-sm text-foreground" key={index}>{amenity}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("details.noItems")}</p>
      )}
    </div>
  );
}

export default ItemList;
