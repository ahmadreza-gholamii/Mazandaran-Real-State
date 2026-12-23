"use client";

import { CITY_OPTIONS, TRANSACTION_TYPES } from "@/constants/listingOptions.mjs";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  MAX_FORMATTED_AREA_LENGTH,
  MAX_FORMATTED_PRICE_LENGTH,
  formatAreaInput,
  formatAreaInWords,
  formatPriceInput,
  formatPriceInWords,
  normalizeNumericInput,
} from "@/utils/numberFormatting.mjs";
import { normalizeDigits } from "@/utils/validation";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormField } from "@/components/ui/form-field";

const inputClass =
  "h-12 w-full rounded-xl bg-background px-4 py-3 text-sm text-foreground";

function ListingPropertyFields({ profileData, setProfileData }) {
  const { language, t } = useLanguage();

  const update = (values) => {
    setProfileData((current) => ({ ...current, ...values }));
  };
  const updateAmount = (field, value) =>
    update({ [field]: formatPriceInput(value) });
  const updateInteger = (field, value, maxDigits) =>
    update({ [field]: normalizeNumericInput(value).slice(0, maxDigits) });
  const updateArea = (field, value) =>
    update({ [field]: formatAreaInput(value) });
  const updateFloor = (value) => {
    const normalized = normalizeDigits(value).replace(/[^\d-]/g, "");
    const digits = normalized.replace(/-/g, "").slice(0, 2);
    update({ floor: normalized.startsWith("-") ? `-${digits}` : digits });
  };

  return (
    <div className="grid gap-6">
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-foreground">
          {t("form.transactionType")}
        </legend>
        <RadioGroup
          className="grid grid-cols-2 gap-3"
          name="transactionType"
          onValueChange={(transactionType) => update({ transactionType })}
          value={profileData.transactionType}
        >
          {TRANSACTION_TYPES.map((type) => (
            <div
              className={`flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground ${
                profileData.transactionType === type
                  ? "border-primary bg-accent"
                  : ""
              }`}
              key={type}
            >
              <Label className="cursor-pointer" htmlFor={`transaction-${type}`}>
                {t(`transaction.${type}`)}
              </Label>
              <RadioGroupItem id={`transaction-${type}`} value={type} />
            </div>
          ))}
        </RadioGroup>
      </fieldset>

      {profileData.transactionType === "sale" ? (
        <FormField
          description={
            profileData.price
              ? formatPriceInWords(profileData.price, language)
              : undefined
          }
          descriptionClassName="text-xs"
          htmlFor="listing-sale-price"
          label={t("form.salePrice")}
          labelClassName="text-sm font-bold text-foreground"
        >
          <Input
            className={inputClass}
            dir="ltr"
            id="listing-sale-price"
            inputMode="numeric"
            maxLength={MAX_FORMATTED_PRICE_LENGTH}
            onChange={(event) => updateAmount("price", event.target.value)}
            required
            value={profileData.price}
          />
        </FormField>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            description={
              profileData.deposit
                ? formatPriceInWords(profileData.deposit, language)
                : undefined
            }
            descriptionClassName="text-xs"
            htmlFor="listing-deposit"
            label={t("form.deposit")}
            labelClassName="text-sm font-bold text-foreground"
          >
            <Input
              className={inputClass}
              dir="ltr"
              id="listing-deposit"
              inputMode="numeric"
              maxLength={MAX_FORMATTED_PRICE_LENGTH}
              onChange={(event) => updateAmount("deposit", event.target.value)}
              value={profileData.deposit}
            />
          </FormField>
          <FormField
            description={
              profileData.monthlyRent
                ? formatPriceInWords(profileData.monthlyRent, language)
                : undefined
            }
            descriptionClassName="text-xs"
            htmlFor="listing-monthly-rent"
            label={t("form.monthlyRent")}
            labelClassName="text-sm font-bold text-foreground"
          >
            <Input
              className={inputClass}
              dir="ltr"
              id="listing-monthly-rent"
              inputMode="numeric"
              maxLength={MAX_FORMATTED_PRICE_LENGTH}
              onChange={(event) => updateAmount("monthlyRent", event.target.value)}
              value={profileData.monthlyRent}
            />
          </FormField>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            {t("form.rentAmountHelp")}
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          description={
            profileData.area
              ? formatAreaInWords(profileData.area, language)
              : undefined
          }
          descriptionClassName="text-xs"
          htmlFor="listing-area"
          label={t("form.area")}
          labelClassName="text-sm font-bold text-foreground"
        >
          <Input
            className={inputClass}
            dir="ltr"
            id="listing-area"
            inputMode="decimal"
            maxLength={MAX_FORMATTED_AREA_LENGTH}
            max="1000000"
            min="1"
            onChange={(event) => updateArea("area", event.target.value)}
            required
            value={profileData.area}
          />
        </FormField>
        <FormField
          htmlFor="listing-bedrooms"
          label={t("form.bedrooms")}
          labelClassName="text-sm font-bold text-foreground"
        >
          <Input
            className={inputClass}
            dir="ltr"
            id="listing-bedrooms"
            inputMode="numeric"
            maxLength={2}
            max="30"
            min="0"
            onChange={(event) => updateInteger("bedrooms", event.target.value, 2)}
            required
            value={profileData.bedrooms}
          />
        </FormField>
        <FormField
          htmlFor="listing-floor"
          label={t("form.floor")}
          labelClassName="text-sm font-bold text-foreground"
        >
          <Input
            className={inputClass}
            dir="ltr"
            id="listing-floor"
            inputMode="numeric"
            maxLength={3}
            max="200"
            min="-5"
            onChange={(event) => updateFloor(event.target.value)}
            value={profileData.floor}
          />
        </FormField>
      </div>

      <fieldset className="flex flex-wrap gap-5">
        <legend className="mb-3 text-sm font-bold text-foreground">
          {t("form.features")}
        </legend>
        <Label className="flex items-center gap-2 text-sm font-semibold text-foreground" htmlFor="listing-parking">
          <Checkbox
            checked={profileData.hasParking}
            id="listing-parking"
            onCheckedChange={(checked) => update({ hasParking: checked === true })}
          />
          <span>{t("form.parking")}</span>
        </Label>
        <Label className="flex items-center gap-2 text-sm font-semibold text-foreground" htmlFor="listing-elevator">
          <Checkbox
            checked={profileData.hasElevator}
            id="listing-elevator"
            onCheckedChange={(checked) => update({ hasElevator: checked === true })}
          />
          <span>{t("form.elevator")}</span>
        </Label>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label className="text-sm font-bold text-foreground" htmlFor="listing-city">
            {t("form.city")}
          </Label>
          <Select
            name="city"
            onValueChange={(city) => update({ city })}
            required
            value={profileData.city || undefined}
          >
            <SelectTrigger
              aria-label={t("form.city")}
              className={inputClass}
              id="listing-city"
            >
              <SelectValue placeholder={t("form.selectCity")} />
            </SelectTrigger>
            <SelectContent>
              {CITY_OPTIONS.map(({ value }) => (
                <SelectItem key={value} value={value}>
                  {t(`city.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <FormField
          htmlFor="listing-neighborhood"
          label={t("form.neighborhood")}
          labelClassName="text-sm font-bold text-foreground"
        >
          <Input
            className={inputClass}
            id="listing-neighborhood"
            maxLength={100}
            onChange={(event) => update({ neighborhood: event.target.value })}
            required
            value={profileData.neighborhood}
          />
        </FormField>
      </div>
    </div>
  );
}

export default ListingPropertyFields;
