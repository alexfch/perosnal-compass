import type { FastifyInstance } from "fastify";
import { CHAPTERS } from "@compass/shared";
import { requireAccount } from "./auth.js";
import type { Db } from "./db.js";
import { loadReflection, storeReflection, type ReflectionAdapter } from "./reflection.js";

const CHAPTER_IDS: string[] = CHAPTERS.map((c) => c.id);
const MAX_TEXT = 20_000;

/** The journey is found through the signed-in account. Clients never name a journey id. */
export async function journeyFor(db: Db, accountId: string) {
  await db.query(`INSERT INTO journeys (account_id) VALUES ($1) ON CONFLICT (account_id) DO NOTHING`, [accountId]);
  const { rows } = await db.query<{ id: string; status: string; active_chapter: string; version: number }>(
    `SELECT id, status, active_chapter, version FROM journeys WHERE account_id = $1`,
    [accountId],
  );
  return rows[0]!;
}

type Journey = Awaited<ReturnType<typeof journeyFor>>;

/** Writes go to the active chapter of a journey that is in progress. Anything else is a stale or wrong screen. */
function writeBlocked(journey: Journey, chapter: string) {
  if (journey.status !== "in_progress") return { error: "journey_not_in_progress", status: journey.status };
  if (chapter !== journey.active_chapter) return { error: "not_active_chapter", activeChapter: journey.active_chapter };
  return null;
}

const chapterParam = { type: "string", enum: CHAPTER_IDS } as const;
const textProp = { type: "string", maxLength: MAX_TEXT } as const;

export function registerWorkspaceRoutes(app: FastifyInstance, db: Db, adapter: ReflectionAdapter): void {
  const auth = requireAccount(db);

  // Load workspace: journey, status, last position, draft for the active chapter, recent messages.
  app.get("/workspace", { preHandler: auth }, async (req) => {
    const journey = await journeyFor(db, req.accountId!);
    const draft = await db.query<{ text: string; version: number }>(
      `SELECT text, version FROM drafts WHERE journey_id = $1 AND chapter = $2`,
      [journey.id, journey.active_chapter],
    );
    const messages = await db.query<{ id: string; chapter: string; body: string; created_at: string }>(
      `SELECT id, chapter, body, created_at FROM messages WHERE journey_id = $1 ORDER BY created_at, id LIMIT 200`,
      [journey.id],
    );
    // Each message carries its reflection and the discoveries it proposed, so a reopened device shows the same state.
    const refs = await db.query<{ message_id: string; reply: string }>(
      `SELECT r.message_id, r.reply FROM reflections r JOIN messages m ON m.id = r.message_id WHERE m.journey_id = $1`,
      [journey.id],
    );
    const discs = await db.query<{ id: string; source_message_id: string; wording: string; type: string; status: string; revision: number }>(
      `SELECT id, source_message_id, wording, type, status, revision FROM discoveries WHERE journey_id = $1 ORDER BY created_at, id`,
      [journey.id],
    );
    const replyByMessage = new Map(refs.rows.map((r) => [r.message_id, r.reply]));
    const withReflection = messages.rows.map((m) => ({
      ...m,
      reflection: replyByMessage.has(m.id)
        ? { reply: replyByMessage.get(m.id)!, discoveries: discs.rows.filter((d) => d.source_message_id === m.id).map(({ source_message_id: _s, ...d }) => d) }
        : null,
    }));
    return {
      journey: { status: journey.status, activeChapter: journey.active_chapter, version: journey.version },
      draft: { chapter: journey.active_chapter, text: draft.rows[0]?.text ?? "", version: draft.rows[0]?.version ?? 0 },
      messages: withReflection,
    };
  });

  // Save draft. The write only lands if expectedVersion is still current.
  app.put<{ Params: { chapter: string }; Body: { expectedVersion: number; text: string } }>(
    "/drafts/:chapter",
    {
      preHandler: auth,
      schema: {
        params: { type: "object", properties: { chapter: chapterParam }, required: ["chapter"] },
        body: {
          type: "object",
          required: ["expectedVersion", "text"],
          additionalProperties: false,
          properties: { expectedVersion: { type: "integer", minimum: 0 }, text: textProp },
        },
      },
    },
    async (req, reply) => {
      const journey = await journeyFor(db, req.accountId!);
      const { chapter } = req.params;
      const { expectedVersion, text } = req.body;
      const blocked = writeBlocked(journey, chapter);
      if (blocked) return reply.code(409).send(blocked);

      const saved =
        expectedVersion === 0
          ? await db.query<{ version: number }>(
              `INSERT INTO drafts (journey_id, chapter, text) VALUES ($1, $2, $3)
               ON CONFLICT (journey_id, chapter) DO NOTHING RETURNING version`,
              [journey.id, chapter, text],
            )
          : await db.query<{ version: number }>(
              `UPDATE drafts SET text = $3, version = version + 1, updated_at = now()
               WHERE journey_id = $1 AND chapter = $2 AND version = $4 RETURNING version`,
              [journey.id, chapter, text, expectedVersion],
            );
      if (saved.rows[0]) return { version: saved.rows[0].version };

      return conflict(db, reply, journey.id, chapter, expectedVersion, text);
    },
  );

  // Submit an answer. One requestId makes one message, however many times it is sent.
  app.post<{ Body: { chapter: string; expectedVersion: number; text: string; requestId: string } }>(
    "/messages",
    {
      preHandler: auth,
      schema: {
        body: {
          type: "object",
          required: ["chapter", "expectedVersion", "text", "requestId"],
          additionalProperties: false,
          properties: {
            chapter: chapterParam,
            expectedVersion: { type: "integer", minimum: 0 },
            text: { type: "string", minLength: 1, maxLength: MAX_TEXT },
            requestId: { type: "string", minLength: 8, maxLength: 100 },
          },
        },
      },
    },
    async (req, reply) => {
      const journey = await journeyFor(db, req.accountId!);
      const { chapter, expectedVersion, text, requestId } = req.body;

      const existing = await db.query<{ id: string }>(`SELECT id FROM messages WHERE journey_id = $1 AND request_id = $2`, [journey.id, requestId]);
      if (existing.rows[0]) return { messageId: existing.rows[0].id, replayed: true, reflection: await loadReflection(db, existing.rows[0].id) };

      const blocked = writeBlocked(journey, chapter);
      if (blocked) return reply.code(409).send(blocked);

      class StaleDraft extends Error {}
      try {
        const messageId = await db.transaction(async (tx) => {
          const inserted = await tx.query<{ id: string }>(
            `INSERT INTO messages (journey_id, chapter, request_id, body) VALUES ($1, $2, $3, $4)
             ON CONFLICT (journey_id, request_id) DO NOTHING RETURNING id`,
            [journey.id, chapter, requestId, text],
          );
          if (!inserted.rows[0]) return null; // lost a race with the same requestId
          // Submitting clears the draft, but only if it is the version the person was looking at.
          const cleared =
            expectedVersion === 0
              ? { rows: [{}] }
              : await tx.query(
                  `UPDATE drafts SET text = '', version = version + 1, updated_at = now()
                   WHERE journey_id = $1 AND chapter = $2 AND version = $3 RETURNING version`,
                  [journey.id, chapter, expectedVersion],
                );
          if (!cleared.rows[0]) throw new StaleDraft();
          return inserted.rows[0].id;
        });
        if (messageId) {
          // The answer is saved before the model runs. If the adapter fails, the reflection stays pending.
          const reflection = await storeReflection(db, adapter, journey.id, messageId, chapter, text).catch((err) => {
            req.log.error({ err: err instanceof Error ? err.name : "reflection_failed" }, "reflection failed");
            return null;
          });
          return reply.code(201).send({ messageId, replayed: false, reflection });
        }
        const again = await db.query<{ id: string }>(`SELECT id FROM messages WHERE journey_id = $1 AND request_id = $2`, [journey.id, requestId]);
        return { messageId: again.rows[0]!.id, replayed: true, reflection: await loadReflection(db, again.rows[0]!.id) };
      } catch (err) {
        if (err instanceof StaleDraft) return conflict(db, reply, journey.id, chapter, expectedVersion, text);
        throw err;
      }
    },
  );

  // Read one message. Another account's id looks exactly like an id that does not exist.
  app.get<{ Params: { id: string } }>(
    "/messages/:id",
    { preHandler: auth, schema: { params: { type: "object", properties: { id: { type: "string", format: "uuid" } }, required: ["id"] } } },
    async (req, reply) => {
      const { rows } = await db.query<{ id: string; chapter: string; body: string; created_at: string }>(
        `SELECT m.id, m.chapter, m.body, m.created_at FROM messages m
         JOIN journeys j ON j.id = m.journey_id
         WHERE m.id = $1 AND j.account_id = $2`,
        [req.params.id, req.accountId],
      );
      return rows[0] ?? reply.code(404).send({ error: "not_found" });
    },
  );
}

/** Reject a stale write, keep the rejected text for recovery and return the current draft. */
async function conflict(db: Db, reply: import("fastify").FastifyReply, journeyId: string, chapter: string, expected: number, rejected: string) {
  const current = await db.query<{ text: string; version: number }>(`SELECT text, version FROM drafts WHERE journey_id = $1 AND chapter = $2`, [journeyId, chapter]);
  const cur = current.rows[0] ?? { text: "", version: 0 };
  await db.query(
    `INSERT INTO draft_conflicts (journey_id, chapter, rejected_text, expected_version, current_version) VALUES ($1, $2, $3, $4, $5)`,
    [journeyId, chapter, rejected, expected, cur.version],
  );
  return reply.code(409).send({ error: "version_conflict", current: cur, yourText: rejected });
}
