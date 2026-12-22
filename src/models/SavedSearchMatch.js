import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const savedSearchMatchSchema = new Schema(
  {
    searchId: {
      type: Schema.Types.ObjectId,
      ref: "SavedSearch",
      required: true,
      immutable: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "Profile",
      required: true,
      immutable: true,
    },
    matchedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: false },
);

savedSearchMatchSchema.index({ searchId: 1, listingId: 1 }, { unique: true });
savedSearchMatchSchema.index({ userId: 1, matchedAt: -1 });

const SavedSearchMatch =
  models.SavedSearchMatch || model("SavedSearchMatch", savedSearchMatchSchema);

export default SavedSearchMatch;
