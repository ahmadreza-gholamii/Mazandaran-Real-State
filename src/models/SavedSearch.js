import mongoose from "mongoose";
import {
  CITY_VALUES,
  TRANSACTION_TYPES,
} from "../constants/listingOptions.mjs";

const { Schema, model, models } = mongoose;

const savedSearchSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    slot: { type: Number, min: 0, max: 19, required: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    category: {
      type: String,
      enum: ["", "villa", "apartment", "store", "office"],
      default: "",
    },
    transactionType: {
      type: String,
      enum: ["", ...TRANSACTION_TYPES],
      default: "",
    },
    city: { type: String, enum: ["", ...CITY_VALUES], default: "" },
    neighborhood: { type: String, trim: true, maxlength: 100, default: "" },
    minPrice: { type: Number, min: 0, default: null },
    maxPrice: { type: Number, min: 0, default: null },
    minArea: { type: Number, min: 0, max: 1_000_000, default: null },
    maxArea: { type: Number, min: 0, max: 1_000_000, default: null },
    minBedrooms: { type: Number, min: 0, max: 30, default: null },
    amenities: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      default: [],
    },
    hasParking: { type: Boolean, default: null },
    hasElevator: { type: Boolean, default: null },
    q: { type: String, trim: true, maxlength: 100, default: "" },
  },
  { timestamps: true },
);

savedSearchSchema.index({ userId: 1, updatedAt: -1 });
savedSearchSchema.index({ userId: 1, slot: 1 }, { unique: true });
savedSearchSchema.index({ category: 1, transactionType: 1, city: 1 });

const SavedSearch =
  models.SavedSearch || model("SavedSearch", savedSearchSchema);

export default SavedSearch;
