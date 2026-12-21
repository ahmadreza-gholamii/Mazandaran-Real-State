import { Schema, model, models } from "mongoose";
import {
  CITY_VALUES,
  TRANSACTION_TYPES,
} from "@/constants/listingOptions.mjs";
import { LISTING_STATUSES } from "@/utils/listingStatus.mjs";
import { syncProfileCityEnum } from "@/utils/syncProfileCityEnum.mjs";

const profileSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    views: {
      type: Number,
      min: 0,
      default: 0,
    },
    realState: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      min: 1,
      required() {
        return this.transactionType === "sale";
      },
    },
    transactionType: {
      type: String,
      enum: TRANSACTION_TYPES,
      default: "sale",
      required: true,
    },
    deposit: {
      type: Number,
      min: 0,
      default: null,
    },
    monthlyRent: {
      type: Number,
      min: 0,
      default: null,
    },
    area: {
      type: Number,
      min: 1,
      max: 1_000_000,
      required: true,
    },
    bedrooms: {
      type: Number,
      min: 0,
      max: 30,
      required: true,
    },
    floor: {
      type: Number,
      min: -5,
      max: 200,
      default: null,
    },
    hasParking: {
      type: Boolean,
      default: false,
    },
    hasElevator: {
      type: Boolean,
      default: false,
    },
    city: {
      type: String,
      enum: CITY_VALUES,
      required: true,
    },
    neighborhood: {
      type: String,
      required: true,
      maxlength: 100,
      trim: true,
    },
    constructionDate: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ["villa", "apartment", "store", "office"],
      required: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
    rules: {
      type: [String],
      default: [],
    },
    images: {
      type: [
        new Schema(
          {
            url: { type: String, required: true },
            publicId: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    published: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: LISTING_STATUSES,
      default: "pending_review",
      required: true,
    },
    reviewReason: {
      type: String,
      maxlength: 1000,
      default: "",
    },
    submissionKeyHash: {
      type: String,
      select: false,
      immutable: true,
    },
    submissionDigest: {
      type: String,
      select: false,
      immutable: true,
    },
  },
  { timestamps: true },
);

profileSchema.index({ userId: 1, createdAt: -1 });
profileSchema.index(
  { userId: 1, submissionKeyHash: 1 },
  {
    unique: true,
    partialFilterExpression: { submissionKeyHash: { $type: "string" } },
  },
);
profileSchema.index({ status: 1, createdAt: 1 });
profileSchema.index({ published: 1, createdAt: -1, _id: -1 });
profileSchema.index({ published: 1, views: -1, createdAt: -1, _id: -1 });
profileSchema.index({ published: 1, category: 1, createdAt: -1, _id: -1 });
profileSchema.index({ published: 1, constructionDate: -1, _id: -1 });
profileSchema.index({
  published: 1,
  category: 1,
  constructionDate: -1,
  _id: -1,
});
profileSchema.index({
  published: 1,
  city: 1,
  transactionType: 1,
  createdAt: -1,
});
profileSchema.index({
  published: 1,
  city: 1,
  transactionType: 1,
  price: 1,
});
profileSchema.index({
  published: 1,
  city: 1,
  transactionType: 1,
  monthlyRent: 1,
});
profileSchema.index({
  published: 1,
  city: 1,
  transactionType: 1,
  area: 1,
});

const existingProfile = models.Profile;
if (existingProfile) {
  syncProfileCityEnum(existingProfile.schema, CITY_VALUES);
}

const Profile = existingProfile || model("Profile", profileSchema);
export default Profile;
