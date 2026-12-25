import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectDB from "@/utils/connectDB";
import Profile from "@/models/Profile";
import User from "@/models/User";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401 },
      );
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email })
      .select("role")
      .lean();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ count: 0 });
    }

    const count = await Profile.countDocuments({
      city: { $in: PUBLIC_CITY_VALUES },
      $or: [
        { status: "pending_review" },
        { status: "draft" },
        { status: { $exists: false }, published: false },
      ],
    });

    return NextResponse.json({ count });
  } catch (error) {
    console.error("Could not load pending listing count.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "common.serverError" }, { status: 500 });
  }
}
