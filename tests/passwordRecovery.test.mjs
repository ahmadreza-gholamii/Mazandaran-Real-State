import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "../src/utils/auth.js";
import {
  completePasswordReset,
  createPasswordResetToken,
  getPasswordResetTokenStatus,
  hashPasswordResetToken,
  isSessionVersionValid,
  PASSWORD_RESET_TTL_MS,
  requestPasswordReset,
  validateNewPassword,
  validatePasswordConfirmation,
} from "../src/utils/passwordRecovery.mjs";
import {
  getAuthRateLimitKey,
  getClientAddress,
  consumeFixedWindow,
  hashRateLimitKey,
  isPasswordResetRequestAllowed,
} from "../src/utils/passwordResetRateLimit.mjs";
import {
  buildPasswordChangedEmail,
  buildPasswordResetEmail,
  buildPasswordResetUrl,
  deliverEmail,
  getPasswordResetEmailConfig,
} from "../src/utils/passwordResetEmail.mjs";
import {
  isValidEmail,
  validateAccountPasswordChange,
} from "../src/utils/validation.js";

const now = new Date("2026-12-21T12:00:00.000Z");

function createResetRepository(tokenRecord) {
  const state = {
    token: tokenRecord,
    passwordHash: "",
    sessionVersion: 0,
    invalidated: false,
  };
  return {
    state,
    withTransaction: (callback) => callback(),
    findToken: async () => state.token,
    consumeToken: async (_tokenHash, consumedAt) => {
      if (
        getPasswordResetTokenStatus(state.token, consumedAt) !== "valid"
      ) {
        return null;
      }
      state.token = { ...state.token, usedAt: consumedAt };
      return { userId: state.token.userId };
    },
    updatePassword: async (_userId, passwordHash) => {
      state.passwordHash = passwordHash;
      state.sessionVersion += 1;
      return { _id: "user-1" };
    },
    invalidateOutstandingTokens: async () => {
      state.invalidated = true;
    },
  };
}

test("validates email and enforces the existing bcrypt password policy", async () => {
  assert.equal(isValidEmail("person@example.com"), true);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.deepEqual(validateNewPassword("short"), {
    error: "auth.passwordTooShort",
  });

  assert.deepEqual(validateNewPassword("🙂".repeat(19)), {
    error: "auth.passwordTooLong",
  });
  assert.deepEqual(validatePasswordConfirmation("new-pass-123", "different"), {
    error: "auth.passwordMismatch",
  });
  assert.deepEqual(
    validatePasswordConfirmation("new-pass-123", "new-pass-123"),
    { valid: true },
  );

  const passwordHash = await hashPassword("new-pass-123");
  assert.notEqual(passwordHash, "new-pass-123");
  assert.equal(await verifyPassword("new-pass-123", passwordHash), true);
  assert.equal(await verifyPassword("wrong-password", passwordHash), false);
});

test("validates optional account password changes with the signup policy", () => {
  assert.deepEqual(validateAccountPasswordChange(), {
    valid: true,
    changeRequested: false,
  });
  assert.deepEqual(
    validateAccountPasswordChange({ newPassword: "new-pass-123" }),
    { error: "account.passwordFieldsRequired" },
  );
  assert.deepEqual(
    validateAccountPasswordChange({
      currentPassword: "old-pass-123",
      newPassword: "short",
      confirmPassword: "short",
    }),
    { error: "auth.passwordTooShort" },
  );
  assert.deepEqual(
    validateAccountPasswordChange({
      currentPassword: "old-pass-123",
      newPassword: "new-pass-123",
      confirmPassword: "different",
    }),
    { error: "auth.passwordMismatch" },
  );
  assert.deepEqual(
    validateAccountPasswordChange({
      currentPassword: "old-pass-123",
      newPassword: "new-pass-123",
      confirmPassword: "new-pass-123",
    }),
    { valid: true, changeRequested: true },
  );
});

test("generates reset tokens with only a stable SHA-256 hash for storage", () => {
  const first = createPasswordResetToken();
  const second = createPasswordResetToken();
  assert.match(first.token, /^[\w-]{43}$/);
  assert.equal(first.tokenHash.length, 64);
  assert.equal(first.tokenHash, hashPasswordResetToken(first.token));
  assert.notEqual(first.token, first.tokenHash);
  assert.notEqual(first.token, second.token);
  assert.equal(hashPasswordResetToken("invalid"), null);
});

test("distinguishes invalid, expired, used, and valid reset tokens", () => {
  assert.equal(getPasswordResetTokenStatus(null, now), "invalid");
  assert.equal(
    getPasswordResetTokenStatus(
      { usedAt: null, expiresAt: new Date(now.getTime() - 1) },
      now,
    ),
    "expired",
  );
  assert.equal(
    getPasswordResetTokenStatus(
      { usedAt: now, expiresAt: new Date(now.getTime() + 1000) },
      now,
    ),
    "invalid",
  );
  assert.equal(
    getPasswordResetTokenStatus(
      { usedAt: null, expiresAt: new Date(now.getTime() + 1000) },
      now,
    ),
    "valid",
  );
});

test("successful reset consumes once, changes password, and invalidates sessions", async () => {
  const repository = createResetRepository({
    userId: "user-1",
    usedAt: null,
    expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
  });
  const result = await completePasswordReset({
    tokenHash: "token-hash",
    passwordHash: "bcrypt-hash",
    now,
    repository,
  });

  assert.deepEqual(result, {
    status: "success",
    user: { _id: "user-1" },
  });
  assert.equal(repository.state.passwordHash, "bcrypt-hash");
  assert.equal(repository.state.invalidated, true);
  assert.equal(repository.state.sessionVersion, 1);
  assert.equal(isSessionVersionValid(0, repository.state.sessionVersion), false);
  assert.equal(isSessionVersionValid(1, repository.state.sessionVersion), true);

  const reused = await completePasswordReset({
    tokenHash: "token-hash",
    passwordHash: "another-hash",
    now,
    repository,
  });
  assert.deepEqual(reused, { status: "invalid" });
  assert.equal(repository.state.passwordHash, "bcrypt-hash");
});

test("reset completion rejects expired and invalid tokens without changing password", async () => {
  for (const [tokenRecord, expected] of [
    [null, "invalid"],
    [
      { userId: "user-1", usedAt: null, expiresAt: new Date(now.getTime() - 1) },
      "expired",
    ],
  ]) {
    const repository = createResetRepository(tokenRecord);
    const result = await completePasswordReset({
      tokenHash: "token-hash",
      passwordHash: "bcrypt-hash",
      now,
      repository,
    });
    assert.deepEqual(result, { status: expected });
    assert.equal(repository.state.passwordHash, "");
  }
});

test("forgot password gives the same result for unknown users and provider failures", async () => {
  let sendCount = 0;
  const unknown = await requestPasswordReset({
    user: null,
    now,
    repository: {},
    sendEmail: async () => {
      sendCount += 1;
    },
  });
  assert.deepEqual(unknown, { status: "accepted" });
  assert.equal(sendCount, 0);

  let storedRecord;
  let revoked = false;
  const failures = [];
  const existing = await requestPasswordReset({
    user: { _id: "user-1", email: "person@example.com" },
    now,
    repository: {
      invalidateOutstandingTokens: async () => {},
      createToken: async (record) => {
        storedRecord = record;
        return { _id: "reset-1" };
      },
      revokeToken: async () => {
        revoked = true;
      },
    },
    sendEmail: async ({ token }) => {
      sendCount += 1;
      assert.equal(storedRecord.tokenHash, hashPasswordResetToken(token));
      throw new Error("provider unavailable");
    },
    onDeliveryFailure: (_error, operation) => failures.push(operation),
  });

  assert.deepEqual(existing, unknown);
  assert.equal(sendCount, 1);
  assert.equal(revoked, true);
  assert.deepEqual(failures, ["send"]);
  assert.equal(storedRecord.expiresAt.getTime(), now.getTime() + PASSWORD_RESET_TTL_MS);
  assert.equal("token" in storedRecord, false);
});

test("hashes rate-limit identifiers and applies persistent counters to email and IP", async () => {
  assert.notEqual(
    hashRateLimitKey("person@example.com", "secret"),
    "person@example.com",
  );
  assert.notEqual(
    getAuthRateLimitKey("login", "203.0.113.8", "secret", "person@example.com"),
    getAuthRateLimitKey("login", "203.0.113.8", "secret", "other@example.com"),
  );
  assert.notEqual(
    getAuthRateLimitKey("signup", "203.0.113.8", "secret"),
    "203.0.113.8",
  );
  assert.equal(
    getClientAddress({ "x-forwarded-for": "203.0.113.8, 10.0.0.2" }),
    "203.0.113.8",
  );
  const counts = new Map();
  const RateLimitModel = {
    async findOneAndUpdate(filter, update, options) {
      assert.equal(options.updatePipeline, true);
      const count = (counts.get(filter._id) || 0) + 1;
      counts.set(filter._id, count);
      return { count };
    },
  };

  assert.equal(
    await consumeFixedWindow({
      keyHash: "limited-key",
      limit: 2,
      now,
      RateLimitModel: {
        async findOneAndUpdate() {
          return { count: 2 };
        },
      },
    }),
    true,
  );
  assert.equal(
    await consumeFixedWindow({
      keyHash: "limited-key",
      limit: 2,
      now,
      RateLimitModel: {
        async findOneAndUpdate() {
          return { count: 3 };
        },
      },
    }),
    false,
  );

  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(
      await isPasswordResetRequestAllowed({
        email: "person@example.com",
        address: "203.0.113.8",
        now,
        secret: "secret",
        RateLimitModel,
      }),
      true,
    );
  }
  assert.equal(
    await isPasswordResetRequestAllowed({
      email: "person@example.com",
      address: "203.0.113.8",
      now,
      secret: "secret",
      RateLimitModel,
    }),
    false,
  );
});

test("validates email configuration and builds a trusted reset URL", () => {
  const config = getPasswordResetEmailConfig({
    RESEND_API_KEY: "test-key",
    EMAIL_FROM: "KhanehYar <noreply@example.com>",
    NEXT_PUBLIC_SITE_URL: "https://homes.example",
  });
  assert.equal(config.siteUrl, "https://homes.example");
  assert.equal(
    buildPasswordResetUrl(config.siteUrl, "token-value"),
    "https://homes.example/reset-password?token=token-value",
  );
  assert.throws(
    () =>
      getPasswordResetEmailConfig({
        RESEND_API_KEY: "test-key",
        EMAIL_FROM: "noreply@example.com",
        NEXT_PUBLIC_SITE_URL: "http://homes.example",
      }),
    /HTTPS/,
  );
});

test("renders escaped bilingual email content and surfaces provider failures", async () => {
  const resetEmail = buildPasswordResetEmail({
    name: "<img src=x>",
    resetUrl: "https://homes.example/reset-password?token=abc",
    language: "en",
  });
  assert.match(resetEmail.html, /&lt;img src=x&gt;/);
  assert.match(resetEmail.html, /expires in 15 minutes/);
  assert.match(resetEmail.text, /ignore this email/);
  assert.match(
    buildPasswordChangedEmail({ name: "کاربر", language: "fa" }).html,
    /گذرواژه حساب خانه‌یار/,
  );
  await assert.rejects(
    () => deliverEmail(async () => ({ error: { statusCode: 500 } }), {}),
    /provider rejected/,
  );
});
