import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import { getPublicListingFilter } from "@/utils/listingStatus.mjs";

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
      .select("favorites")
      .lean();
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }

    const profiles = await Profile.find(
      getPublicListingFilter({
        _id: { $in: user.favorites || [] },
        city: { $in: PUBLIC_CITY_VALUES },
      }),
    )
      .select("_id")
      .lean();

    return NextResponse.json({
      data: profiles.map((profile) => String(profile._id)),
    });
  } catch {
    console.error("Favorites could not be loaded.");
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  }
}
