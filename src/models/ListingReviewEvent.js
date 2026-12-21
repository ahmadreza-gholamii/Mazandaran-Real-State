import { Schema, model, models } from "mongoose";
import { LISTING_STATUSES } from "@/utils/listingStatus.mjs";

const listingReviewEventSchema = new Schema(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "Profile",
      required: true,
      immutable: true,
    },
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    previousStatus: {
      type: String,
      enum: LISTING_STATUSES,
      required: true,
      immutable: true,
    },
    newStatus: {
      type: String,
      enum: LISTING_STATUSES,
      required: true,
      immutable: true,
    },
    actionType: {
      type: String,
      enum: ["published", "needs_revision", "rejected"],
      required: true,
      immutable: true,
    },
    comment: {
      type: String,
      maxlength: 1000,
      default: "",
      immutable: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { versionKey: false },
);

listingReviewEventSchema.index({ listingId: 1, createdAt: -1 });
listingReviewEventSchema.index({ adminId: 1, createdAt: -1 });

const ListingReviewEvent =
  models.ListingReviewEvent ||
  model("ListingReviewEvent", listingReviewEventSchema);

export default ListingReviewEvent;
