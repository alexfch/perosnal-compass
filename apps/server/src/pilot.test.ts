import { existsSync } from "node:fs";
import { Duplex } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { openDb, type Db } from "./db.js";
import { FIXTURE_ACCOUNTS, seedFixtures } from "./fixtures.js";
import { MemoryMailer } from "./mailer.js";
import { FixtureReflectionAdapter, type ReflectionInput } from "./reflection.js";
import { SmtpMailer } from "./smtp.js";
import type { TranscriptionAdapter } from "./voice.js";

let app: FastifyInstance;
let db: Db;
let mailer: MemoryMailer;
let inputs: ReflectionInput[];
let modelDown = false;
let heard: string[];
let voiceFails = false;
const transcription: TranscriptionAdapter = {
  async transcribe(path) {
    heard.push(path);
    expect(existsSync(path)).toBe(true);
    if (voiceFails) throw new Error("boom");
    return "Spoken words.";
  },
};

beforeEach(async () => {
  db = await openDb();
  await seedFixtures(db);
  mailer = new MemoryMailer();
  inputs = [];
  heard = [];
  modelDown = false;
  voiceFails = false;
  app = buildApp({
    db,
    mailer,
    appUrl: "http://app.test/signin",
    transcription,
    reflection: {
      async reflect(i) {
        if (modelDown) throw new Error("down");
        inputs.push(i);
        return new FixtureReflectionAdapter().reflect(i);
      },
    },
  });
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
const send = (t: string, text: string, chapter = "reality-map") => post(t, "/messages", { chapter, expectedVersion: 0, text, requestId: `req-${Math.random()}` });
const SAM = FIXTURE_ACCOUNTS.sam;

describe("onboarding and skip", () => {
  it("is not onboarded until the introduction is accepted", async () => {
    const t = await signIn(SAM);
    expect((await get(t, "/workspace")).json().onboarded).toBe(false);
    await post(t, "/journey/onboard");
    expect((await get(t, "/workspace")).json().onboarded).toBe(true);
  });

  it("tells later turns what was said and what was skipped", async () => {
    const t = await signIn(SAM);
    const first = (await send(t, "My week is full.")).json();
    await post(t, `/messages/${first.messageId}/skip`);
    expect((await get(t, "/workspace")).json().messages[0].reflection.skipped).toBe(true);
    await send(t, "I like Sundays.");
    expect(inputs.at(-1)!.previous![0]).toMatchObject({ answer: "My week is full.", skipped: true });
  });

  it("asks again for a missing reply, once the model is back", async () => {
    const t = await signIn(SAM);
    modelDown = true;
    const sent = (await send(t, "Hello there.")).json();
    expect(sent.reflection).toBeNull();
    expect((await post(t, `/messages/${sent.messageId}/reflect`)).statusCode).toBe(503);
    modelDown = false;
    expect((await post(t, `/messages/${sent.messageId}/reflect`)).json().reflection.reply).toContain("Hello there");
    await post(t, `/messages/${sent.messageId}/reflect`);
    expect(inputs).toHaveLength(1);
  });

  it("does not let another account skip or retry", async () => {
    const sam = await signIn(SAM);
    const id = (await send(sam, "Mine.")).json().messageId;
    const ruth = await signIn(FIXTURE_ACCOUNTS.ruth);
    expect((await post(ruth, `/messages/${id}/skip`)).statusCode).toBe(404);
    expect((await post(ruth, `/messages/${id}/reflect`)).statusCode).toBe(404);
  });
});

describe("revisit and preview", () => {
  it("shows a finished chapter's conversation and previews a later one without changing progress", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.ruthDone);
    const done = (await get(t, "/chapters/personal-dna")).json();
    expect(done.status).toBe("completed");
    expect(done.messages[0].body).toContain("personal-dna");

    const sam = await signIn(SAM);
    const later = (await get(sam, "/chapters/life-vision")).json();
    expect(later).toMatchObject({ status: "upcoming", after: "Personal DNA", messages: [] });
    expect((await get(sam, "/chapters")).json().journey.activeChapter).toBe("reality-map");
  });
});

describe("own data", () => {
  it("exports only the person's own records", async () => {
    const sam = await signIn(SAM);
    await send(sam, "Only Sam said this.");
    const out = (await get(sam, "/account/export")).json();
    expect(out.account.email).toBe(SAM);
    expect(out.messages.map((m: { body: string }) => m.body)).toEqual(["Only Sam said this."]);
  });

  it("deletes the account and everything linked, leaving others alone", async () => {
    const t = await signIn(FIXTURE_ACCOUNTS.ruthDone);
    await post(t, "/review/start");
    expect((await app.inject({ method: "DELETE", url: "/account", headers: as(t), payload: { confirm: "yes" } })).statusCode).toBe(400);
    expect((await app.inject({ method: "DELETE", url: "/account", headers: as(t), payload: { confirm: "DELETE" } })).statusCode).toBe(204);
    expect((await get(t, "/workspace")).statusCode).toBe(401);
    for (const table of ["reviews", "discoveries", "chapter_confirmations"]) expect((await db.query(`SELECT 1 FROM ${table}`)).rows).toHaveLength(0);
    expect((await db.query(`SELECT 1 FROM messages`)).rows).toHaveLength(2); // the other Ruth's two seeded answers
  });
});

describe("voice", () => {
  const upload = (t: string, type = "audio/webm") => app.inject({ method: "POST", url: "/transcriptions", headers: { ...as(t), "content-type": type }, payload: Buffer.from("fake audio") });

  it("returns the text, stores nothing and deletes the audio", async () => {
    const t = await signIn(SAM);
    expect((await upload(t, "audio/webm;codecs=opus")).json()).toEqual({ text: "Spoken words." });
    expect(existsSync(heard[0]!)).toBe(false);
    expect((await get(t, "/workspace")).json().messages).toEqual([]);
  });

  it("deletes the audio when transcription fails too", async () => {
    const t = await signIn(SAM);
    voiceFails = true;
    expect((await upload(t)).statusCode).toBe(502);
    expect(existsSync(heard[0]!)).toBe(false);
  });

  it("needs a signed-in person, a known type and a configured model", async () => {
    expect((await app.inject({ method: "POST", url: "/transcriptions", headers: { "content-type": "audio/webm" }, payload: Buffer.from("x") })).statusCode).toBe(401);
    const t = await signIn(SAM);
    expect((await upload(t, "audio/flac")).statusCode).toBe(400);
    const off = buildApp({ db, mailer, appUrl: "x" });
    const res = await off.inject({ method: "POST", url: "/transcriptions", headers: { ...as(t), "content-type": "audio/webm" }, payload: Buffer.from("x") });
    expect(res.statusCode).toBe(503);
    expect((await off.inject({ method: "GET", url: "/features" })).json()).toEqual({ voice: false, email: false });
    await off.close();
  });
});

describe("sign-in email", () => {
  function fakeServer(replies: Record<string, string>) {
    const got: string[] = [];
    const stream = new Duplex({
      read() {},
      write(chunk, _e, cb) {
        const line = chunk.toString();
        got.push(line);
        const key = Object.keys(replies).find((k) => line.startsWith(k));
        const reply = key ? replies[key]! : "250 ok";
        setImmediate(() => stream.push(`${reply}\r\n`));
        cb();
      },
    });
    setImmediate(() => stream.push("220 hello\r\n"));
    return { stream, got };
  }
  const ok = { EHLO: "250-fake\r\n250 AUTH PLAIN", AUTH: "235 ok", DATA: "354 go", QUIT: "221 bye" };

  it("speaks SMTP and puts the link in the message", async () => {
    const s = fakeServer(ok);
    await new SmtpMailer({ user: "u@example.test", pass: "p", open: () => s.stream }).sendSignInLink("a@example.test", "http://x/signin?token=abc");
    expect(s.got.join("")).toContain("RCPT TO:<a@example.test>");
    expect(s.got.join("")).toContain("http://x/signin?token=abc");
  });

  it("fails on a refused login and on an address that could inject commands", async () => {
    const s = fakeServer({ ...ok, AUTH: "535 no" });
    const m = new SmtpMailer({ user: "u@example.test", pass: "p", open: () => s.stream });
    await expect(m.sendSignInLink("a@example.test", "l")).rejects.toThrow("smtp_535");
    await expect(m.sendSignInLink("a@example.test>\r\nRCPT", "l")).rejects.toThrow("bad_address");
  });
});

