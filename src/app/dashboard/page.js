import DashboardPage from "@/components/template/DashboardPage";
import connectDB from "@/utils/connectDB";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import User from "@/models/User";
import Profile from "@/models/Profile";
import { PUBLIC_CITY_VALUES } from "@/constants/listingOptions.mjs";
import {
  getPublicListingFilter,
  LISTING_STATUSES,
} from "@/utils/listingStatus.mjs";
import { redirect } from "next/navigation";

async function Dashboard() {
  await connectDB();
  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");
  const user = await User.findOne({ email: session.user.email }).select(
    "email fullName phone role createdAt favorites",
  ).lean();
  if (!user) redirect("/signin");

  const statusExpression = {
    $switch: {
      branches: [
        { case: { $eq: ["$published", true] }, then: "published" },
        {
          case: { $in: ["$status", LISTING_STATUSES] },
          then: "$status",
        },
      ],
      default: "pending_review",
    },
  };
  const [[listingStats], favoriteCount] = await Promise.all([
    Profile.aggregate([
      { $match: { userId: user._id } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          sale: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ["$transactionType", "sale"] },
                    { $eq: [{ $type: "$transactionType" }, "missing"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          rent: {
            $sum: { $cond: [{ $eq: ["$transactionType", "rent"] }, 1, 0] },
          },
          published: {
            $sum: {
              $cond: [{ $eq: [statusExpression, "published"] }, 1, 0],
            },
          },
          pendingReview: {
            $sum: {
              $cond: [{ $eq: [statusExpression, "pending_review"] }, 1, 0],
            },
          },
          needsRevision: {
            $sum: {
              $cond: [{ $eq: [statusExpression, "needs_revision"] }, 1, 0],
            },
          },
          rejected: {
            $sum: {
              $cond: [{ $eq: [statusExpression, "rejected"] }, 1, 0],
            },
          },
          sold: {
            $sum: { $cond: [{ $eq: [statusExpression, "sold"] }, 1, 0] },
          },
          expired: {
            $sum: { $cond: [{ $eq: [statusExpression, "expired"] }, 1, 0] },
          },
        },
      },
      { $project: { _id: 0 } },
    ]),
    Profile.countDocuments(
      getPublicListingFilter({
        _id: { $in: user.favorites || [] },
        city: { $in: PUBLIC_CITY_VALUES },
      }),
    ),
  ]);

  return (
    <div>
      <DashboardPage
        account={{
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role,
          createdAt: user.createdAt,
          favoriteCount,
          listingStats: listingStats || {
            total: 0,
            sale: 0,
            rent: 0,
            published: 0,
            pendingReview: 0,
            needsRevision: 0,
            rejected: 0,
            sold: 0,
            expired: 0,
          },
        }}
      />
    </div>
  );
}

export default Dashboard;
