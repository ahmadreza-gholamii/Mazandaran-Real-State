import { Schema, model, models } from "mongoose";

const userSchema = new Schema({
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  fullName: {
    type: String,
    trim: true,
    maxlength: 80,
    default: "",
  },
  phone: {
    type: String,
    default: "",
  },
  password: {
    type: String,
    required: true,
  },
  sessionVersion: {
    type: Number,
    default: 0,
    min: 0,
  },
  passwordChangedAt: {
    type: Date,
    default: null,
  },
  role: {
    type: String,
    enum: ["USER", "ADMIN"],
    default: "USER",
  },
  favorites: [
    {
      type: Schema.Types.ObjectId,
      ref: "Profile",
    },
  ],
  createdAt: {
    type: Date,
    default: () => Date.now(),
    immutable: true,
  },
});

userSchema.index({ email: 1 }, { unique: true });

const User = models.User || model("User", userSchema);

export default User;
