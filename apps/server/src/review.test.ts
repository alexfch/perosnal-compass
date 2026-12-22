import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { openDb, type Db } from "./db.js";
import { FIXTURE_ACCOUNTS, seedCompletedJourney, seedFixtures } from "./fixtures.js";
import { FixtureDocumentGenerator, type DocumentGenerator } from "./generator.js";
import { MemoryMailer } from "./mailer.js";

let app: FastifyInstance;
let db: Db;
let mailer: MemoryMailer;
let gen: DocumentGenerator;
let failTimes = 0;
let calls = 0;
const flaky: DocumentGenerator = {
  async generate(s) {
    calls++;
    if (failTimes > 0) {
      failTimes--;
      throw new Error("model down");
    }
    return new FixtureDocumentGenerator().generate(s);
  },
};

beforeEach(async () => {
  db = await openDb();
  await seedFixtures(db);
  mailer = new MemoryMailer();
  failTimes = 0;
  calls = 0;
  gen = flaky;
  app = buildApp({ db, mailer, appUrl: "http://app.test/signin", documents: gen });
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
const get = (t: string, url: string) => app.inject({ method: "GET", url, headers: as(t) });
const post = (t: string, url: string, payload: object = {}) => app.inject({ method: "POST", url, headers: as(t), payload });
const put = (t: string, url: string, payload: object) => app.inject({ method: "PUT", url, headers: as(t), payload });
const RUTH = FIXTURE_ACCOUNTS.ruthDone;

async function confirmedReview(t: string) {
  const r = (await post(t, "/review/start")).json();
  await post(t, "/review/confirm", { expectedVersion: r.version });
  return (await get(t, "/review")).json();
}
const generate = (t: string, r: { id: string; revision: number }) => post(t, "/documents/generate", { reviewId: r.id, reviewRevision: r.revision });

describe("review", () => {
  it("is not available until all six chapters are done", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    expect((await post(t, "/review/start")).json().error).toBe("review_not_available");
  });

  it("builds one coherent story from kept wording, in six sections", async () => {
    const t = await signIn(RUTH);
    const res = await post(t, "/review/start");
    expect(res.statusCode).toBe(201);
    const r = res.json();
    expect(r).toMatchObject({ revision: 1, status: "draft", version: 1 });
    expect(r.sections.map((s: { chapter: string }) => s.chapter)).toEqual(["reality-map", "personal-dna", "life-vision", "strategic-choices", "life-experiments", "personal-compass"]);
    expect(r.narrative).toContain("beginner");
    expect((await post(t, "/review/start")).json().id).toBe(r.id); // second call returns the same review
  });

  it("keeps rejected and unanswered wording out of the review", async () => {
    await seedCompletedJourney(db, FIXTURE_ACCOUNTS.sam, { experiments: true });
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const ws = (await get(t, "/summary-inputs")).json();
    const victim = ws.discoveries.find((d: { chapter: string }) => d.chapter === "strategic-choices");
    await post(t, `/discoveries/${victim.id}/review`, { expectedRevision: victim.revision, action: "reject" });
    const r = (await post(t, "/review/start")).json();
    expect(r.narrative).not.toContain("Applying is conditional");
  });

  it("lets a passage be clarified without touching the underlying discovery", async () => {
    const t = await signIn(RUTH);
    const r = (await post(t, "/review/start")).json();
    const before = (await get(t, "/summary-inputs")).json();
    const saved = await put(t, "/review/passages/personal-dna", { expectedVersion: r.version, text: "I like being a beginner." });
    expect(saved.json().version).toBe(2);
    const after = (await get(t, "/review")).json();
    expect(after.sections.find((s: { chapter: string }) => s.chapter === "personal-dna")).toMatchObject({ text: "I like being a beginner.", edited: true });
    expect((await get(t, "/summary-inputs")).json()).toEqual(before);
    expect((await put(t, "/review/passages/personal-dna", { expectedVersion: 1, text: "stale" })).statusCode).toBe(409);
  });

  it("confirms only with the current version, once, and then locks editing", async () => {
    const t = await signIn(RUTH);
    const r = (await post(t, "/review/start")).json();
    expect((await post(t, "/review/confirm", { expectedVersion: 99 })).statusCode).toBe(409);
    expect((await post(t, "/review/confirm", { expectedVersion: r.version })).json().status).toBe("confirmed");
    expect((await get(t, "/chapters")).json().journey.status).toBe("review_confirmed");
    expect((await post(t, "/review/confirm", { expectedVersion: r.version + 1 })).json().error).toBe("review_not_editable");
    expect((await put(t, "/review/passages/life-vision", { expectedVersion: r.version + 1, text: "x" })).statusCode).toBe(409);
  });

  it("keeps another account's review out of reach", async () => {
    const ruth = await signIn(RUTH);
    await post(ruth, "/review/start");
    const sam = await signIn(FIXTURE_ACCOUNTS.sam);
    expect((await get(sam, "/review")).statusCode).toBe(404);
  });
});

describe("documents", () => {
  it("needs a confirmed review and the exact revision", async () => {
    const t = await signIn(RUTH);
    const draft = (await post(t, "/review/start")).json();
    expect((await generate(t, draft)).json().error).toBe("review_not_current");
    const r = await confirmedReview(t);
    expect((await generate(t, { id: r.id, revision: 7 })).statusCode).toBe(409);
  });

  it("makes one job and one set of three documents however many times it is requested", async () => {
    const t = await signIn(RUTH);
    const r = await confirmedReview(t);
    const first = await generate(t, r);
    const again = await generate(t, r);
    expect(first.statusCode).toBe(201);
    expect(first.json().status).toBe("succeeded");
    expect(again.json().id).toBe(first.json().id);
    expect(calls).toBe(1);
    const docs = (await get(t, "/documents")).json();
    expect(docs.documents.map((d: { type: string }) => d.type)).toEqual(["my-base", "my-focus", "my-strategy"]);
    expect(docs.outOfDate).toBe(false);
    expect((await db.query(`SELECT 1 FROM documents`)).rows).toHaveLength(3);
  });

  it("uses only confirmed wording and adds nothing", async () => {
    const t = await signIn(RUTH);
    const r = await confirmedReview(t);
    await generate(t, r);
    const byType = Object.fromEntries((await get(t, "/documents")).json().documents.map((d: { type: string; content: string }) => [d.type, d.content]));
    expect(byType["my-base"]).toContain("shared problem-solving");
    expect(byType["my-focus"]).toContain("print room");
    expect(byType["my-strategy"]).toContain("Applying is conditional");
  });

  it("still makes complete documents when there are zero experiments", async () => {
    await seedCompletedJourney(db, FIXTURE_ACCOUNTS.sam, { experiments: false });
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const r = await confirmedReview(t);
    expect((await generate(t, r)).json().status).toBe("succeeded");
    const focus = (await get(t, "/documents")).json().documents.find((d: { type: string }) => d.type === "my-focus");
    expect(focus.content).toContain("Nothing was recorded for this part, and nothing has been added.");
  });

  it("keeps the review on failure and retries without repeating the journey", async () => {
    const t = await signIn(RUTH);
    const r = await confirmedReview(t);
    failTimes = 1;
    const failed = await generate(t, r);
    expect(failed.json()).toMatchObject({ status: "failed", error: "Error" });
    expect((await get(t, "/documents")).json().documents).toEqual([]);
    expect((await get(t, "/review")).json().status).toBe("confirmed");

    const retried = await post(t, `/documents/jobs/${failed.json().id}/retry`);
    expect(retried.json()).toMatchObject({ status: "succeeded", attempts: 2 });
    expect((await post(t, `/documents/jobs/${failed.json().id}/retry`)).json().error).toBe("job_not_failed");
    expect((await get(t, "/documents")).json().documents).toHaveLength(3);
  });

  it("never publishes a set from an older confirmation over newer work", async () => {
    const t = await signIn(RUTH);
    const r = await confirmedReview(t);
    let release!: () => void;
    const gate = new Promise<void>((res) => (release = res));
    const slowApp = buildApp({ db, mailer, appUrl: "x", documents: { generate: async (s) => { await gate; return new FixtureDocumentGenerator().generate(s); } } });
    const pending = slowApp.inject({ method: "POST", url: "/documents/generate", headers: as(t), payload: { reviewId: r.id, reviewRevision: r.revision } });
    await new Promise((res) => setTimeout(res, 50));
    // While the job runs, the person corrects a kept discovery.
    const d = (await get(t, "/summary-inputs")).json().discoveries[0];
    await post(t, `/discoveries/${d.id}/review`, { expectedRevision: d.revision, action: "edit", wording: "A corrected meaning." });
    release();
    expect((await pending).json().status).toBe("discarded");
    expect((await get(t, "/documents")).json().documents).toEqual([]);
    await slowApp.close();
  });

  it("marks a set out of date when a kept discovery changes, and refresh keeps unaffected edits", async () => {
    const t = await signIn(RUTH);
    const r = await confirmedReview(t);
    await generate(t, r);

    const inputs = (await get(t, "/summary-inputs")).json().discoveries;
    const target = inputs.find((d: { chapter: string }) => d.chapter === "life-experiments");
    await post(t, `/discoveries/${target.id}/review`, { expectedRevision: target.revision, action: "edit", wording: "Print at home on Sunday instead of the Tuesday class." });

    const docs = (await get(t, "/documents")).json();
    expect(docs.outOfDate).toBe(true);
    expect(docs.documents).toHaveLength(3); // the old set stays readable, labelled out of date
    expect((await get(t, "/review")).json()).toMatchObject({ status: "out_of_date", sourceChanged: true });
    expect((await get(t, "/chapters")).json().journey.status).toBe("review_pending");
    expect((await generate(t, r)).json().error).toBe("review_not_current");

    const fresh = (await post(t, "/review/refresh")).json();
    expect(fresh).toMatchObject({ revision: 2, status: "draft" });
    expect(fresh.sections.find((s: { chapter: string }) => s.chapter === "life-experiments").text).toContain("Print at home on Sunday");
    expect(fresh.sections.find((s: { chapter: string }) => s.chapter === "personal-dna").text).toContain("beginner");
    expect((await post(t, "/review/refresh")).json().error).toBe("review_is_current");

    await post(t, "/review/confirm", { expectedVersion: fresh.version });
    const second = (await get(t, "/review")).json();
    await generate(t, second);
    const after = (await get(t, "/documents")).json();
    expect(after.outOfDate).toBe(false);
    expect(after.documents.find((d: { type: string }) => d.type === "my-focus").content).toContain("Print at home on Sunday");
    expect(after.documents.find((d: { type: string }) => d.type === "my-focus").content).not.toContain("print room");
  });

  it("preserves a passage edit when only another chapter's source changed", async () => {
    const t = await signIn(RUTH);
    const draft = (await post(t, "/review/start")).json();
    await put(t, "/review/passages/personal-dna", { expectedVersion: draft.version, text: "My own words about values." });
    const d = (await get(t, "/summary-inputs")).json().discoveries.find((x: { chapter: string }) => x.chapter === "life-vision");
    await post(t, `/discoveries/${d.id}/review`, { expectedRevision: d.revision, action: "edit", wording: "Updated vision." });
    expect((await post(t, "/review/confirm", { expectedVersion: draft.version + 1 })).json().error).toBe("review_out_of_date");
    const fresh = (await post(t, "/review/refresh")).json();
    expect(fresh.sections.find((s: { chapter: string }) => s.chapter === "personal-dna").text).toBe("My own words about values.");
    expect(fresh.sections.find((s: { chapter: string }) => s.chapter === "life-vision").text).toBe("Updated vision.");
  });

  it("keeps documents private to their owner", async () => {
    const t = await signIn(RUTH);
    await generate(t, await confirmedReview(t));
    const sam = await signIn(FIXTURE_ACCOUNTS.sam);
    expect((await get(sam, "/documents")).json().documents).toEqual([]);
  });
});
