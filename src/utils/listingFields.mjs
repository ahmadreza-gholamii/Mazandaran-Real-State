import {
  CITY_VALUES,
  TRANSACTION_TYPES,
} from "../constants/listingOptions.mjs";

function normalizeDigits(value) {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function parseInteger(value, { min, max, allowEmpty = false } = {}) {
  if (value === undefined || value === null || value === "") {
    return allowEmpty ? { value: null } : { error: true };
  }
  const text = normalizeDigits(value)
    .replace(/[,\u066c]/g, "")
    .trim();
  if (!/^-?\d+$/.test(text)) return { error: true };
  const parsed = Number(text);
  if (
    !Number.isSafeInteger(parsed) ||
    (min !== undefined && parsed < min) ||
    (max !== undefined && parsed > max)
  ) {
    return { error: true };
  }
  return { value: parsed };
}

function parseDecimal(value, { min, max } = {}) {
  if (value === undefined || value === null || value === "") {
    return { error: true };
  }
  const text = normalizeDigits(value)
    .replace(/[,\u066c]/g, "")
    .trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return { error: true };
  const parsed = Number(text);
  if (
    !Number.isFinite(parsed) ||
    (min !== undefined && parsed < min) ||
    (max !== undefined && parsed > max)
  ) {
    return { error: true };
  }
  return { value: parsed };
}

export function validateListingFields(input) {
  const { transactionType, city } = input;
  if (!TRANSACTION_TYPES.includes(transactionType)) {
    return { error: "api.invalidTransactionType" };
  }
  if (typeof city !== "string" || !CITY_VALUES.includes(city)) {
    return { error: "api.invalidCity" };
  }

  const neighborhood =
    typeof input.neighborhood === "string" ? input.neighborhood.trim() : "";
  if (!neighborhood || neighborhood.length > 100) {
    return { error: "api.invalidLocation" };
  }

  const area = parseDecimal(input.area, { min: 1, max: 1_000_000 });
  const bedrooms = parseInteger(input.bedrooms, { min: 0, max: 30 });
  const floor = parseInteger(input.floor, {
    min: -5,
    max: 200,
    allowEmpty: true,
  });
  if (area.error || bedrooms.error || floor.error) {
    return { error: "api.invalidPropertyDetails" };
  }

  if (
    typeof input.hasParking !== "boolean" ||
    typeof input.hasElevator !== "boolean"
  ) {
    return { error: "api.invalidPropertyDetails" };
  }

  const data = {
    transactionType,
    city,
    neighborhood,
    area: area.value,
    bedrooms: bedrooms.value,
    floor: floor.value,
    hasParking: input.hasParking,
    hasElevator: input.hasElevator,
    price: null,
    deposit: null,
    monthlyRent: null,
  };

  if (transactionType === "sale") {
    const price = parseInteger(input.price, {
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
    });
    if (price.error) return { error: "api.invalidPrice" };
    data.price = price.value;
  } else {
    const deposit = parseInteger(input.deposit, {
      min: 0,
      max: Number.MAX_SAFE_INTEGER,
    });
    const monthlyRent = parseInteger(input.monthlyRent, {
      min: 0,
      max: Number.MAX_SAFE_INTEGER,
    });
    if (deposit.error || monthlyRent.error) {
      return { error: "api.invalidPrice" };
    }
    if (!deposit.value && !monthlyRent.value) {
      return { error: "api.invalidPrice" };
    }
    data.deposit = deposit.value;
    data.monthlyRent = monthlyRent.value;
  }

  return { data };
}

export function parseListingFilterInteger(
  value,
  { max = Number.MAX_SAFE_INTEGER } = {},
) {
  if (value === null || value === "") return { value: null };
  return parseInteger(value, { min: 0, max });
}
