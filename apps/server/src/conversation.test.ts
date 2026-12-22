import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { openDb, type Db } from "./db.js";
import { FIXTURE_ACCOUNTS, seedFixtures } from "./fixtures.js";
import { MemoryMailer } from "./mailer.js";
import { FixtureReflectionAdapter, type ReflectionAdapter, type ReflectionInput } from "./reflection.js";

class SpyAdapter extends FixtureReflectionAdapter {
  inputs: ReflectionInput[] = [];
  override async reflect(input: ReflectionInput) {
    this.inputs.push(input);
    return super.reflect(input);
  }
}

let app: FastifyInstance;
let db: Db;
let mailer: MemoryMailer;
let spy: SpyAdapter;

async function start(adapter?: ReflectionAdapter) {
  db = await openDb();
  await seedFixtures(db);
  mailer = new MemoryMailer();
  spy = new SpyAdapter();
  app = buildApp({ db, mailer, appUrl: "http://app.test/signin", reflection: adapter ?? spy });
}
beforeEach(() => start());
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
const send = (t: string, text: string, requestId: string, expectedVersion = 0) =>
  app.inject({ method: "POST", url: "/messages", headers: as(t), payload: { chapter: "reality-map", expectedVersion, text, requestId } });
const review = (t: string, id: string, body: object) => app.inject({ method: "POST", url: `/discoveries/${id}/review`, headers: as(t), payload: body });

describe("one Send, one turn", () => {
  it("does not call the model while a draft is being edited", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    await app.inject({ method: "PUT", url: "/drafts/reality-map", headers: as(t), payload: { expectedVersion: 0, text: "typing" } });
    await app.inject({ method: "PUT", url: "/drafts/reality-map", headers: as(t), payload: { expectedVersion: 1, text: "typing more" } });
    expect(spy.inputs).toHaveLength(0);
  });

  it("returns one reflection with proposed discoveries, and a double tap adds nothing", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const first = await send(t, "I miss making things. Everything else is fine.", "req-000001");
    expect(first.statusCode).toBe(201);
    const { reflection } = first.json();
    expect(reflection.reply).toContain("I miss making things.");
    expect(reflection.discoveries).toHaveLength(1);
    expect(reflection.discoveries[0]).toMatchObject({ status: "proposed", revision: 1 });

    const again = await send(t, "I miss making things. Everything else is fine.", "req-000001");
    expect(again.json().reflection.id).toBe(reflection.id);
    expect(spy.inputs).toHaveLength(1);
    expect((await db.query(`SELECT 1 FROM discoveries WHERE source_message_id = $1`, [first.json().messageId])).rows).toHaveLength(1);
  });

  it("keeps the answer and leaves the reflection pending when the model fails", async () => {
    await app.close();
    await db.close();
    await start({ reflect: async () => { throw new Error("model down"); } });
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const res = await send(t, "My answer", "req-000002");
    expect(res.statusCode).toBe(201);
    expect(res.json().reflection).toBeNull();
    const ws = (await app.inject({ method: "GET", url: "/workspace", headers: as(t) })).json();
    expect(ws.messages.map((m: { body: string }) => m.body)).toEqual(["My answer"]);
  });

  it("lets the model propose but never decide: a model that claims 'confirmed' is ignored", async () => {
    await app.close();
    await db.close();
    await start({ reflect: async () => ({ reply: "Hm?", candidates: [{ wording: "x", type: "value", status: "confirmed" } as never] }) });
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const { reflection } = (await send(t, "Anything", "req-000003")).json();
    expect(reflection.discoveries[0].status).toBe("proposed");
  });

  it("passes earlier corrections to the model so it does not repeat them", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const { reflection } = (await send(t, "I stopped the class.", "req-000004")).json();
    await review(t, reflection.discoveries[0].id, { expectedRevision: 1, action: "reject" });
    await send(t, "Something else.", "req-000005");
    expect(spy.inputs.at(-1)!.corrections).toMatchObject([{ status: "rejected" }]);
  });
});

describe("keep, correct, reject", () => {
  it("confirms, edits and rejects with revisions, and only kept wording reaches summaries", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const a = (await send(t, "First answer here.", "req-000010")).json().reflection.discoveries[0];
    const b = (await send(t, "Second answer here.", "req-000011")).json().reflection.discoveries[0];
    const c = (await send(t, "Third answer here.", "req-000012")).json().reflection.discoveries[0];

    expect((await review(t, a.id, { expectedRevision: 1, action: "confirm" })).json()).toMatchObject({ status: "confirmed", revision: 2 });
    expect((await review(t, b.id, { expectedRevision: 1, action: "edit", wording: "The difference for me is the printing." })).json()).toMatchObject({ status: "revised", revision: 2, wording: "The difference for me is the printing." });
    expect((await review(t, c.id, { expectedRevision: 1, action: "reject" })).json().status).toBe("rejected");

    const summary = (await app.inject({ method: "GET", url: "/summary-inputs", headers: as(t) })).json().discoveries;
    expect(summary.map((d: { status: string }) => d.status).sort()).toEqual(["confirmed", "revised"]);
    expect(JSON.stringify(summary)).not.toContain("Third answer");
    expect(JSON.stringify(summary)).toContain("The difference for me is the printing.");
  });

  it("rejects a stale revision and an edit without wording", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    const d = (await send(t, "An answer.", "req-000020")).json().reflection.discoveries[0];
    await review(t, d.id, { expectedRevision: 1, action: "confirm" });
    const stale = await review(t, d.id, { expectedRevision: 1, action: "reject" });
    expect(stale.statusCode).toBe(409);
    expect(stale.json().current).toMatchObject({ status: "confirmed", revision: 2 });
    expect((await review(t, d.id, { expectedRevision: 2, action: "edit" })).statusCode).toBe(400);
  });

  it("does not let another account see or change a discovery", async () => {
    const ruth = await signIn(FIXTURE_ACCOUNTS.ruth);
    const sam = await signIn(FIXTURE_ACCOUNTS.sam);
    const d = (await send(ruth, "Ruth's private answer.", "req-000030")).json().reflection.discoveries[0];
    const res = await review(sam, d.id, { expectedRevision: 1, action: "confirm" });
    expect(res.statusCode).toBe(404);
    expect((await review(ruth, d.id, { expectedRevision: 1, action: "confirm" })).statusCode).toBe(200);
    const samSummary = (await app.inject({ method: "GET", url: "/summary-inputs", headers: as(sam) })).json();
    expect(samSummary.discoveries).toEqual([]);
  });
});

describe("reopening on another device", () => {
  it("returns each message with its reflection and discoveries", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.sam);
    await send(t, "I miss making things.", "req-000040");
    const ws = (await app.inject({ method: "GET", url: "/workspace", headers: as(t) })).json();
    expect(ws.messages[0].reflection.reply).toContain("I miss making things.");
    expect(ws.messages[0].reflection.discoveries[0]).toMatchObject({ status: "proposed", revision: 1 });
    expect(ws.messages[0].reflection.discoveries[0].source_message_id).toBeUndefined();
  });
});

describe("CORS for the native apps", () => {
  it("answers the iOS app origin and its preflight, and ignores unknown origins", async () => {
    const pre = await app.inject({ method: "OPTIONS", url: "/workspace", headers: { origin: "capacitor://localhost", "access-control-request-method": "GET" } });
    expect(pre.statusCode).toBe(204);
    expect(pre.headers["access-control-allow-origin"]).toBe("capacitor://localhost");
    expect(pre.headers["access-control-allow-headers"]).toContain("authorization");
    const evil = await app.inject({ method: "GET", url: "/health", headers: { origin: "https://evil.example" } });
    expect(evil.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
