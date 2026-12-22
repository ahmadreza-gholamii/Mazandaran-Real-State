import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import MyProfilePage from "@/components/template/MyProfilePage";
import User from "@/models/User";
import Profile from "@/models/Profile";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import StatusMessage from "@/components/module/StatusMessage";
import { LISTING_STATUSES } from "@/utils/listingStatus.mjs";

const transactionTypes = ["sale", "rent"];

function getStatusFilter(status) {
  if (status === "pending_review") {
    return {
      $or: [
        { status: "pending_review" },
        { status: "draft" },
        { status: { $exists: false }, published: false },
      ],
    };
  }
  if (status === "published") {
    return { $or: [{ published: true }, { status: "published" }] };
  }
  return { status };
}

async function MyProfile({ searchParams }) {
  await connectDB();

  const session = await getServerSession(authOptions);
  if (!session) return <StatusMessage messageKey="dashboard.loginRequired" />;
  const params = await searchParams;
  const requestedStatus = params?.status;
  const filterStatus =
    typeof requestedStatus === "string" &&
    LISTING_STATUSES.includes(requestedStatus)
      ? requestedStatus
      : "";
  const requestedTransactionType = params?.transactionType;
  const filterTransactionType =
    typeof requestedTransactionType === "string" &&
    transactionTypes.includes(requestedTransactionType)
      ? requestedTransactionType
      : "";

  const user = await User.findOne({ email: session.user.email })
    .select("_id")
    .lean();
  if (!user) return <StatusMessage messageKey="dashboard.userNotFound" />;

  const filter = { userId: user._id };
  const clauses = [];
  if (filterStatus) clauses.push(getStatusFilter(filterStatus));
  if (filterTransactionType === "sale") {
    clauses.push({
      $or: [
        { transactionType: "sale" },
        { transactionType: { $exists: false } },
      ],
    });
  } else if (filterTransactionType) {
    filter.transactionType = filterTransactionType;
  }
  if (clauses.length > 0) filter.$and = clauses;

  const profiles = await Profile.find(filter).sort({ createdAt: -1 }).lean();
  return (
    <MyProfilePage
      profiles={JSON.parse(JSON.stringify(profiles))}
      filterStatus={filterStatus}
      filterTransactionType={filterTransactionType}
    />
  );
}

export default MyProfile;
