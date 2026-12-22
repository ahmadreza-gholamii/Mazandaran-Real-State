import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import User from "@/models/User";
import DashboardSidebar from "@/components/layout/DashboardSidebar";
import AdminSystemOverviewPage from "@/components/template/AdminSystemOverviewPage";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Platform overview | مدیریت خانه‌یار",
  robots: { index: false, follow: false },
};

async function page() {
  await connectDB();

  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");

  const user = await User.findOne({ email: session.user.email }).lean();
  if (!user || user.role !== "ADMIN") redirect("/signin");

  return (
    <DashboardSidebar role={user.role} email={user.email}>
      <AdminSystemOverviewPage />
    </DashboardSidebar>
  );
}

export default page;
