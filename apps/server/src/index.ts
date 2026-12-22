import { buildApp } from "./app.js";
import { openDb } from "./db.js";
import { inviteAccount, seedFixtures } from "./fixtures.js";
import { ConsoleMailer } from "./mailer.js";
import { OllamaReflectionAdapter } from "./ollama.js";

const port = Number(process.env.PORT ?? 8787);
const db = await openDb(process.env.DATA_DIR ?? ".data/pglite");

// Invite-only: people exist only because someone listed them here (comma-separated emails).
for (const email of (process.env.INVITED_EMAILS ?? "").split(",").filter((e) => e.trim())) await inviteAccount(db, email);
if (process.env.SEED_FIXTURES === "1") await seedFixtures(db);

const reviewerEmail = process.env.REVIEWER_EMAIL;
const reviewerCode = process.env.REVIEWER_CODE;
if (reviewerEmail && reviewerCode) await inviteAccount(db, reviewerEmail, "reviewer");

const app = buildApp({
  db,
  mailer: new ConsoleMailer(), // replace with Gmail SMTP before any real participant
  // Fixture replies until a model is chosen. Set OLLAMA_MODEL (and optionally OLLAMA_URL) to use a real one.
  reflection: process.env.OLLAMA_MODEL ? new OllamaReflectionAdapter({ model: process.env.OLLAMA_MODEL, baseUrl: process.env.OLLAMA_URL }) : undefined,
  appUrl: process.env.APP_URL ?? "http://localhost:5173/signin",
  reviewer: reviewerEmail && reviewerCode ? { email: reviewerEmail, code: reviewerCode } : undefined,
});

app.listen({ port, host: "127.0.0.1" }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
