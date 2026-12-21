import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { verifyPassword } from "@/utils/auth";
import { isValidEmail } from "@/utils/validation";

export const authOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      async authorize(credentials) {
        const email = String(credentials?.email || "").trim().toLowerCase();
        const { password } = credentials || {};

        try {
          await connectDB();
        } catch {
          throw new Error("common.serverError");
        }

        if (!isValidEmail(email) || !password)
          throw new Error("auth.invalidCredentials");

        const user = await User.findOne({ email });

        if (!user) throw new Error("auth.signinError");

        const isValid = await verifyPassword(password, user.password);

        if (!isValid) throw new Error("auth.signinError");

        return {
          email: user.email,
        };
      },
    }),
  ],
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
