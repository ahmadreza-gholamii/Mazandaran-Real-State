import AddProfilePage from "@/components/template/AddProfilePage";
import Profile from "@/models/Profile";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import User from "@/models/User";
import { notFound, redirect } from "next/navigation";
import { isValidProfileId } from "@/utils/profileValidation";
import { canOwnerEditListing } from "@/utils/listingStatus.mjs";

async function Edit({ params }) {
  const { profileId } = await params;
  if (!isValidProfileId(profileId)) notFound();

  await connectDB();

  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");

  const user = await User.findOne({ email: session.user.email })
    .select("_id")
    .lean();
  if (!user) notFound();

  const profile = await Profile.findOne({
    _id: profileId,
    userId: user._id,
  }).lean();
  if (!profile) notFound();
  if (!canOwnerEditListing(profile)) {
    redirect(`/buy-residential/${profile._id}`);
  }

  return <AddProfilePage data={JSON.parse(JSON.stringify(profile))} />;
}

export default Edit;
