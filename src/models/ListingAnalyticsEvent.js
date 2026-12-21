import { Schema, model, models } from "mongoose";

const listingAnalyticsEventSchema = new Schema(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "Profile",
      required: true,
      immutable: true,
    },
    visitorHash: {
      type: String,
      required: true,
      immutable: true,
      select: false,
    },
    eventType: {
      type: String,
      enum: ["view", "phone_revealed", "phone_call_clicked"],
      required: true,
      immutable: true,
    },
    eventDay: {
      type: String,
      required: true,
      immutable: true,
    },
    occurredAt: {
      type: Date,
      required: true,
      immutable: true,
    },
  },
  { versionKey: false },
);

listingAnalyticsEventSchema.index(
  { listingId: 1, visitorHash: 1, eventType: 1, eventDay: 1 },
  { unique: true },
);
listingAnalyticsEventSchema.index({ listingId: 1, occurredAt: 1, eventType: 1 });
listingAnalyticsEventSchema.index({ occurredAt: 1, listingId: 1, eventType: 1 });

const ListingAnalyticsEvent =
  models.ListingAnalyticsEvent ||
  model("ListingAnalyticsEvent", listingAnalyticsEventSchema);

export default ListingAnalyticsEvent;
