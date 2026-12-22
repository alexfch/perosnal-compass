import { buildApp } from "./app.js";
import { openDb } from "./db.js";
import { inviteAccount, seedFixtures } from "./fixtures.js";
import { ConsoleMailer } from "./mailer.js";
import { SmtpMailer } from "./smtp.js";
import { WhisperAdapter } from "./voice.js";
import { OllamaReflectionAdapter } from "./ollama.js";

const port = Number(process.env.PORT ?? 8787);
const db = await openDb(process.env.DATA_DIR ?? ".data/pglite");

// Invite-only: people exist only because someone listed them here (comma-separated emails).
for (const email of (process.env.INVITED_EMAILS ?? "").split(",").filter((e) => e.trim())) await inviteAccount(db, email);
if (process.env.SEED_FIXTURES === "1") await seedFixtures(db);

const reviewerEmail = process.env.REVIEWER_EMAIL;
const reviewerCode = process.env.REVIEWER_CODE;
if (reviewerEmail && reviewerCode) await inviteAccount(db, reviewerEmail, "reviewer");

// Real email only when both SMTP values are set. Otherwise the link is printed here.
const smtp = process.env.SMTP_USER && process.env.SMTP_PASS
  ? new SmtpMailer({ user: process.env.SMTP_USER, pass: process.env.SMTP_PASS, host: process.env.SMTP_HOST, port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined })
  : undefined;

const app = buildApp({
  db,
  mailer: smtp ?? new ConsoleMailer(),
  emailDelivery: !!smtp,
  // Voice is off until a faster-whisper model is named, for example WHISPER_MODEL=small.
  transcription: process.env.WHISPER_MODEL ? new WhisperAdapter({ model: process.env.WHISPER_MODEL, python: process.env.WHISPER_PYTHON }) : undefined,
  // Fixture replies until a model is chosen. Set OLLAMA_MODEL (and optionally OLLAMA_URL) to use a real one.
  reflection: process.env.OLLAMA_MODEL ? new OllamaReflectionAdapter({ model: process.env.OLLAMA_MODEL, baseUrl: process.env.OLLAMA_URL }) : undefined,
  appUrl: process.env.APP_URL ?? "http://localhost:5173/signin",
  reviewer: reviewerEmail && reviewerCode ? { email: reviewerEmail, code: reviewerCode } : undefined,
});

app.listen({ port, host: "127.0.0.1" }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
