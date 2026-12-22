import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessLead,
  canTransitionLeadStatus,
  createLeadFromContact,
  createLeadUpsertFilter,
  getLeadInsightsMatch,
  getLeadStatusOptions,
  validateLeadContactSource,
  validateLeadUpdate,
} from "../src/utils/leadManagement.mjs";

const now = new Date("2026-12-22T12:00:00.000Z");
const baseLead = {
  _id: "lead-1",
  listingId: "listing-1",
  ownerId: "owner-1",
  interestedUserId: "buyer-1",
  status: "new",
  priority: "normal",
  notes: [],
  activities: [],
  nextFollowUpAt: null,
  followUpCompletedAt: null,
};

test("creates one lead per interested account and listing", async () => {
  const saved = new Map();
  const repository = {
    async upsert(filter, fields) {
      const key = `${filter.listingId}:${filter.interestedUserId}`;
      if (saved.has(key)) return false;
      saved.set(key, fields);
      return true;
    },
  };
  const input = {
    listing: { _id: "listing-1", userId: "owner-1" },
    user: {
      _id: "buyer-1",
      role: "USER",
      fullName: "Buyer",
      phone: "09120000000",
      email: "buyer@example.com",
    },
    source: "phone_revealed",
    now,
    repository,
  };

  assert.deepEqual(await createLeadFromContact(input), { status: "created" });
  assert.deepEqual(
    await createLeadFromContact({ ...input, source: "phone_call_clicked" }),
    { status: "duplicate" },
  );
  assert.equal(saved.size, 1);
  assert.equal(saved.get("listing-1:buyer-1").ownerId, "owner-1");
  assert.equal(saved.get("listing-1:buyer-1").phone, "09120000000");
  assert.equal(
    (await createLeadFromContact({
      ...input,
      listing: { _id: "listing-2", userId: "owner-1" },
    })).status,
    "created",
  );
});

test("rejects unsupported lead sources and avoids self, admin, or anonymous leads", async () => {
  assert.deepEqual(validateLeadContactSource("message"), {
    error: "leads.invalidSource",
  });
  let upsertCount = 0;
  const repository = { upsert: async () => (upsertCount++, true) };
  const input = {
    listing: { _id: "listing-1", userId: "owner-1" },
    user: { _id: "buyer-1", role: "USER" },
    source: "phone_revealed",
    now,
    repository,
  };

  assert.deepEqual(
    await createLeadFromContact({ ...input, user: null }),
    { status: "ineligible" },
  );
  assert.deepEqual(
    await createLeadFromContact({
      ...input,
      user: { _id: "owner-1", role: "USER" },
    }),
    { status: "ineligible" },
  );
  assert.deepEqual(
    await createLeadFromContact({
      ...input,
      user: { _id: "admin-1", role: "ADMIN" },
    }),
    { status: "ineligible" },
  );
  assert.equal(upsertCount, 0);
});

test("limits lead access to owners and read-only admin oversight", () => {
  assert.equal(canAccessLead(null, baseLead), false);
  assert.equal(
    canAccessLead({ _id: "owner-1", role: "USER" }, baseLead),
    true,
  );
  assert.equal(
    canAccessLead({ _id: "other-owner", role: "USER" }, baseLead),
    false,
  );
  assert.equal(
    canAccessLead({ _id: "admin-1", role: "ADMIN" }, baseLead),
    true,
  );
  assert.equal(
    canAccessLead({ _id: "admin-1", role: "ADMIN" }, baseLead, { edit: true }),
    false,
  );
  assert.deepEqual(getLeadInsightsMatch("owner-1", false), {
    ownerId: "owner-1",
  });
  assert.deepEqual(getLeadInsightsMatch(null, true), {});
  assert.throws(() => getLeadInsightsMatch(null, false));
});

test("allows only valid lead workflow transitions", () => {
  assert.equal(canTransitionLeadStatus("new", "contacted"), true);
  assert.equal(canTransitionLeadStatus("new", "converted"), false);
  assert.equal(canTransitionLeadStatus("converted", "contacted"), false);
  assert.equal(canTransitionLeadStatus("lost", "contacted"), true);
  assert.deepEqual(getLeadStatusOptions("new"), ["new", "contacted", "lost"]);
});

test("validates status changes, priorities, and internal notes", () => {
  assert.equal(
    validateLeadUpdate({ status: "contacted" }, baseLead, now).activities[0]
      .type,
    "status_changed",
  );
  assert.deepEqual(
    validateLeadUpdate({ status: "converted" }, baseLead, now),
    { error: "leads.invalidStatusTransition" },
  );
  assert.deepEqual(
    validateLeadUpdate({ priority: "urgent" }, baseLead, now),
    { error: "leads.invalidPriority" },
  );
  assert.deepEqual(
    validateLeadUpdate({ note: "  " }, baseLead, now),
    { error: "leads.invalidNote" },
  );
  assert.deepEqual(
    validateLeadUpdate({ note: "x".repeat(2001) }, baseLead, now),
    { error: "leads.invalidNote" },
  );
  const note = validateLeadUpdate({ note: "  Called buyer  " }, baseLead, now);
  assert.equal(note.updates.note, "Called buyer");
  assert.equal(note.activities[0].type, "note_added");
});

test("schedules and completes follow-ups and rejects invalid completion", () => {
  const scheduledAt = "2026-12-23T12:00:00.000Z";
  const scheduled = validateLeadUpdate(
    { nextFollowUpAt: scheduledAt },
    baseLead,
    now,
  );
  assert.equal(scheduled.updates.nextFollowUpAt.toISOString(), scheduledAt);
  assert.equal(scheduled.activities[0].type, "follow_up_scheduled");
  assert.deepEqual(
    validateLeadUpdate({ completeFollowUp: true }, baseLead, now),
    { error: "leads.noPendingFollowUp" },
  );
  assert.deepEqual(
    validateLeadUpdate(
      { nextFollowUpAt: scheduledAt, completeFollowUp: true },
      baseLead,
      now,
    ),
    { error: "leads.invalidUpdate" },
  );

  const completed = validateLeadUpdate(
    { completeFollowUp: true },
    { ...baseLead, nextFollowUpAt: new Date(scheduledAt) },
    now,
  );
  assert.equal(completed.updates.nextFollowUpAt, null);
  assert.equal(completed.updates.followUpCompletedAt, now);
  assert.equal(completed.activities[0].type, "follow_up_completed");
});

test("rejects arbitrary updates and malformed deduplication identities", () => {
  assert.deepEqual(
    validateLeadUpdate({ ownerId: "attacker" }, baseLead, now),
    { error: "leads.invalidUpdate" },
  );
  assert.throws(() => createLeadUpsertFilter(null, "user-1"));
});
