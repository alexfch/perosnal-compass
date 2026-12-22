import type { FastifyInstance } from "fastify";
import { requireAccount } from "./auth.js";
import type { Db } from "./db.js";
import { markReviewOutOfDate } from "./reviews.js";

const uuidParam = { type: "object", properties: { id: { type: "string", format: "uuid" } }, required: ["id"] } as const;

export function registerConversationRoutes(app: FastifyInstance, db: Db): void {
  const auth = requireAccount(db);

  // Keep, correct or reject a proposed discovery. Only the person can change its status.
  app.post<{ Params: { id: string }; Body: { expectedRevision: number; action: "confirm" | "edit" | "reject"; wording?: string } }>(
    "/discoveries/:id/review",
    {
      preHandler: auth,
      schema: {
        params: uuidParam,
        body: {
          type: "object",
          required: ["expectedRevision", "action"],
          additionalProperties: false,
          properties: {
            expectedRevision: { type: "integer", minimum: 1 },
            action: { type: "string", enum: ["confirm", "edit", "reject"] },
            wording: { type: "string", minLength: 1, maxLength: 2000 },
          },
        },
      },
    },
    async (req, reply) => {
      const { action, expectedRevision, wording } = req.body;
      if (action === "edit" && !wording) return reply.code(400).send({ error: "wording_required" });
      const status = action === "confirm" ? "confirmed" : action === "edit" ? "revised" : "rejected";

      const { rows } = await db.query<{ id: string; wording: string; status: string; revision: number }>(
        `UPDATE discoveries d SET status = $3, revision = d.revision + 1, wording = COALESCE($5, d.wording)
         FROM journeys j
         WHERE d.id = $1 AND d.journey_id = j.id AND j.account_id = $2 AND d.revision = $4
         RETURNING d.id, d.wording, d.status, d.revision`,
        [req.params.id, req.accountId, status, expectedRevision, action === "edit" ? wording : null],
      );
      if (rows[0]) {
        // A kept discovery that changes after the review was confirmed makes that review out of date.
        const j = await db.query<{ id: string }>(`SELECT id FROM journeys WHERE account_id = $1`, [req.accountId]);
        if (j.rows[0]) await markReviewOutOfDate(db, j.rows[0].id);
        return rows[0];
      }

      // Either it is not this person's, or the revision is stale. Only the owner learns which.
      const own = await db.query<{ wording: string; status: string; revision: number }>(
        `SELECT d.wording, d.status, d.revision FROM discoveries d JOIN journeys j ON j.id = d.journey_id WHERE d.id = $1 AND j.account_id = $2`,
        [req.params.id, req.accountId],
      );
      if (!own.rows[0]) return reply.code(404).send({ error: "not_found" });
      return reply.code(409).send({ error: "revision_conflict", current: own.rows[0] });
    },
  );

  // Only confirmed or revised wording may feed summaries. Proposed and rejected never do.
  app.get("/summary-inputs", { preHandler: auth }, async (req) => {
    const { rows } = await db.query(
      `SELECT d.id, d.wording, d.type, d.status, d.revision, m.chapter
       FROM discoveries d JOIN journeys j ON j.id = d.journey_id JOIN messages m ON m.id = d.source_message_id
       WHERE j.account_id = $1 AND d.status IN ('confirmed','revised') ORDER BY d.created_at, d.id`,
      [req.accountId],
    );
    return { discoveries: rows };
  });
}
