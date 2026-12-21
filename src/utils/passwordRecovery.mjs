import { createHash, randomBytes } from "node:crypto";
import { validateNewPassword } from "./validation.js";

export { validateNewPassword };

export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;
export const PASSWORD_RESET_RATE_WINDOW_MS = 15 * 60 * 1000;

export function createPasswordResetToken() {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashPasswordResetToken(token),
  };
}

export function hashPasswordResetToken(token) {
  if (typeof token !== "string" || !/^[\w-]{43}$/.test(token)) return null;
  return createHash("sha256").update(token).digest("hex");
}

export function validatePasswordConfirmation(password, confirmPassword) {
  const validation = validateNewPassword(password);
  if (validation.error) return validation;
  if (password !== confirmPassword) {
    return { error: "auth.passwordMismatch" };
  }
  return { valid: true };
}

export function getPasswordResetTokenStatus(tokenRecord, now = new Date()) {
  if (!tokenRecord || tokenRecord.usedAt) return "invalid";
  if (
    !(tokenRecord.expiresAt instanceof Date) ||
    tokenRecord.expiresAt.getTime() <= now.getTime()
  ) {
    return "expired";
  }
  return "valid";
}

export async function requestPasswordReset({
  user,
  now,
  repository,
  sendEmail,
  onDeliveryFailure = () => {},
}) {
  if (!user) return { status: "accepted" };

  const { token, tokenHash } = createPasswordResetToken();
  await repository.invalidateOutstandingTokens(user._id, now);

  let resetRecord;
  try {
    resetRecord = await repository.createToken({
      userId: user._id,
      tokenHash,
      expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
    });
  } catch (error) {
    if (error?.code === 11000) return { status: "accepted" };
    throw error;
  }

  try {
    await sendEmail({ user, token });
  } catch (error) {
    try {
      await repository.revokeToken(resetRecord._id, new Date());
    } catch (cleanupError) {
      onDeliveryFailure(cleanupError, "revoke");
    }
    onDeliveryFailure(error, "send");
  }
  return { status: "accepted" };
}

export function isSessionVersionValid(tokenVersion, currentVersion) {
  return (tokenVersion ?? 0) === (currentVersion ?? 0);
}

export async function completePasswordReset({
  tokenHash,
  passwordHash,
  now,
  repository,
}) {
  return repository.withTransaction(async () => {
    const tokenRecord = await repository.findToken(tokenHash);
    const tokenStatus = getPasswordResetTokenStatus(tokenRecord, now);
    if (tokenStatus !== "valid") return { status: tokenStatus };

    const consumed = await repository.consumeToken(tokenHash, now);
    if (!consumed) return { status: "invalid" };

    const updatedUser = await repository.updatePassword(
      consumed.userId,
      passwordHash,
      now,
    );
    if (!updatedUser) throw new Error("Password reset user no longer exists.");

    await repository.invalidateOutstandingTokens(consumed.userId, now);
    return { status: "success", user: updatedUser };
  });
}
