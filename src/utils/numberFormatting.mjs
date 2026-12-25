export const MAX_PRICE_DIGITS = 18;
export const MAX_FORMATTED_PRICE_LENGTH =
  MAX_PRICE_DIGITS + Math.floor((MAX_PRICE_DIGITS - 1) / 3);
export const MAX_AREA_DIGITS = 10;
export const MAX_FORMATTED_AREA_LENGTH =
  MAX_AREA_DIGITS + Math.floor((MAX_AREA_DIGITS - 1) / 3) + 1;

export function normalizeNumericInput(value = "") {
  const asciiDigits = String(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
  return asciiDigits.replace(/\D/g, "");
}

export function normalizeDecimalInput(value = "") {
  const normalized = String(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/٫/g, ".");
  const decimal = normalized.replace(/[^\d.]/g, "");
  const separator = decimal.indexOf(".");
  if (separator < 0) return decimal;
  const whole = decimal.slice(0, separator);
  const fraction = decimal
    .slice(separator + 1)
    .replace(/\./g, "")
    .slice(0, 2);
  return `${whole}.${fraction}`;
}

export function formatPriceInput(value = "") {
  const digits = normalizeNumericInput(value).slice(0, MAX_PRICE_DIGITS);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatAreaInput(value = "") {
  const normalized = normalizeDecimalInput(value);
  const separator = normalized.indexOf(".");
  const whole = separator < 0 ? normalized : normalized.slice(0, separator);
  const fraction = separator < 0 ? "" : normalized.slice(separator + 1);
  const limitedWhole = whole.slice(0, MAX_AREA_DIGITS);
  const limitedFraction = fraction.slice(
    0,
    Math.max(0, MAX_AREA_DIGITS - limitedWhole.length),
  );
  const groupedWhole = limitedWhole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const keepDecimalSeparator =
    separator >= 0 &&
    (limitedFraction.length > 0 || limitedWhole.length < MAX_AREA_DIGITS);

  return keepDecimalSeparator
    ? `${groupedWhole}.${limitedFraction}`
    : groupedWhole;
}

function formatGroupedNumber(digits, language, numberFormatter) {
  const unitNames =
    language === "fa"
      ? ["", "هزار", "میلیون", "میلیارد", "تریلیون", "کوادریلیون", "کوینتیلیون"]
      : [
          "",
          "thousand",
          "million",
          "billion",
          "trillion",
          "quadrillion",
          "quintillion",
        ];
  const groups = [];

  for (
    let end = digits.length, unitIndex = 0;
    end > 0;
    end -= 3, unitIndex += 1
  ) {
    const start = Math.max(0, end - 3);
    const group = Number(digits.slice(start, end));
    if (group > 0) {
      const unit = unitNames[unitIndex];
      groups.unshift(
        `${numberFormatter.format(group)}${unit ? ` ${unit}` : ""}`,
      );
    }
  }

  const conjunction = language === "fa" ? " و " : " and ";
  return groups.length ? groups.join(conjunction) : numberFormatter.format(0);
}

export function formatPriceInWords(value = "", language = "fa") {
  const digits = normalizeNumericInput(value);
  if (!digits) return "";

  const numberFormatter = new Intl.NumberFormat(
    language === "fa" ? "fa-IR" : "en-US",
  );
  const amount = formatGroupedNumber(digits, language, numberFormatter);
  return `${amount} ${language === "fa" ? "تومان" : "Toman"}`;
}

export function formatAreaInWords(value = "", language = "fa") {
  const normalized = normalizeDecimalInput(value);
  if (!normalized) return "";

  const separator = normalized.indexOf(".");
  const whole = separator < 0 ? normalized : normalized.slice(0, separator);
  if (!whole) return "";

  const numberFormatter = new Intl.NumberFormat(
    language === "fa" ? "fa-IR" : "en-US",
  );
  const amount = formatGroupedNumber(whole, language, numberFormatter);
  const fraction = separator < 0 ? "" : normalized.slice(separator + 1);
  const fractionalAmount = fraction
    ? `${language === "fa" ? " و " : " and "}${numberFormatter.format(
        Number(`0.${fraction}`),
      )}`
    : "";
  const areaUnit = language === "fa" ? "متر مربع" : "square meters";

  return `${amount}${fractionalAmount} ${areaUnit}`;
}

export function formatIranianMobile(value = "", language = "en") {
  const rawValue = String(value).trim();
  const asciiRawValue = rawValue
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
  const hasInternationalPrefix = /^(?:\+98|0098|98)/.test(
    asciiRawValue.replace(/\s+/g, ""),
  );
  const digits = normalizeNumericInput(asciiRawValue);
  const localNumber = digits.startsWith("0098")
    ? `0${digits.slice(4)}`
    : digits.startsWith("98")
      ? `0${digits.slice(2)}`
      : digits;

  if (!/^09\d{9}$/.test(localNumber)) return rawValue;

  const formattedNumber = hasInternationalPrefix
    ? `+98 ${localNumber.slice(1, 4)} ${localNumber.slice(4, 7)} ${localNumber.slice(7)}`
    : `${localNumber.slice(0, 4)} ${localNumber.slice(4, 7)} ${localNumber.slice(7)}`;
  if (language === "fa") {
    return formattedNumber.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[digit]);
  }
  return formattedNumber;
}
