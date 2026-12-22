import { Schema, model, models } from "mongoose";

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "interested",
  "visit_scheduled",
  "negotiating",
  "converted",
  "lost",
];
export const LEAD_PRIORITIES = ["low", "normal", "high"];
export const LEAD_SOURCES = ["phone_revealed", "phone_call_clicked"];

const leadNoteSchema = new Schema(
  {
    text: { type: String, required: true, maxlength: 2000, trim: true },
    createdAt: { type: Date, required: true },
  },
  { _id: false },
);

const leadActivitySchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        "lead_created",
        "status_changed",
        "priority_changed",
        "note_added",
        "follow_up_scheduled",
        "follow_up_canceled",
        "follow_up_completed",
      ],
      required: true,
    },
    from: { type: String, default: "" },
    to: { type: String, default: "" },
    createdAt: { type: Date, required: true },
  },
  { _id: false },
);

const leadSchema = new Schema(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "Profile",
      required: true,
      immutable: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    interestedUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    name: { type: String, trim: true, maxlength: 80, default: "" },
    phone: { type: String, trim: true, maxlength: 32, default: "" },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    source: { type: String, enum: LEAD_SOURCES, required: true },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: "new",
      required: true,
    },
    priority: {
      type: String,
      enum: LEAD_PRIORITIES,
      default: "normal",
      required: true,
    },
    notes: { type: [leadNoteSchema], default: [] },
    activities: { type: [leadActivitySchema], default: [] },
    nextFollowUpAt: { type: Date, default: null },
    followUpCompletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

leadSchema.index(
  { listingId: 1, interestedUserId: 1 },
  { unique: true },
);
leadSchema.index({ ownerId: 1, createdAt: -1 });
leadSchema.index({ ownerId: 1, status: 1, createdAt: -1 });
leadSchema.index({ ownerId: 1, nextFollowUpAt: 1, status: 1 });

const Lead = models.Lead || model("Lead", leadSchema);

export default Lead;
