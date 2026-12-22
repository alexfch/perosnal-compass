import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

export type Db = PGlite;

/** Embedded Postgres for local and POC use. Pass no dataDir for an in-memory database (tests). */
export async function openDb(dataDir?: string): Promise<Db> {
  if (dataDir && !dataDir.includes("://")) mkdirSync(dataDir, { recursive: true }); // PGlite does not create parent folders
  const db = new PGlite(dataDir);
  await db.waitReady;
  await migrate(db);
  return db;
}

// One idempotent schema script. Every personal table hangs off journeys.account_id,
// so each query can be scoped to the signed-in account (BUILD.md work A).
const SCHEMA = `
CREATE TABLE IF NOT EXISTS accounts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email       text NOT NULL UNIQUE,
  role        text NOT NULL DEFAULT 'participant' CHECK (role IN ('participant','reviewer')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Sign-in links and sessions store only a hash of the secret.
CREATE TABLE IF NOT EXISTS login_tokens (
  token_hash  text PRIMARY KEY,
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  text PRIMARY KEY,
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS journeys (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id     uuid NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
  status         text NOT NULL DEFAULT 'in_progress',
  active_chapter text NOT NULL DEFAULT 'reality-map',
  version        integer NOT NULL DEFAULT 1,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- Editable draft, separate from any submitted message. Version 0 means "no draft yet".
CREATE TABLE IF NOT EXISTS drafts (
  journey_id  uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  chapter     text NOT NULL,
  text        text NOT NULL DEFAULT '',
  version     integer NOT NULL DEFAULT 1,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (journey_id, chapter)
);

-- A stale write is rejected, and the rejected text is kept here for recovery.
CREATE TABLE IF NOT EXISTS draft_conflicts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id       uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  chapter          text NOT NULL,
  rejected_text    text NOT NULL,
  expected_version integer NOT NULL,
  current_version  integer NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id  uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  chapter     text NOT NULL,
  request_id  text NOT NULL,
  body        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (journey_id, request_id)
);

-- One reflection per submitted message. Missing row means the reflection is still pending.
CREATE TABLE IF NOT EXISTS reflections (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id  uuid NOT NULL UNIQUE REFERENCES messages(id) ON DELETE CASCADE,
  reply       text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- A discovery is only ever proposed by the model. People confirm, revise or reject it.
CREATE TABLE IF NOT EXISTS discoveries (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id        uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  source_message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  wording           text NOT NULL,
  type              text NOT NULL,
  status            text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','confirmed','revised','rejected')),
  revision          integer NOT NULL DEFAULT 1,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- Completing a chapter is a separate, explicit act. Confirming discoveries never writes here.
CREATE TABLE IF NOT EXISTS chapter_confirmations (
  journey_id   uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  chapter      text NOT NULL,
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (journey_id, chapter)
);

-- Private interim portrait from an explicit "Wrap up for now". Editable, versioned, never completes a chapter.
CREATE TABLE IF NOT EXISTS portraits (
  journey_id  uuid PRIMARY KEY REFERENCES journeys(id) ON DELETE CASCADE,
  text        text NOT NULL,
  version     integer NOT NULL DEFAULT 1,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- The private review. A revision is a snapshot of kept wording; editing a passage never changes a discovery.
-- status: draft, confirmed, out_of_date (a kept discovery changed after confirmation), superseded (a newer revision exists).
CREATE TABLE IF NOT EXISTS reviews (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id         uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  revision           integer NOT NULL,
  status             text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','confirmed','out_of_date','superseded')),
  sections           jsonb NOT NULL,
  source_fingerprint text NOT NULL,
  version            integer NOT NULL DEFAULT 1,
  confirmed_at       timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (journey_id, revision)
);

-- One job per confirmed review revision, so a double tap makes one job.
CREATE TABLE IF NOT EXISTS generation_jobs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id  uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  review_id   uuid NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  job_key     text NOT NULL UNIQUE,
  status      text NOT NULL DEFAULT 'running' CHECK (status IN ('running','succeeded','failed','discarded')),
  attempts    integer NOT NULL DEFAULT 1,
  error       text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE TABLE IF NOT EXISTS documents (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id         uuid NOT NULL REFERENCES generation_jobs(id) ON DELETE CASCADE,
  journey_id     uuid NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  type           text NOT NULL CHECK (type IN ('my-base','my-focus','my-strategy')),
  content        text NOT NULL,
  render_version integer NOT NULL DEFAULT 1,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, type)
);

ALTER TABLE journeys ADD COLUMN IF NOT EXISTS onboarded_at timestamptz;
ALTER TABLE reflections ADD COLUMN IF NOT EXISTS skipped boolean NOT NULL DEFAULT false;
`;

export async function migrate(db: Db): Promise<void> {
  await db.exec(SCHEMA);
}
