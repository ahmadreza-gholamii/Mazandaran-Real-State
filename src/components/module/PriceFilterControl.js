"use client";

import { useState } from "react";
import RangeFilterControl from "@/components/module/RangeFilterControl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { translate } from "@/i18n/translate";

function PriceFilterControl({
  initialTransactionType = "",
  initialMin = "",
  initialMax = "",
  language = "fa",
}) {
  const [transactionType, setTransactionType] = useState(
    initialTransactionType,
  );
  const t = (key) => translate(language, key);
  const isRent = transactionType === "rent";

  return (
    <>
      <Label className="grid gap-2 text-sm font-semibold text-foreground">
        {t("filter.transactionType")}
        <Select
          defaultValue={initialTransactionType || undefined}
          name="transactionType"
          onValueChange={setTransactionType}
        >
          <SelectTrigger
            aria-label={t("filter.transactionType")}
            className="h-10 w-full rounded-xl bg-background px-3"
          >
            <SelectValue placeholder={t("filter.any")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sale">{t("transaction.sale")}</SelectItem>
            <SelectItem value="rent">{t("transaction.rent")}</SelectItem>
          </SelectContent>
        </Select>
      </Label>
      <RangeFilterControl
        key={`price-${transactionType}`}
        minName="minPrice"
        maxName="maxPrice"
        minLabel={t(isRent ? "filter.minRent" : "filter.minPrice")}
        maxLabel={t(isRent ? "filter.maxRent" : "filter.maxPrice")}
        emptyLabel={t("filter.any")}
        initialMin={initialMin}
        initialMax={initialMax}
        rangeMax={isRent ? 1_000_000_000 : 50_000_000_000}
        valueStep={isRent ? 100_000 : 1_000_000}
        scaleMinimum={isRent ? 100_000 : 500_000_000}
        scale="log"
        unit={t("currency.toman")}
        language={language}
      />
    </>
  );
}

export default PriceFilterControl;
