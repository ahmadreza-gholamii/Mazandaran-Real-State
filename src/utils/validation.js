export function normalizeDigits(value = "") {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export function isValidEmail(value = "") {
  const email = String(value).trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function validateNewPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    return { error: "auth.passwordTooShort" };
  }
  if (
    password.length > 128 ||
    new TextEncoder().encode(password).length > 72
  ) {
    return { error: "auth.passwordTooLong" };
  }
  return { valid: true };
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
