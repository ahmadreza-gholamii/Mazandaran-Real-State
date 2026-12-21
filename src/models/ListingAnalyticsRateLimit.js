import { Schema, model, models } from "mongoose";

const listingAnalyticsRateLimitSchema = new Schema(
  {
    _id: { type: String },
    windowStartedAt: { type: Date, required: true },
    count: { type: Number, required: true, min: 1 },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { versionKey: false },
);

const ListingAnalyticsRateLimit =
  models.ListingAnalyticsRateLimit ||
  model("ListingAnalyticsRateLimit", listingAnalyticsRateLimitSchema);

export default ListingAnalyticsRateLimit;
