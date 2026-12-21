export function normalizeDigits(value = "") {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export function isValidEmail(value = "") {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim());
}

export function normalizeIranianPhone(value = "") {
  let phone = normalizeDigits(value).replace(/[\s()-]/g, "");
  if (phone.startsWith("+98")) phone = `0${phone.slice(3)}`;
  else if (phone.startsWith("0098")) phone = `0${phone.slice(4)}`;
  else if (phone.startsWith("98")) phone = `0${phone.slice(2)}`;
  return phone;
}

export function isValidIranianPhone(value = "") {
  const phone = normalizeIranianPhone(value);
  return /^(?:09\d{9}|0[1-8]\d{8,9})$/.test(phone);
}

export function isValidIranianMobile(value = "") {
  return /^09\d{9}$/.test(normalizeIranianPhone(value));
}
