import PasswordResetRateLimit from "@/models/PasswordResetRateLimit";
import PasswordResetToken from "@/models/PasswordResetToken";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { sendPasswordResetEmail } from "@/utils/resend";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { isValidEmail } from "@/utils/validation";
import { requestPasswordReset } from "@/utils/passwordRecovery.mjs";
import {
  getClientAddress,
  isPasswordResetRequestAllowed,
} from "@/utils/passwordResetRateLimit.mjs";
import { NextResponse } from "next/server";

const genericResponse = () =>
  NextResponse.json(
    { message: "auth.resetRequestAccepted" },
    { headers: { "Cache-Control": "no-store" } },
  );

export async function POST(req) {
  try {
    let input;
    try {
      input = await req.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json(
          { error: "api.requiredFields" },
          { status: 400 },
        );
      }
      throw error;
    }

    const email =
      input && typeof input === "object" && !Array.isArray(input) &&
      typeof input.email === "string"
        ? input.email.trim().toLowerCase()
        : "";
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "auth.invalidEmail" },
        { status: 422 },
      );
    }

    await connectDB();
    const allowed = await isPasswordResetRequestAllowed({
      email,
      address: getClientAddress(req.headers),
      secret: process.env.NEXTAUTH_SECRET,
      RateLimitModel: PasswordResetRateLimit,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "auth.resetRequestThrottled" },
        { status: 429 },
      );
    }

    const user = await User.findOne({ email })
      .select("_id email fullName")
      .lean();
    const now = new Date();
    await requestPasswordReset({
      user,
      now,
      repository: {
        invalidateOutstandingTokens: (userId, usedAt) =>
          PasswordResetToken.updateMany(
            { userId, usedAt: null },
            { $set: { usedAt } },
          ),
        createToken: async (record) =>
          (await PasswordResetToken.create([record]))[0],
        revokeToken: (id, usedAt) =>
          PasswordResetToken.updateOne(
            { _id: id, usedAt: null },
            { $set: { usedAt } },
          ),
      },
      sendEmail: async ({ user: targetUser, token }) =>
        sendPasswordResetEmail({
          email: targetUser.email,
          name: targetUser.fullName,
          token,
          language: await getServerLanguage(),
        }),
      onDeliveryFailure: (error, operation) => {
        console.error(
          operation === "send"
            ? "Password reset email delivery failed."
            : "Failed to revoke an unsent password reset token.",
          { name: error instanceof Error ? error.name : "UnknownError" },
        );
      },
    });

    return genericResponse();
  } catch (error) {
    console.error("Password reset request failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
