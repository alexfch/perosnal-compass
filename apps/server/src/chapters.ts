import type { FastifyInstance, FastifyReply } from "fastify";
import { CHAPTERS } from "@compass/shared";
import { requireAccount } from "./auth.js";
import type { Db } from "./db.js";
import { journeyFor, loadMessages } from "./workspace.js";

const IDS: string[] = CHAPTERS.map((c) => c.id);
const versionBody = { type: "object", required: ["expectedVersion"], additionalProperties: false, properties: { expectedVersion: { type: "integer", minimum: 1 } } } as const;

/**
 * The server owns navigation. Chapters run in order. Pause, early wrap-up and completion are different
 * outcomes: pause saves the place, wrap-up writes an interim portrait, only an explicit confirm completes a chapter.
 */
export function registerChapterRoutes(app: FastifyInstance, db: Db): void {
  const auth = requireAccount(db);
  const stale = (reply: FastifyReply) => reply.code(409).send({ error: "version_conflict" });

  app.get("/chapters", { preHandler: auth }, async (req) => {
    const j = await journeyFor(db, req.accountId!);
    const done = await db.query<{ chapter: string }>(`SELECT chapter FROM chapter_confirmations WHERE journey_id = $1`, [j.id]);
    const completed = new Set(done.rows.map((r) => r.chapter));
    return {
      journey: { status: j.status, activeChapter: j.active_chapter, version: j.version },
      chapters: CHAPTERS.map((c) => ({
        id: c.id,
        name: c.name,
        status: completed.has(c.id) ? "completed" : c.id === j.active_chapter ? "in_progress" : "upcoming",
      })),
    };
  });

  // Open one chapter: revisit a finished one, or preview a later one. Reading changes nothing.
  app.get<{ Params: { chapter: string } }>(
    "/chapters/:chapter",
    { preHandler: auth, schema: { params: { type: "object", required: ["chapter"], properties: { chapter: { type: "string", enum: IDS } } } } },
    async (req) => {
      const j = await journeyFor(db, req.accountId!);
      const { chapter } = req.params;
      const done = await db.query(`SELECT 1 FROM chapter_confirmations WHERE journey_id = $1 AND chapter = $2`, [j.id, chapter]);
      const status = done.rows[0] ? "completed" : chapter === j.active_chapter ? "in_progress" : "upcoming";
      const before = CHAPTERS[IDS.indexOf(chapter) - 1];
      return { id: chapter, status, after: status === "upcoming" ? (before?.name ?? null) : null, messages: await loadMessages(db, j.id, chapter) };
    },
  );

  // Explicit completion of the active chapter. Proposed discoveries left open are reported, not forced.
  app.post<{ Params: { chapter: string }; Body: { expectedVersion: number } }>(
    "/chapters/:chapter/confirm",
    { preHandler: auth, schema: { params: { type: "object", required: ["chapter"], properties: { chapter: { type: "string", enum: IDS } } }, body: versionBody } },
    async (req, reply) => {
      const j = await journeyFor(db, req.accountId!);
      const { chapter } = req.params;
      if (j.version !== req.body.expectedVersion) return stale(reply);
      if (j.status !== "in_progress") return reply.code(409).send({ error: "journey_not_in_progress", status: j.status });
      if (chapter !== j.active_chapter) return reply.code(409).send({ error: "not_active_chapter", activeChapter: j.active_chapter });

      const idx = IDS.indexOf(chapter);
      const next = IDS[idx + 1];
      const result = await db.transaction(async (tx) => {
        const moved = await tx.query(
          `UPDATE journeys SET version = version + 1, active_chapter = $3, status = $4
           WHERE id = $1 AND version = $2 RETURNING version`,
          [j.id, j.version, next ?? chapter, next ? "in_progress" : "review_pending"],
        );
        if (!moved.rows[0]) return null;
        await tx.query(`INSERT INTO chapter_confirmations (journey_id, chapter) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [j.id, chapter]);
        const open = await tx.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM discoveries d JOIN messages m ON m.id = d.source_message_id
           WHERE d.journey_id = $1 AND m.chapter = $2 AND d.status = 'proposed'`,
          [j.id, chapter],
        );
        return { version: (moved.rows[0] as { version: number }).version, unresolvedDiscoveries: open.rows[0]!.n };
      });
      if (!result) return stale(reply);
      return { ...result, activeChapter: next ?? chapter, status: next ? "in_progress" : "review_pending" };
    },
  );

  // Pause saves the place and nothing else. It never completes a chapter and cannot jump ahead.
  app.post<{ Body: { expectedVersion: number; chapter: string } }>(
    "/journey/pause",
    {
      preHandler: auth,
      schema: { body: { ...versionBody, required: ["expectedVersion", "chapter"], properties: { ...versionBody.properties, chapter: { type: "string", enum: IDS } } } },
    },
    async (req, reply) => {
      const j = await journeyFor(db, req.accountId!);
      if (j.status !== "in_progress") return reply.code(409).send({ error: "journey_not_in_progress", status: j.status });
      if (req.body.chapter !== j.active_chapter) return reply.code(409).send({ error: "not_active_chapter", activeChapter: j.active_chapter });
      const { rows } = await db.query<{ version: number }>(`UPDATE journeys SET version = version + 1 WHERE id = $1 AND version = $2 RETURNING version`, [j.id, req.body.expectedVersion]);
      if (!rows[0]) return stale(reply);
      return { version: rows[0].version, activeChapter: j.active_chapter };
    },
  );

  // Early wrap-up is offered only after chapters 1 and 2 are both confirmed, i.e. while Life Vision is next.
  app.post<{ Body: { expectedVersion: number } }>("/journey/wrap-up", { preHandler: auth, schema: { body: versionBody } }, async (req, reply) => {
    const j = await journeyFor(db, req.accountId!);
    if (j.version !== req.body.expectedVersion) return stale(reply);
    if (j.status !== "in_progress" || j.active_chapter !== "life-vision") {
      return reply.code(409).send({ error: "wrap_up_not_available", status: j.status, activeChapter: j.active_chapter });
    }
    // The interim portrait uses only wording the person kept. Placeholder composition until the model writes it.
    const kept = await db.query<{ wording: string }>(
      `SELECT wording FROM discoveries WHERE journey_id = $1 AND status IN ('confirmed','revised') ORDER BY created_at, id`,
      [j.id],
    );
    const text = kept.rows.map((r) => r.wording).join("\n\n");
    const out = await db.transaction(async (tx) => {
      const moved = await tx.query<{ version: number }>(
        `UPDATE journeys SET status = 'wrapped_for_now', version = version + 1 WHERE id = $1 AND version = $2 RETURNING version`,
        [j.id, j.version],
      );
      if (!moved.rows[0]) return null;
      await tx.query(
        `INSERT INTO portraits (journey_id, text) VALUES ($1, $2)
         ON CONFLICT (journey_id) DO NOTHING`,
        [j.id, text],
      );
      return moved.rows[0].version;
    });
    if (!out) return stale(reply);
    return { version: out, status: "wrapped_for_now" };
  });

  // Back to the prior position. Saved portrait edits stay. Nothing is completed by resuming.
  app.post<{ Body: { expectedVersion: number } }>("/journey/resume", { preHandler: auth, schema: { body: versionBody } }, async (req, reply) => {
    const j = await journeyFor(db, req.accountId!);
    if (j.status !== "wrapped_for_now") return reply.code(409).send({ error: "nothing_to_resume", status: j.status });
    const { rows } = await db.query<{ version: number }>(
      `UPDATE journeys SET status = 'in_progress', version = version + 1 WHERE id = $1 AND version = $2 RETURNING version`,
      [j.id, req.body.expectedVersion],
    );
    if (!rows[0]) return stale(reply);
    return { version: rows[0].version, status: "in_progress", activeChapter: j.active_chapter };
  });

  app.get("/portrait", { preHandler: auth }, async (req, reply) => {
    const j = await journeyFor(db, req.accountId!);
    const { rows } = await db.query<{ text: string; version: number }>(`SELECT text, version FROM portraits WHERE journey_id = $1`, [j.id]);
    return rows[0] ?? reply.code(404).send({ error: "no_portrait" });
  });

  app.put<{ Body: { expectedVersion: number; text: string } }>(
    "/portrait",
    {
      preHandler: auth,
      schema: { body: { type: "object", required: ["expectedVersion", "text"], additionalProperties: false, properties: { expectedVersion: { type: "integer", minimum: 1 }, text: { type: "string", maxLength: 20000 } } } },
    },
    async (req, reply) => {
      const j = await journeyFor(db, req.accountId!);
      const { rows } = await db.query<{ version: number }>(
        `UPDATE portraits SET text = $3, version = version + 1, updated_at = now() WHERE journey_id = $1 AND version = $2 RETURNING version`,
        [j.id, req.body.expectedVersion, req.body.text],
      );
      if (rows[0]) return { version: rows[0].version };
      const exists = await db.query(`SELECT 1 FROM portraits WHERE journey_id = $1`, [j.id]);
      return exists.rows[0] ? stale(reply) : reply.code(404).send({ error: "no_portrait" });
    },
  );
}
