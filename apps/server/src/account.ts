import type { FastifyInstance } from "fastify";
import { requireAccount } from "./auth.js";
import type { Db } from "./db.js";
import { journeyFor, loadMessages } from "./workspace.js";

/** The person's own data: take a copy, or delete the account and everything linked to it. */
export function registerAccountRoutes(app: FastifyInstance, db: Db): void {
  const auth = requireAccount(db);

  // The full review is web-only and has no export (PRD §4), so it is left out here.
  app.get("/account/export", { preHandler: auth }, async (req) => {
    const j = await journeyFor(db, req.accountId!);
    const account = await db.query<{ email: string; created_at: string }>(`SELECT email, created_at FROM accounts WHERE id = $1`, [req.accountId]);
    const rows = async (sql: string) => (await db.query(sql, [j.id])).rows;
    return {
      exportedAt: new Date().toISOString(),
      account: account.rows[0],
      journey: { status: j.status, activeChapter: j.active_chapter },
      messages: await loadMessages(db, j.id),
      drafts: await rows(`SELECT chapter, text FROM drafts WHERE journey_id = $1 AND text <> ''`),
      unsavedDraftCopies: await rows(`SELECT chapter, rejected_text AS text, created_at FROM draft_conflicts WHERE journey_id = $1`),
      completedChapters: await rows(`SELECT chapter, confirmed_at FROM chapter_confirmations WHERE journey_id = $1`),
      portrait: (await rows(`SELECT text FROM portraits WHERE journey_id = $1`))[0] ?? null,
      documents: await rows(`SELECT type, content, created_at FROM documents WHERE journey_id = $1 ORDER BY created_at`),
    };
  });

  // Needs the word DELETE, so a stray request cannot erase anything. Every personal table cascades from the account.
  app.delete<{ Body: { confirm: string } }>(
    "/account",
    { preHandler: auth, schema: { body: { type: "object", required: ["confirm"], additionalProperties: false, properties: { confirm: { type: "string", const: "DELETE" } } } } },
    async (req, reply) => {
      await db.query(`DELETE FROM accounts WHERE id = $1`, [req.accountId]);
      return reply.code(204).send();
    },
  );
}
