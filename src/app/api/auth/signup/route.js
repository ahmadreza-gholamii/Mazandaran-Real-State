import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { NextResponse } from "next/server";
import { hashPassword } from "@/utils/auth";
import { isValidEmail } from "@/utils/validation";
import PasswordResetRateLimit from "@/models/PasswordResetRateLimit";
import {
  AUTH_SIGNUP_LIMIT,
  consumeFixedWindow,
  getAuthRateLimitKey,
  getClientAddress,
} from "@/utils/passwordResetRateLimit.mjs";

export async function POST(req) {
  try {
    await connectDB();

    let input;
    try {
      input = await req.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json({ error: "auth.signupError" }, { status: 400 });
      }
      throw error;
    }

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json({ error: "auth.signupError" }, { status: 400 });
    }

    const { email: rawEmail, password } = input;
    const email =
      typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const validEmail = isValidEmail(email);
    const validPassword =
      typeof password === "string" &&
      password.length >= 8 &&
      password.length <= 128 &&
      Buffer.byteLength(password, "utf8") <= 72;

    if (!validEmail || !validPassword)
      return NextResponse.json(
        {
          error: !validEmail
            ? "auth.invalidEmail"
            : typeof password === "string" && password.length < 8
              ? "auth.passwordTooShort"
              : "auth.passwordTooLong",
        },
        { status: 422 },
      );

    const allowed = await consumeFixedWindow({
      keyHash: getAuthRateLimitKey(
        "signup",
        getClientAddress(req.headers),
        process.env.NEXTAUTH_SECRET,
      ),
      limit: AUTH_SIGNUP_LIMIT,
      RateLimitModel: PasswordResetRateLimit,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "auth.signupError" },
        { status: 429 },
      );
    }

    const exitingUser = await User.findOne({ email }).select("_id").lean();

    if (exitingUser) {
      return NextResponse.json(
        {
          error: "auth.emailExists",
        },
        {
          status: 422,
        },
      );
    }

    const hashedPassword = await hashPassword(password);

    await User.create({
      email: email,
      password: hashedPassword,
    });
    return NextResponse.json(
      { message: "auth.signupSuccess" },
      { status: 201 },
    );
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json({ error: "auth.emailExists" }, { status: 422 });
    }
    console.error("Sign-up failed.");
    return NextResponse.json(
      { error: "auth.signupError" },
      { status: 500 },
    );
  }
}
