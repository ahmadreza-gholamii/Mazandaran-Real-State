export function containsPersianText(value = "") {
  return /[\u0600-\u06ff]/u.test(String(value));
}
