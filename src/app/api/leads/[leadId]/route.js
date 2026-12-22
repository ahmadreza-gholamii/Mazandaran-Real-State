import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Lead from "@/models/Lead";
import Profile from "@/models/Profile";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  canAccessLead,
  LEAD_HISTORY_LIMIT,
  validateLeadUpdate,
} from "@/utils/leadManagement.mjs";
import { isValidProfileId } from "@/utils/profileValidation";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    const { leadId } = await context.params;
    if (!isValidProfileId(leadId)) {
      return NextResponse.json(
        { error: "leads.notFound" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email }).select(
      "_id role",
    ).lean();
    const lead = await Lead.findById(leadId).lean();
    if (!user) {
      return NextResponse.json(
        { error: "api.userMissing" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!lead) {
      return NextResponse.json(
        { error: "leads.notFound" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!canAccessLead(user, lead)) {
      return NextResponse.json(
        { error: "api.forbidden" },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    const listing = await Profile.findById(lead.listingId)
      .select("title")
      .lean();

    return NextResponse.json(
      {
        lead: {
          id: String(lead._id),
          listingId: String(lead.listingId),
          listingTitle: listing?.title || "Untitled listing",
          name: lead.name,
          phone: lead.phone,
          email: lead.email || "",
          source: lead.source,
          status: lead.status,
          priority: lead.priority,
          notes: lead.notes || [],
          activities: (lead.activities || []).slice(-10).reverse(),
          nextFollowUpAt: lead.nextFollowUpAt,
          followUpCompletedAt: lead.followUpCompletedAt,
          createdAt: lead.createdAt,
          updatedAt: lead.updatedAt,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Lead details could not be loaded.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function PATCH(req, context) {
  let dbSession;
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "api.unauthenticated" }, { status: 401 });
    }
    const { leadId } = await context.params;
    if (!isValidProfileId(leadId)) {
      return NextResponse.json({ error: "leads.notFound" }, { status: 404 });
    }

    let input;
    try {
      const body = await readBoundedBody(req.body, 4096);
      input = JSON.parse(body.toString("utf8"));
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error.statusCode === 413
              ? "api.requestTooLarge"
              : "leads.invalidUpdate",
        },
        { status: error.statusCode || 400 },
      );
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email }).select(
      "_id role",
    ).lean();
    const currentLead = await Lead.findById(leadId).lean();
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }
    if (!currentLead) {
      return NextResponse.json({ error: "leads.notFound" }, { status: 404 });
    }
    if (!canAccessLead(user, currentLead, { edit: true })) {
      return NextResponse.json({ error: "api.forbidden" }, { status: 403 });
    }

    dbSession = await mongoose.startSession();
    let outcome;
    await dbSession.withTransaction(async () => {
      const lead = await Lead.findOne({
        _id: leadId,
        ownerId: user._id,
      })
        .session(dbSession)
        .lean();
      if (!lead) {
        outcome = { status: "forbidden" };
        return;
      }
      const now = new Date();
      const validation = validateLeadUpdate(input, lead, now);
      if (validation.error) {
        outcome = { status: "invalid", error: validation.error };
        return;
      }

      const { note, ...fields } = validation.updates;
      const update = {};
      if (Object.keys(fields).length) update.$set = fields;
      if (note) {
        update.$push = update.$push || {};
        update.$push.notes = {
          $each: [{ text: note, createdAt: now }],
          $slice: -LEAD_HISTORY_LIMIT,
        };
      }
      if (validation.activities.length) {
        update.$push = update.$push || {};
        update.$push.activities = {
          $each: validation.activities,
          $slice: -LEAD_HISTORY_LIMIT,
        };
      }
      const result = await Lead.updateOne(
        { _id: leadId, ownerId: user._id, status: lead.status },
        update,
        { session: dbSession },
      );
      outcome =
        result.matchedCount === 1
          ? { status: "updated" }
          : { status: "conflict" };
    });
    await dbSession.endSession();
    dbSession = null;

    if (outcome.status !== "updated") {
      const status = outcome.status === "forbidden" ? 403 : outcome.status === "conflict" ? 409 : 422;
      return NextResponse.json(
        {
          error:
            outcome.status === "forbidden"
              ? "api.forbidden"
              : outcome.status === "conflict"
                ? "leads.concurrentUpdate"
                : outcome.error,
        },
        { status },
      );
    }
    return NextResponse.json({ message: "leads.updated" });
  } catch (error) {
    console.error("Lead could not be updated.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "common.serverError" },
      { status: 500 },
    );
  } finally {
    if (dbSession) await dbSession.endSession();
  }
}
