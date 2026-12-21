import PasswordResetRateLimit from "@/models/PasswordResetRateLimit";
import PasswordResetToken from "@/models/PasswordResetToken";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { sendPasswordChangedEmail } from "@/utils/resend";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { hashPassword } from "@/utils/auth";
import {
  completePasswordReset,
  getPasswordResetTokenStatus,
  hashPasswordResetToken,
  validatePasswordConfirmation,
} from "@/utils/passwordRecovery.mjs";
import {
  consumeFixedWindow,
  getClientAddress,
  hashRateLimitKey,
  PASSWORD_RESET_IP_LIMIT,
} from "@/utils/passwordResetRateLimit.mjs";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

function getTokenStatusResponse(status) {
  const error =
    status === "expired" ? "auth.resetTokenExpired" : "auth.resetTokenInvalid";
  return NextResponse.json(
    { error },
    { status: 400, headers: { "Cache-Control": "no-store" } },
  );
}

async function allowResetAttempt(req) {
  const keyHash = hashRateLimitKey(
    `password-reset:attempt:${getClientAddress(req.headers)}`,
    process.env.NEXTAUTH_SECRET,
  );
  return consumeFixedWindow({
    keyHash,
    limit: PASSWORD_RESET_IP_LIMIT,
    RateLimitModel: PasswordResetRateLimit,
  });
}

export async function POST(req) {
  let dbSession;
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

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json(
        { error: "api.requiredFields" },
        { status: 400 },
      );
    }
    const tokenHash = hashPasswordResetToken(input.token);
    if (!tokenHash) return getTokenStatusResponse("invalid");

    await connectDB();
    if (!(await allowResetAttempt(req))) {
      return NextResponse.json(
        { error: "auth.resetRequestThrottled" },
        { status: 429, headers: { "Cache-Control": "no-store" } },
      );
    }

    const tokenRecord = await PasswordResetToken.findOne({ tokenHash }).lean();
    const tokenStatus = getPasswordResetTokenStatus(tokenRecord);
    if (tokenStatus !== "valid") return getTokenStatusResponse(tokenStatus);

    if (input.action === "validate") {
      return NextResponse.json(
        { valid: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const validation = validatePasswordConfirmation(
      input.password,
      input.confirmPassword,
    );
    if (validation.error) {
      return NextResponse.json(
        { error: validation.error },
        { status: 422, headers: { "Cache-Control": "no-store" } },
      );
    }

    const passwordHash = await hashPassword(input.password);
    dbSession = await mongoose.startSession();
    const result = await completePasswordReset({
      tokenHash,
      passwordHash,
      now: new Date(),
      repository: {
        withTransaction: (callback) => dbSession.withTransaction(callback),
        findToken: (hash) =>
          PasswordResetToken.findOne({ tokenHash: hash })
            .session(dbSession)
            .lean(),
        consumeToken: (hash, now) =>
          PasswordResetToken.findOneAndUpdate(
            { tokenHash: hash, usedAt: null, expiresAt: { $gt: now } },
            { $set: { usedAt: now } },
            { new: true, session: dbSession },
          )
            .select("userId")
            .lean(),
        updatePassword: (userId, hashedPassword, now) =>
          User.findOneAndUpdate(
            { _id: userId },
            {
              $set: { password: hashedPassword, passwordChangedAt: now },
              $inc: { sessionVersion: 1 },
            },
            { new: true, session: dbSession },
          )
            .select("email fullName")
            .lean(),
        invalidateOutstandingTokens: (userId, now) =>
          PasswordResetToken.updateMany(
            { userId, usedAt: null },
            { $set: { usedAt: now } },
            { session: dbSession },
          ),
      },
    });
    await dbSession.endSession();
    dbSession = null;

    if (result.status !== "success") {
      return getTokenStatusResponse(result.status);
    }

    const updatedUser = result.user;
    if (updatedUser) {
      try {
        await sendPasswordChangedEmail({
          email: updatedUser.email,
          name: updatedUser.fullName,
          language: await getServerLanguage(),
        });
      } catch (error) {
        console.error("Password change notification could not be delivered.", {
          name: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }

    return NextResponse.json(
      { message: "auth.passwordResetSuccess" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Password reset failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    if (dbSession) await dbSession.endSession();
  }
}
