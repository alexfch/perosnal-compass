import type { DiscoveryType } from "@compass/shared";
import type { Db } from "./db.js";

/** What the adapter is given for one turn. Only this person's own material, never another account's. */
export interface ReflectionInput {
  chapter: string;
  answer: string;
  recentAnswers: string[];
  /** Earlier turns, newest first, so the model can see what it already said or asked. */
  previous?: { answer: string; reply: string; skipped: boolean }[];
  /** Wording the person has corrected or rejected. The adapter must not repeat it. */
  corrections: { wording: string; status: "revised" | "rejected" }[];
}

/** The model proposes. It returns text and candidates only; the server decides every status. */
export interface ReflectionOutput {
  reply: string;
  candidates: { wording: string; type: DiscoveryType }[];
}

export interface ReflectionAdapter {
  reflect(input: ReflectionInput): Promise<ReflectionOutput>;
}

/** Deterministic stand-in so the flow can be built and tested before a model is chosen. Invents nothing: it only quotes. */
export class FixtureReflectionAdapter implements ReflectionAdapter {
  async reflect({ answer }: ReflectionInput): Promise<ReflectionOutput> {
    const firstSentence = (answer.match(/[^.!?\n]+[.!?]?/)?.[0] ?? answer).trim().slice(0, 160);
    return {
      reply: `You said, “${firstSentence}” Did I hear that right, or is the difference for you something else?`,
      candidates: [{ wording: `In your words: “${firstSentence}”`, type: "interest" }],
    };
  }
}

export interface StoredReflection {
  id: string;
  reply: string;
  skipped: boolean;
  discoveries: { id: string; wording: string; type: string; status: string; revision: number }[];
}

/** Run the adapter once for a new message and store the result. Candidates always start as "proposed". */
export async function storeReflection(db: Db, adapter: ReflectionAdapter, journeyId: string, messageId: string, chapter: string, answer: string): Promise<StoredReflection> {
  const recent = await db.query<{ body: string; reply: string | null; skipped: boolean | null }>(
    `SELECT m.body, r.reply, r.skipped FROM messages m LEFT JOIN reflections r ON r.message_id = m.id
     WHERE m.journey_id = $1 AND m.id <> $2 ORDER BY m.created_at DESC, m.id LIMIT 6`,
    [journeyId, messageId],
  );
  const corrections = await db.query<{ wording: string; status: "revised" | "rejected" }>(
    `SELECT wording, status FROM discoveries WHERE journey_id = $1 AND status IN ('revised','rejected')`,
    [journeyId],
  );
  const out = await adapter.reflect({ chapter, answer, recentAnswers: recent.rows.map((r) => r.body),
    previous: recent.rows.filter((r) => r.reply !== null).map((r) => ({ answer: r.body, reply: r.reply!, skipped: !!r.skipped })),
    corrections: corrections.rows });

  return db.transaction(async (tx) => {
    const ref = await tx.query<{ id: string }>(
      `INSERT INTO reflections (message_id, reply) VALUES ($1, $2) ON CONFLICT (message_id) DO NOTHING RETURNING id`,
      [messageId, out.reply],
    );
    if (!ref.rows[0]) return (await loadReflection(tx as unknown as Db, messageId))!;
    for (const c of out.candidates.slice(0, 3)) {
      await tx.query(`INSERT INTO discoveries (journey_id, source_message_id, wording, type) VALUES ($1, $2, $3, $4)`, [journeyId, messageId, c.wording, c.type]);
    }
    return (await loadReflection(tx as unknown as Db, messageId))!;
  });
}

export async function loadReflection(db: Db, messageId: string): Promise<StoredReflection | null> {
  const ref = await db.query<{ id: string; reply: string; skipped: boolean }>(`SELECT id, reply, skipped FROM reflections WHERE message_id = $1`, [messageId]);
  if (!ref.rows[0]) return null;
  const d = await db.query<StoredReflection["discoveries"][number]>(
    `SELECT id, wording, type, status, revision FROM discoveries WHERE source_message_id = $1 ORDER BY created_at, id`,
    [messageId],
  );
  return { ...ref.rows[0], discoveries: d.rows };
}
