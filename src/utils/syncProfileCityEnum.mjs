export function syncProfileCityEnum(schema, cityValues) {
  const cityPath = schema.path("city");
  if (!cityPath) throw new Error("Profile schema is missing its city field.");

  const hasCurrentCityValues =
    cityPath.enumValues.length === cityValues.length &&
    cityValues.every((city, index) => cityPath.enumValues[index] === city);

  if (!hasCurrentCityValues) {
    cityPath.enum(false);
    cityPath.enum(...cityValues);
  }
}
