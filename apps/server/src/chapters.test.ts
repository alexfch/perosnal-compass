import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { openDb, type Db } from "./db.js";
import { FIXTURE_ACCOUNTS, seedFixtures } from "./fixtures.js";
import { MemoryMailer } from "./mailer.js";

let app: FastifyInstance;
let db: Db;
let mailer: MemoryMailer;
beforeEach(async () => {
  db = await openDb();
  await seedFixtures(db);
  mailer = new MemoryMailer();
  app = buildApp({ db, mailer, appUrl: "http://app.test/signin" });
});
afterEach(async () => {
  await app.close();
  await db.close();
});

async function signIn(email: string): Promise<string> {
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const token = new URL(mailer.sent.at(-1)!.link).searchParams.get("token")!;
  return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token } })).json().sessionToken;
}
const as = (t: string) => ({ authorization: `Bearer ${t}` });
const state = async (t: string) => (await app.inject({ method: "GET", url: "/chapters", headers: as(t) })).json();
const post = (t: string, url: string, payload: object) => app.inject({ method: "POST", url, headers: as(t), payload });
const send = (t: string, chapter: string, text: string, requestId: string) =>
  post(t, "/messages", { chapter, expectedVersion: 0, text, requestId });
const confirmChapter = async (t: string, chapter: string) => post(t, `/chapters/${chapter}/confirm`, { expectedVersion: (await state(t)).journey.version });
const review = (t: string, id: string, body: object) => post(t, `/discoveries/${id}/review`, body);

describe("chapter order", () => {
  it("starts at Reality Map and moves one chapter at a time, only on explicit confirm", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    expect((await state(t)).chapters.map((c: { status: string }) => c.status)).toEqual(["in_progress", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);

    // Confirming a discovery does not complete the chapter.
    const d = (await send(t, "reality-map", "An answer.", "req-100001")).json().reflection.discoveries[0];
    await review(t, d.id, { expectedRevision: 1, action: "confirm" });
    expect((await state(t)).journey.activeChapter).toBe("reality-map");

    const res = await confirmChapter(t, "reality-map");
    expect(res.json()).toMatchObject({ activeChapter: "personal-dna", status: "in_progress", unresolvedDiscoveries: 0 });
    expect((await state(t)).chapters.map((c: { status: string }) => c.status)).toEqual(["completed", "in_progress", "upcoming", "upcoming", "upcoming", "upcoming"]);
  });

  it("refuses a chapter that is not the active one and a stale version, and a double tap completes once", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const v = (await state(t)).journey.version;
    expect((await post(t, "/chapters/life-vision/confirm", { expectedVersion: v })).json().error).toBe("not_active_chapter");
    expect((await post(t, "/chapters/reality-map/confirm", { expectedVersion: v })).statusCode).toBe(200);
    expect((await post(t, "/chapters/reality-map/confirm", { expectedVersion: v })).statusCode).toBe(409);
    expect((await state(t)).journey.activeChapter).toBe("personal-dna");
  });

  it("reports discoveries left open instead of forcing a decision", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    await send(t, "reality-map", "Left open.", "req-100002");
    expect((await confirmChapter(t, "reality-map")).json().unresolvedDiscoveries).toBe(1);
  });

  it("accepts writes only for the active chapter", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const ahead = await send(t, "life-vision", "Too early.", "req-100003");
    expect(ahead.statusCode).toBe(409);
    expect(ahead.json()).toMatchObject({ error: "not_active_chapter", activeChapter: "reality-map" });
    const draft = await app.inject({ method: "PUT", url: "/drafts/strategic-choices", headers: as(t), payload: { expectedVersion: 0, text: "x" } });
    expect(draft.statusCode).toBe(409);
    await confirmChapter(t, "reality-map");
    expect((await send(t, "reality-map", "Back in the old chapter.", "req-100004")).statusCode).toBe(409);
  });

  it("ends in review_pending after the sixth chapter", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    for (const id of ["reality-map", "personal-dna", "life-vision", "strategic-choices", "life-experiments"]) expect((await confirmChapter(t, id)).statusCode).toBe(200);
    expect((await confirmChapter(t, "personal-compass")).json()).toMatchObject({ status: "review_pending", activeChapter: "personal-compass" });
    expect((await send(t, "personal-compass", "More.", "req-100005")).json().error).toBe("journey_not_in_progress");
  });
});

describe("pause", () => {
  it("saves the place without completing anything, and cannot jump ahead", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const v = (await state(t)).journey.version;
    const res = await post(t, "/journey/pause", { expectedVersion: v, chapter: "reality-map" });
    expect(res.json()).toMatchObject({ version: v + 1, activeChapter: "reality-map" });
    expect((await state(t)).chapters[0].status).toBe("in_progress");
    expect((await post(t, "/journey/pause", { expectedVersion: v + 1, chapter: "personal-dna" })).json().error).toBe("not_active_chapter");
    expect((await post(t, "/journey/pause", { expectedVersion: v, chapter: "reality-map" })).statusCode).toBe(409);
  });
});

describe("wrap up for now", () => {
  async function toLifeVision(t: string) {
    await confirmChapter(t, "reality-map");
    await confirmChapter(t, "personal-dna");
  }

  it("is not available before both chapters are confirmed", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    expect((await post(t, "/journey/wrap-up", { expectedVersion: (await state(t)).journey.version })).json().error).toBe("wrap_up_not_available");
    await confirmChapter(t, "reality-map");
    expect((await post(t, "/journey/wrap-up", { expectedVersion: (await state(t)).journey.version })).statusCode).toBe(409);
  });

  it("writes a portrait from kept wording only, blocks sends, keeps edits, and resume completes nothing", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const keep = (await send(t, "reality-map", "Keep this one.", "req-100010")).json().reflection.discoveries[0];
    const drop = (await send(t, "reality-map", "Drop this one.", "req-100011")).json().reflection.discoveries[0];
    await review(t, keep.id, { expectedRevision: 1, action: "confirm" });
    await review(t, drop.id, { expectedRevision: 1, action: "reject" });
    await toLifeVision(t);

    const wrap = await post(t, "/journey/wrap-up", { expectedVersion: (await state(t)).journey.version });
    expect(wrap.json().status).toBe("wrapped_for_now");
    const portrait = (await app.inject({ method: "GET", url: "/portrait", headers: as(t) })).json();
    expect(portrait.text).toContain("Keep this one.");
    expect(portrait.text).not.toContain("Drop this one.");
    expect((await send(t, "life-vision", "Typing while wrapped.", "req-100012")).json().error).toBe("journey_not_in_progress");

    const edited = await app.inject({ method: "PUT", url: "/portrait", headers: as(t), payload: { expectedVersion: portrait.version, text: "My own edit." } });
    expect(edited.json().version).toBe(portrait.version + 1);
    expect((await app.inject({ method: "PUT", url: "/portrait", headers: as(t), payload: { expectedVersion: portrait.version, text: "stale" } })).statusCode).toBe(409);

    const resumed = await post(t, "/journey/resume", { expectedVersion: (await state(t)).journey.version });
    expect(resumed.json()).toMatchObject({ status: "in_progress", activeChapter: "life-vision" });
    expect((await app.inject({ method: "GET", url: "/portrait", headers: as(t) })).json().text).toBe("My own edit.");
    const s = await state(t);
    expect(s.chapters.map((c: { status: string }) => c.status)).toEqual(["completed", "completed", "in_progress", "upcoming", "upcoming", "upcoming"]);
    expect((await send(t, "life-vision", "Back to it.", "req-100013")).statusCode).toBe(201);
  });

  it("makes an empty portrait rather than inventing one when nothing was kept", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    await toLifeVision(t);
    await post(t, "/journey/wrap-up", { expectedVersion: (await state(t)).journey.version });
    expect((await app.inject({ method: "GET", url: "/portrait", headers: as(t) })).json().text).toBe("");
  });

  it("has nothing to resume when the journey is not wrapped up, and keeps accounts apart", async () => {
    const sam = await signIn(FIXTURE_ACCOUNTS.sam);
    const ruth = await signIn(FIXTURE_ACCOUNTS.ruth);
    expect((await post(sam, "/journey/resume", { expectedVersion: 1 })).json().error).toBe("nothing_to_resume");
    await confirmChapter(sam, "reality-map");
    expect((await state(ruth)).journey.activeChapter).toBe("reality-map");
    expect((await app.inject({ method: "GET", url: "/portrait", headers: as(ruth) })).statusCode).toBe(404);
  });
});
