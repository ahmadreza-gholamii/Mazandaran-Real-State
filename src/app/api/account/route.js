import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { isValidIranianMobile, normalizeIranianPhone } from "@/utils/validation";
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
      return NextResponse.json({ error: "api.requiredFields" }, { status: 400 });
    }

    const fullName = typeof input?.fullName === "string" ? input.fullName.trim() : "";
    if (!fullName || fullName.length > 80) {
      return NextResponse.json(
        { error: "account.invalidName" },
        { status: 400 },
      );
    }
    if (typeof input?.phone !== "string" || !isValidIranianMobile(input.phone)) {
      return NextResponse.json(
        { error: "form.phoneInvalid" },
        { status: 400 },
      );
    }

    await connectDB();
    const user = await User.findOneAndUpdate(
      { email: session.user.email },
      { $set: { fullName, phone: normalizeIranianPhone(input.phone) } },
      { new: true, runValidators: true },
    )
      .select("_id")
      .lean();

    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }
    return NextResponse.json({ message: "account.saved" });
  } catch {
    console.error("Account update failed.");
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
