import DashboardSidebar from "@/components/layout/DashboardSidebar";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import connectDB from "@/utils/connectDB";
import User from "@/models/User";
import StatusMessage from "@/components/module/StatusMessage";

export const metadata = {
  title: "Dashboard | پنل کاربری خانه‌یار",
  robots: { index: false, follow: false },
};

async function DashboardLayout({ children }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");

  await connectDB();

  const user = await User.findOne({ email: session.user.email }).lean();
  if (!user) return <StatusMessage messageKey="dashboard.userError" />;

  return (
    <DashboardSidebar role={user.role} email={user.email}>
      {children}
    </DashboardSidebar>
  );
}

export default DashboardLayout;
