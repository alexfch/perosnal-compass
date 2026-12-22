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
  app = buildApp({ db, mailer, appUrl: "http://app.test/signin", reviewer: { email: FIXTURE_ACCOUNTS.reviewer, code: "review-code-123" } });
});
afterEach(async () => {
  await app.close();
  await db.close();
});

/** Full email-link sign-in, as a client does it. */
async function signIn(email: string): Promise<string> {
  mailer.sent.length = 0;
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const link = mailer.sent.at(-1)!.link;
  const token = new URL(link).searchParams.get("token")!;
  const res = await app.inject({ method: "POST", url: "/auth/verify", payload: { token } });
  expect(res.statusCode).toBe(200);
  return res.json().sessionToken as string;
}

const as = (token: string) => ({ authorization: `Bearer ${token}` });
const put = (token: string, chapter: string, expectedVersion: number, text: string) =>
  app.inject({ method: "PUT", url: `/drafts/${chapter}`, headers: as(token), payload: { expectedVersion, text } });
const send = (token: string, expectedVersion: number, text: string, requestId: string) =>
  app.inject({ method: "POST", url: "/messages", headers: as(token), payload: { chapter: "reality-map", expectedVersion, text, requestId } });

describe("sign-in", () => {
  it("signs in twice and reopens the saved text", async () => {
    const first = await signIn(FIXTURE_ACCOUNTS.ruth);
    expect((await put(first, "reality-map", 0, "half a thought")).statusCode).toBe(200);
    const second = await signIn(FIXTURE_ACCOUNTS.ruth);
    const ws = await app.inject({ method: "GET", url: "/workspace", headers: as(second) });
    expect(ws.json().draft).toMatchObject({ text: "half a thought", version: 1 });
    expect(ws.json().messages).toHaveLength(2); // seeded fictional journey
  });

  it("answers the same for invited and unknown emails, and mails only the invited", async () => {
    const known = await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: FIXTURE_ACCOUNTS.sam } });
    const unknown = await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: "stranger@example.test" } });
    expect(known.statusCode).toBe(202);
    expect(unknown.statusCode).toBe(202);
    expect(unknown.body).toBe(known.body);
    expect(mailer.sent.map((m) => m.to)).toEqual([FIXTURE_ACCOUNTS.sam]);
  });

  it("lets a link work once and not after it expires", async () => {
    await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: FIXTURE_ACCOUNTS.sam } });
    const token = new URL(mailer.sent[0]!.link).searchParams.get("token")!;
    expect((await app.inject({ method: "POST", url: "/auth/verify", payload: { token } })).statusCode).toBe(200);
    expect((await app.inject({ method: "POST", url: "/auth/verify", payload: { token } })).statusCode).toBe(401);

    await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: FIXTURE_ACCOUNTS.sam } });
    const late = new URL(mailer.sent[1]!.link).searchParams.get("token")!;
    await db.query(`UPDATE login_tokens SET expires_at = now() - interval '1 minute' WHERE used_at IS NULL`);
    expect((await app.inject({ method: "POST", url: "/auth/verify", payload: { token: late } })).statusCode).toBe(401);
  });

  it("rejects requests without a session, and after sign-out", async () => {
    expect((await app.inject({ method: "GET", url: "/workspace" })).statusCode).toBe(401);
    const token = await signIn(FIXTURE_ACCOUNTS.ruth);
    expect((await app.inject({ method: "POST", url: "/auth/sign-out", headers: as(token) })).statusCode).toBe(204);
    expect((await app.inject({ method: "GET", url: "/workspace", headers: as(token) })).statusCode).toBe(401);
  });

  it("offers a fixed reviewer account that needs no email", async () => {
    const bad = await app.inject({ method: "POST", url: "/auth/reviewer", payload: { email: FIXTURE_ACCOUNTS.reviewer, code: "wrong" } });
    expect(bad.statusCode).toBe(401);
    const ok = await app.inject({ method: "POST", url: "/auth/reviewer", payload: { email: FIXTURE_ACCOUNTS.reviewer, code: "review-code-123" } });
    expect(ok.statusCode).toBe(200);
    const ws = await app.inject({ method: "GET", url: "/workspace", headers: as(ok.json().sessionToken) });
    expect(ws.statusCode).toBe(200);
  });

  it("keeps the reviewer route off when it is not configured", async () => {
    const bare = buildApp({ db, mailer, appUrl: "http://app.test/signin" });
    const res = await bare.inject({ method: "POST", url: "/auth/reviewer", payload: { email: FIXTURE_ACCOUNTS.reviewer, code: "review-code-123" } });
    expect(res.statusCode).toBe(404);
    await bare.close();
  });

  it("does not let a participant account use the reviewer route", async () => {
    const wide = buildApp({ db, mailer, appUrl: "http://app.test/signin", reviewer: { email: FIXTURE_ACCOUNTS.ruth, code: "x-code-123456" } });
    const res = await wide.inject({ method: "POST", url: "/auth/reviewer", payload: { email: FIXTURE_ACCOUNTS.ruth, code: "x-code-123456" } });
    expect(res.statusCode).toBe(401);
    await wide.close();
  });
});

describe("two accounts cannot see each other", () => {
  it("keeps workspaces, drafts and messages separate", async () => {
    const ruth = await signIn(FIXTURE_ACCOUNTS.ruth);
    const sam = await signIn(FIXTURE_ACCOUNTS.sam);

    await put(ruth, "reality-map", 0, "Ruth's private draft");
    await put(sam, "reality-map", 0, "Sam's private draft");
    const sent = await send(ruth, 1, "Ruth's submitted answer", "ruth-request-1");
    const ruthMessageId = sent.json().messageId as string;

    const samWs = (await app.inject({ method: "GET", url: "/workspace", headers: as(sam) })).json();
    expect(samWs.draft.text).toBe("Sam's private draft");
    expect(samWs.messages).toHaveLength(0);
    expect(JSON.stringify(samWs)).not.toContain("Ruth");

    // Sam asking for Ruth's message looks the same as asking for one that does not exist.
    const stolen = await app.inject({ method: "GET", url: `/messages/${ruthMessageId}`, headers: as(sam) });
    const missing = await app.inject({ method: "GET", url: "/messages/00000000-0000-4000-8000-000000000000", headers: as(sam) });
    expect(stolen.statusCode).toBe(404);
    expect(stolen.body).toBe(missing.body);
    expect((await app.inject({ method: "GET", url: `/messages/${ruthMessageId}`, headers: as(ruth) })).statusCode).toBe(200);
  });

  it("does not treat the same requestId from two accounts as one message", async () => {
    const ruth = await signIn(FIXTURE_ACCOUNTS.ruth);
    const sam = await signIn(FIXTURE_ACCOUNTS.sam);
    const a = await send(ruth, 0, "from Ruth", "shared-request-id");
    const b = await send(sam, 0, "from Sam", "shared-request-id");
    expect(b.statusCode).toBe(201);
    expect(a.json().messageId).not.toBe(b.json().messageId);
  });
});

describe("versioned saves", () => {
  it("rejects a stale save, keeps both texts and never overwrites", async () => {
    const token = await signIn(FIXTURE_ACCOUNTS.ruth);
    expect((await put(token, "reality-map", 0, "v1 from phone")).json().version).toBe(1);
    expect((await put(token, "reality-map", 1, "v2 from phone")).json().version).toBe(2);

    const stale = await put(token, "reality-map", 1, "edit made on the laptop");
    expect(stale.statusCode).toBe(409);
    expect(stale.json()).toMatchObject({ error: "version_conflict", current: { text: "v2 from phone", version: 2 }, yourText: "edit made on the laptop" });

    const ws = (await app.inject({ method: "GET", url: "/workspace", headers: as(token) })).json();
    expect(ws.draft.text).toBe("v2 from phone");
    const kept = await db.query<{ rejected_text: string }>(`SELECT rejected_text FROM draft_conflicts`);
    expect(kept.rows.map((r) => r.rejected_text)).toEqual(["edit made on the laptop"]);
  });

  it("rejects a second first-save for a draft that already exists", async () => {
    const token = await signIn(FIXTURE_ACCOUNTS.ruth);
    await put(token, "reality-map", 0, "first");
    expect((await put(token, "reality-map", 0, "also first")).statusCode).toBe(409);
  });

  it("rejects an unknown chapter and oversized text", async () => {
    const token = await signIn(FIXTURE_ACCOUNTS.ruth);
    expect((await put(token, "not-a-chapter", 0, "x")).statusCode).toBe(400);
    expect((await put(token, "reality-map", 0, "x".repeat(20_001))).statusCode).toBe(400);
  });
});

describe("submitting an answer", () => {
  it("makes one message per request id, however many times it is sent", async () => {
    const token = await signIn(FIXTURE_ACCOUNTS.ruth);
    await put(token, "reality-map", 0, "my answer");
    const first = await send(token, 1, "my answer", "request-0001");
    const again = await send(token, 1, "my answer", "request-0001"); // double tap
    expect(first.statusCode).toBe(201);
    expect(again.json()).toMatchObject({ replayed: true, messageId: first.json().messageId });
    const ws = (await app.inject({ method: "GET", url: "/workspace", headers: as(token) })).json();
    expect(ws.messages.filter((m: { body: string }) => m.body === "my answer")).toHaveLength(1);
    expect(ws.draft).toMatchObject({ text: "", version: 2 });
  });

  it("refuses to submit over a newer draft and creates no message", async () => {
    const token = await signIn(FIXTURE_ACCOUNTS.ruth);
    await put(token, "reality-map", 0, "one");
    await put(token, "reality-map", 1, "two"); // version is now 2
    const res = await send(token, 1, "one", "request-0002");
    expect(res.statusCode).toBe(409);
    const ws = (await app.inject({ method: "GET", url: "/workspace", headers: as(token) })).json();
    expect(ws.messages.some((m: { body: string }) => m.body === "one")).toBe(false);
    expect(ws.draft.text).toBe("two");
  });
});
