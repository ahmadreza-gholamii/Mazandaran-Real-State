import mongoose from "mongoose";
import {
  LISTING_REPORT_REASONS,
  LISTING_REPORT_STATUSES,
} from "../constants/listingReports.mjs";

const { Schema, model, models } = mongoose;

const reviewEventSchema = new Schema(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    previousStatus: {
      type: String,
      enum: LISTING_REPORT_STATUSES,
      required: true,
      immutable: true,
    },
    newStatus: {
      type: String,
      enum: LISTING_REPORT_STATUSES,
      required: true,
      immutable: true,
    },
    note: {
      type: String,
      maxlength: 500,
      default: "",
      immutable: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { _id: false },
);

const listingReportSchema = new Schema(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "Profile",
      required: true,
      immutable: true,
    },
    reporterId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      select: false,
    },
    reason: {
      type: String,
      enum: LISTING_REPORT_REASONS,
      required: true,
      immutable: true,
    },
    details: { type: String, trim: true, maxlength: 1000, default: "" },
    status: {
      type: String,
      enum: LISTING_REPORT_STATUSES,
      default: "new",
      required: true,
    },
    reviewHistory: { type: [reviewEventSchema], default: [] },
  },
  { timestamps: true },
);

listingReportSchema.index(
  { listingId: 1, reporterId: 1 },
  { unique: true },
);
listingReportSchema.index({ status: 1, createdAt: 1, _id: 1 });
listingReportSchema.index({ listingId: 1, status: 1 });

const ListingReport =
  models.ListingReport || model("ListingReport", listingReportSchema);

export default ListingReport;
