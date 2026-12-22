import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import User from "@/models/User";
import DashboardSidebar from "@/components/layout/DashboardSidebar";
import AdminPage from "@/components/template/AdminPage";
import Profile from "@/models/Profile";
import { redirect } from "next/navigation";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";

export const metadata = {
  title: "Admin | مدیریت خانه‌یار",
  robots: { index: false, follow: false },
};

async function page() {
  await connectDB();

  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");

  const user = await User.findOne({ email: session.user.email }).lean();
  if (!user || user.role !== "ADMIN") redirect("/signin");

  const profiles = await Profile.find({
    city: { $in: PUBLIC_CITY_VALUES },
    $or: [
      { status: "pending_review" },
      { status: "draft" },
      { status: { $exists: false }, published: false },
    ],
  })
    .sort({ createdAt: 1 })
    .lean();

  return (
    <DashboardSidebar role={user.role} email={user.email}>
      <AdminPage profiles={JSON.parse(JSON.stringify(profiles))} />
    </DashboardSidebar>
  );
}

export default page;
