import assert from "node:assert/strict";
import mongoose from "mongoose";
import test from "node:test";
import { CITY_VALUES } from "../src/constants/listingOptions.mjs";
import { syncProfileCityEnum } from "../src/utils/syncProfileCityEnum.mjs";

test("refreshes cached Mongoose city enums after city options change", async () => {
  const modelName = `ProfileCityEnumTest${Date.now()}`;
  const schema = new mongoose.Schema({
    city: { type: String, enum: ["tehran"] },
  });
  const Profile = mongoose.model(modelName, schema);

  try {
    syncProfileCityEnum(Profile.schema, CITY_VALUES);

    await assert.doesNotReject(() => new Profile({ city: "sari" }).validate());
    await assert.rejects(
      () => new Profile({ city: "tehran" }).validate(),
      { name: "ValidationError" },
    );
  } finally {
    mongoose.deleteModel(modelName);
  }
});
