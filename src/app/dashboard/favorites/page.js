import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import FavoritesListings from "@/components/template/FavoritesPage";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Favorites | علاقه‌مندی‌ها",
};

async function FavoritesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");

  await connectDB();
  const user = await User.findOne({ email: session.user.email }).populate({
    path: "favorites",
    match: { published: true },
    select:
      "title location price transactionType monthlyRent deposit city neighborhood area bedrooms category images.url",
  });
  const profiles = (user?.favorites || []).filter(Boolean);

  return <FavoritesListings profiles={JSON.parse(JSON.stringify(profiles))} />;
}

export default FavoritesPage;
