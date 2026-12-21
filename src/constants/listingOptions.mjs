export const TRANSACTION_TYPES = Object.freeze(["sale", "rent"]);

export const CITY_OPTIONS = Object.freeze([
  { value: "amol" },
  { value: "sari" },
  { value: "babol" },
  { value: "qaemshahr" },
  { value: "chalous" },
  { value: "nowshahr" },
  { value: "tonekabon" },
  { value: "ramsar" },
  { value: "behshahr" },
  { value: "neka" },
  { value: "noor" },
  { value: "mahmoudabad" },
  { value: "babolsar" },
  { value: "fereydunkenar" },
  { value: "abbasabad" },
]);

export const CITY_VALUES = Object.freeze(
  CITY_OPTIONS.map(({ value }) => value),
);

export const LEGACY_MAZANDARAN_CITY_VALUES = Object.freeze(["mazandaran"]);
export const PUBLIC_CITY_VALUES = Object.freeze([
  ...CITY_VALUES,
  ...LEGACY_MAZANDARAN_CITY_VALUES,
]);

export const POPULAR_CITY_VALUES = Object.freeze([
  "amol",
  "sari",
  "babol",
  "qaemshahr",
  "chalous",
  "nowshahr",
]);

