import "server-only";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { canManageListingReports } from "@/utils/listingReports.mjs";
import { getServerSession } from "next-auth";

export async function getAuthenticatedReportAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return { error: "api.unauthenticated", status: 401 };
  }
  await connectDB();
  const user = await User.findOne({ email: session.user.email })
    .select("_id role")
    .lean();
  if (!user) return { error: "api.userMissing", status: 404 };
  if (!canManageListingReports(user.role)) {
    return { error: "api.forbidden", status: 403 };
  }
  return { user };
}
