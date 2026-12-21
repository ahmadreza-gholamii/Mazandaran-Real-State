import { translations } from "./translations";

export function translate(language, key, values = {}) {
  const messages = translations[language] || translations.en;
  const message = messages[key] ?? translations.en[key] ?? key;
  return message.replace(/\{(\w+)\}/g, (_, name) => {
    const value = values[name];
    return typeof value === "number"
      ? new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(value)
      : String(value ?? "");
  });
}
