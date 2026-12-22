import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { verifyPassword } from "@/utils/auth";
import { isValidEmail } from "@/utils/validation";
import { isSessionVersionValid } from "@/utils/passwordRecovery.mjs";
import PasswordResetRateLimit from "@/models/PasswordResetRateLimit";
import {
  AUTH_LOGIN_LIMIT,
  consumeFixedWindow,
  getAuthRateLimitKey,
  getClientAddress,
} from "@/utils/passwordResetRateLimit.mjs";
import mongoose from "mongoose";

export const authOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      async authorize(credentials, req) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password = credentials?.password;

        if (
          !isValidEmail(email) ||
          typeof password !== "string" ||
          password.length > 128 ||
          Buffer.byteLength(password, "utf8") > 72
        ) {
          throw new Error("auth.invalidCredentials");
        }

        try {
          await connectDB();
        } catch {
          throw new Error("common.serverError");
        }

        const allowed = await consumeFixedWindow({
          keyHash: getAuthRateLimitKey(
            "login",
            getClientAddress(req?.headers),
            process.env.NEXTAUTH_SECRET,
            email,
          ),
          limit: AUTH_LOGIN_LIMIT,
          RateLimitModel: PasswordResetRateLimit,
        });
        if (!allowed) throw new Error("auth.signinError");

        const user = await User.findOne({ email }).lean();

        if (!user) throw new Error("auth.signinError");

        const isValid = await verifyPassword(password, user.password);

        if (!isValid) throw new Error("auth.signinError");

        return {
          id: String(user._id),
          email: user.email,
          sessionVersion: user.sessionVersion || 0,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (token.invalidated) return token;
      if (user?.id) {
        token.sub = String(user.id);
        token.sessionVersion = user.sessionVersion || 0;
      }

      await connectDB();
      const currentUser =
        token.sub && mongoose.Types.ObjectId.isValid(token.sub)
          ? await User.findById(token.sub).select(
              "email sessionVersion passwordChangedAt",
            ).lean()
          : typeof token.email === "string"
            ? await User.findOne({ email: token.email }).select(
                "email sessionVersion passwordChangedAt",
              ).lean()
            : null;

      if (!currentUser) {
        token.invalidated = true;
        return token;
      }

      const currentVersion = currentUser.sessionVersion || 0;
      if (
        !isSessionVersionValid(token.sessionVersion, currentVersion) ||
        (currentUser.passwordChangedAt &&
          Number.isFinite(token.iat) &&
          token.iat * 1000 < currentUser.passwordChangedAt.getTime())
      ) {
        token.invalidated = true;
        return token;
      }

      token.sub = String(currentUser._id);
      token.email = currentUser.email;
      token.sessionVersion = currentVersion;
      return token;
    },
    async session({ session, token }) {
      if (token.invalidated) return null;
      if (session.user) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
