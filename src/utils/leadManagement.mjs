export const LEAD_STATUSES = [
  "new",
  "contacted",
  "interested",
  "visit_scheduled",
  "negotiating",
  "converted",
  "lost",
];
export const LEAD_PRIORITIES = ["low", "normal", "high"];
export const LEAD_SOURCES = ["phone_revealed", "phone_call_clicked"];
export const LEAD_NOTE_MAX_LENGTH = 2000;
export const LEAD_HISTORY_LIMIT = 50;

const STATUS_TRANSITIONS = {
  new: ["contacted", "lost"],
  contacted: [
    "interested",
    "visit_scheduled",
    "negotiating",
    "converted",
    "lost",
  ],
  interested: [
    "contacted",
    "visit_scheduled",
    "negotiating",
    "converted",
    "lost",
  ],
  visit_scheduled: [
    "contacted",
    "interested",
    "negotiating",
    "converted",
    "lost",
  ],
  negotiating: ["interested", "visit_scheduled", "converted", "lost"],
  converted: [],
  lost: ["contacted"],
};

export function canAccessLead(user, lead, { edit = false } = {}) {
  if (!user || !lead) return false;
  if (user.role === "ADMIN") return !edit;
  return String(user._id) === String(lead.ownerId);
}

export function canTransitionLeadStatus(currentStatus, nextStatus) {
  return (
    LEAD_STATUSES.includes(currentStatus) &&
    STATUS_TRANSITIONS[currentStatus].includes(nextStatus)
  );
}

export function getLeadStatusOptions(currentStatus) {
  return [currentStatus, ...(STATUS_TRANSITIONS[currentStatus] || [])];
}

export function validateLeadContactSource(source) {
  return LEAD_SOURCES.includes(source)
    ? { valid: true }
    : { error: "leads.invalidSource" };
}

export function validateLeadUpdate(input, lead, now = new Date()) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).length === 0 ||
    Object.keys(input).some(
      (key) =>
        ![
          "status",
          "priority",
          "note",
          "nextFollowUpAt",
          "completeFollowUp",
        ].includes(key),
    )
  ) {
    return { error: "leads.invalidUpdate" };
  }
  if (
    Object.hasOwn(input, "nextFollowUpAt") &&
    Object.hasOwn(input, "completeFollowUp")
  ) {
    return { error: "leads.invalidUpdate" };
  }

  const updates = {};
  const activities = [];
  if (Object.hasOwn(input, "status")) {
    if (!canTransitionLeadStatus(lead.status, input.status)) {
      return { error: "leads.invalidStatusTransition" };
    }
    updates.status = input.status;
    activities.push({
      type: "status_changed",
      from: lead.status,
      to: input.status,
      createdAt: now,
    });
  }
  if (Object.hasOwn(input, "priority")) {
    if (!LEAD_PRIORITIES.includes(input.priority)) {
      return { error: "leads.invalidPriority" };
    }
    if (input.priority !== lead.priority) {
      updates.priority = input.priority;
      activities.push({
        type: "priority_changed",
        from: lead.priority,
        to: input.priority,
        createdAt: now,
      });
    }
  }
  if (Object.hasOwn(input, "note")) {
    if (
      typeof input.note !== "string" ||
      !input.note.trim() ||
      input.note.trim().length > LEAD_NOTE_MAX_LENGTH
    ) {
      return { error: "leads.invalidNote" };
    }
    updates.note = input.note.trim();
    activities.push({ type: "note_added", createdAt: now });
  }
  if (Object.hasOwn(input, "nextFollowUpAt")) {
    if (input.nextFollowUpAt === null || input.nextFollowUpAt === "") {
      if (!lead.nextFollowUpAt || lead.followUpCompletedAt) {
        return { error: "leads.noPendingFollowUp" };
      }
      updates.nextFollowUpAt = null;
      updates.followUpCompletedAt = null;
      activities.push({
        type: "follow_up_canceled",
        from: lead.nextFollowUpAt.toISOString(),
        createdAt: now,
      });
    } else {
      const followUpAt = new Date(input.nextFollowUpAt);
      if (
        typeof input.nextFollowUpAt !== "string" ||
        !Number.isFinite(followUpAt.getTime()) ||
        followUpAt.getTime() < now.getTime() - 24 * 60 * 60 * 1000
      ) {
        return { error: "leads.invalidFollowUpDate" };
      }
      updates.nextFollowUpAt = followUpAt;
      updates.followUpCompletedAt = null;
      activities.push({
        type: "follow_up_scheduled",
        to: followUpAt.toISOString(),
        createdAt: now,
      });
    }
  }
  if (Object.hasOwn(input, "completeFollowUp")) {
    if (
      input.completeFollowUp !== true ||
      !lead.nextFollowUpAt ||
      lead.followUpCompletedAt
    ) {
      return { error: "leads.noPendingFollowUp" };
    }
    updates.nextFollowUpAt = null;
    updates.followUpCompletedAt = now;
    activities.push({
      type: "follow_up_completed",
      from: lead.nextFollowUpAt.toISOString(),
      createdAt: now,
    });
  }
  if (Object.keys(updates).length === 0) {
    return { error: "leads.noChanges" };
  }
  return { updates, activities };
}

export function createLeadUpsertFilter(listingId, interestedUserId) {
  if (!listingId || !interestedUserId) {
    throw new Error("Listing and interested user IDs are required.");
  }
  return { listingId, interestedUserId };
}

export async function createLeadFromContact({
  listing,
  user,
  source,
  now,
  repository,
}) {
  const sourceValidation = validateLeadContactSource(source);
  if (sourceValidation.error) return { status: "invalid" };
  if (!listing?._id || !listing.userId || !user?._id) {
    return { status: "ineligible" };
  }
  if (user.role === "ADMIN" || String(user._id) === String(listing.userId)) {
    return { status: "ineligible" };
  }

  const filter = createLeadUpsertFilter(listing._id, user._id);
  try {
    const created = await repository.upsert(filter, {
      listingId: listing._id,
      ownerId: listing.userId,
      interestedUserId: user._id,
      name: user.fullName || "",
      phone: user.phone || "",
      email: user.email,
      source,
      status: "new",
      priority: "normal",
      notes: [],
      activities: [{ type: "lead_created", createdAt: now }],
    });
    return { status: created ? "created" : "duplicate" };
  } catch (error) {
    if (error?.code === 11000) return { status: "duplicate" };
    throw error;
  }
}

export function getLeadInsightsMatch(ownerId, isAdmin) {
  if (isAdmin) return {};
  if (!ownerId) throw new Error("An authenticated lead owner is required.");
  return { ownerId };
}
