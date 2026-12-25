import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  isValidIranianMobile,
  normalizeIranianPhone,
  validateAccountPasswordChange,
} from "@/utils/validation";
import { hashPassword, verifyPassword } from "@/utils/auth";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401 },
      );
    }

    let input;
    try {
      input = await req.json();
    } catch {
      return NextResponse.json(
        { error: "api.requiredFields" },
        { status: 400 },
      );
    }

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json(
        { error: "api.requiredFields" },
        { status: 400 },
      );
    }
    const allowedFields = new Set([
      "fullName",
      "phone",
      "currentPassword",
      "newPassword",
      "confirmPassword",
    ]);
    if (Object.keys(input).some((key) => !allowedFields.has(key))) {
      return NextResponse.json(
        { error: "api.requiredFields" },
        { status: 400 },
      );
    }

    const fullName =
      typeof input?.fullName === "string" ? input.fullName.trim() : "";
    if (!fullName || fullName.length > 80) {
      return NextResponse.json(
        { error: "account.invalidName" },
        { status: 400 },
      );
    }
    if (
      typeof input?.phone !== "string" ||
      !isValidIranianMobile(input.phone)
    ) {
      return NextResponse.json({ error: "form.phoneInvalid" }, { status: 400 });
    }
    const passwordChange = validateAccountPasswordChange({
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
      confirmPassword: input.confirmPassword,
    });
    if (passwordChange.error) {
      return NextResponse.json(
        { error: passwordChange.error },
        { status: 422 },
      );
    }

    await connectDB();
    const currentUser = await User.findOne({ email: session.user.email })
      .select("_id password")
      .lean();

    if (!currentUser) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }

    const update = {
      $set: {
        fullName,
        phone: normalizeIranianPhone(input.phone),
      },
    };
    const filter = { _id: currentUser._id };
    if (passwordChange.changeRequested) {
      if (
        !(await verifyPassword(input.currentPassword, currentUser.password))
      ) {
        return NextResponse.json(
          { error: "account.currentPasswordInvalid" },
          { status: 403 },
        );
      }

      update.$set.password = await hashPassword(input.newPassword);
      update.$set.passwordChangedAt = new Date();
      update.$inc = { sessionVersion: 1 };
      filter.password = currentUser.password;
    }

    const updatedUser = await User.findOneAndUpdate(filter, update, {
      returnDocument: "after",
      runValidators: true,
    })
      .select("_id")
      .lean();
    if (!updatedUser) {
      return NextResponse.json(
        {
          error: passwordChange.changeRequested
            ? "account.passwordChangedElsewhere"
            : "api.userMissing",
        },
        { status: passwordChange.changeRequested ? 409 : 404 },
      );
    }
    return NextResponse.json({
      message: passwordChange.changeRequested
        ? "account.passwordChanged"
        : "account.saved",
      passwordChanged: passwordChange.changeRequested,
    });
  } catch {
    console.error("Account update failed.");
    return NextResponse.json({ error: "common.serverError" }, { status: 500 });
  }
}
