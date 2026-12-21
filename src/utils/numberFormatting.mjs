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
  const fraction = decimal.slice(separator + 1).replace(/\./g, "").slice(0, 2);
  return `${whole}.${fraction}`;
}

export function formatPriceInput(value = "") {
  const digits = normalizeNumericInput(value);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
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
