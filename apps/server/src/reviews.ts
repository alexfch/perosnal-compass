import type { FastifyInstance, FastifyReply } from "fastify";
import { CHAPTERS } from "@compass/shared";
import { requireAccount } from "./auth.js";
import type { Db } from "./db.js";
import type { ReviewSections } from "./generator.js";
import { journeyFor } from "./workspace.js";

type Row = { id: string; revision: number; status: string; sections: ReviewSections; source_fingerprint: string; version: number; confirmed_at: string | null };
const IDS = CHAPTERS.map((c) => c.id);

interface Kept { id: string; revision: number; wording: string; chapter: string }

/** Only confirmed or revised wording may enter a review. */
async function keptDiscoveries(db: Db, journeyId: string): Promise<Kept[]> {
  const { rows } = await db.query<Kept>(
    `SELECT d.id, d.revision, d.wording, m.chapter FROM discoveries d JOIN messages m ON m.id = d.source_message_id
     WHERE d.journey_id = $1 AND d.status IN ('confirmed','revised') ORDER BY d.created_at, d.id`,
    [journeyId],
  );
  return rows;
}
const fp = (items: Kept[]) => items.map((k) => `${k.id}:${k.revision}`).sort().join("|");

function buildSections(kept: Kept[], previous?: ReviewSections): ReviewSections {
  const out = {} as ReviewSections;
  for (const id of IDS) {
    const mine = kept.filter((k) => k.chapter === id);
    const fingerprint = fp(mine);
    // A chapter whose kept wording did not change keeps the person's own edits.
    out[id] = previous?.[id] && previous[id].fingerprint === fingerprint ? previous[id] : { text: mine.map((k) => k.wording).join("\n\n"), edited: false, fingerprint };
  }
  return out;
}

export async function currentReview(db: Db, journeyId: string): Promise<Row | null> {
  const { rows } = await db.query<Row>(`SELECT id, revision, status, sections, source_fingerprint, version, confirmed_at FROM reviews WHERE journey_id = $1 ORDER BY revision DESC LIMIT 1`, [journeyId]);
  return rows[0] ?? null;
}

/** Called after any discovery change. A confirmed review whose source moved is marked out of date and its unfinished jobs are dropped. */
export async function markReviewOutOfDate(db: Db, journeyId: string): Promise<void> {
  const r = await currentReview(db, journeyId);
  if (!r || r.status !== "confirmed") return;
  if (r.source_fingerprint === fp(await keptDiscoveries(db, journeyId))) return;
  await db.transaction(async (tx) => {
    await tx.query(`UPDATE reviews SET status = 'out_of_date' WHERE id = $1`, [r.id]);
    await tx.query(`UPDATE journeys SET status = 'review_pending', version = version + 1 WHERE id = $1 AND status = 'review_confirmed'`, [journeyId]);
    await tx.query(`UPDATE generation_jobs SET status = 'discarded', finished_at = now() WHERE review_id = $1 AND status IN ('running','failed')`, [r.id]);
  });
}

const view = (r: Row, stale: boolean) => ({
  id: r.id,
  revision: r.revision,
  status: r.status,
  version: r.version,
  confirmedAt: r.confirmed_at,
  sourceChanged: stale,
  narrative: IDS.map((id) => r.sections[id]?.text).filter(Boolean).join("\n\n"),
  sections: CHAPTERS.map((c) => ({ chapter: c.id, name: c.name, text: r.sections[c.id]?.text ?? "", edited: r.sections[c.id]?.edited ?? false })),
});

export function registerReviewRoutes(app: FastifyInstance, db: Db): void {
  const auth = requireAccount(db);
  const stale = (reply: FastifyReply) => reply.code(409).send({ error: "version_conflict" });
  const needsReview = async (accountId: string, reply: FastifyReply) => {
    const j = await journeyFor(db, accountId);
    if (j.status !== "review_pending" && j.status !== "review_confirmed") {
      reply.code(409).send({ error: "review_not_available", status: j.status });
      return null;
    }
    return j;
  };

  // Create the first revision from kept wording. Calling it again returns the same review.
  app.post("/review/start", { preHandler: auth }, async (req, reply) => {
    const j = await needsReview(req.accountId!, reply);
    if (!j) return;
    const existing = await currentReview(db, j.id);
    if (existing) return view(existing, existing.source_fingerprint !== fp(await keptDiscoveries(db, j.id)));
    const kept = await keptDiscoveries(db, j.id);
    const { rows } = await db.query<Row>(
      `INSERT INTO reviews (journey_id, revision, sections, source_fingerprint) VALUES ($1, 1, $2, $3)
       ON CONFLICT (journey_id, revision) DO NOTHING RETURNING id, revision, status, sections, source_fingerprint, version, confirmed_at`,
      [j.id, JSON.stringify(buildSections(kept)), fp(kept)],
    );
    return reply.code(201).send(view(rows[0] ?? (await currentReview(db, j.id))!, false));
  });

  app.get("/review", { preHandler: auth }, async (req, reply) => {
    const j = await journeyFor(db, req.accountId!);
    const r = await currentReview(db, j.id);
    if (!r) return reply.code(404).send({ error: "no_review" });
    return view(r, r.status !== "superseded" && r.source_fingerprint !== fp(await keptDiscoveries(db, j.id)));
  });

  // Clarify one passage. This edits the review text only; the underlying discovery stays as it is.
  app.put<{ Params: { chapter: string }; Body: { expectedVersion: number; text: string } }>(
    "/review/passages/:chapter",
    {
      preHandler: auth,
      schema: {
        params: { type: "object", required: ["chapter"], properties: { chapter: { type: "string", enum: IDS } } },
        body: { type: "object", required: ["expectedVersion", "text"], additionalProperties: false, properties: { expectedVersion: { type: "integer", minimum: 1 }, text: { type: "string", maxLength: 20000 } } },
      },
    },
    async (req, reply) => {
      const j = await needsReview(req.accountId!, reply);
      if (!j) return;
      const r = await currentReview(db, j.id);
      if (!r) return reply.code(404).send({ error: "no_review" });
      if (r.status !== "draft") return reply.code(409).send({ error: "review_not_editable", status: r.status });
      const chapter = req.params.chapter as keyof ReviewSections;
      const next = { ...r.sections, [chapter]: { ...r.sections[chapter], text: req.body.text, edited: true } };
      const { rows } = await db.query<{ version: number }>(
        `UPDATE reviews SET sections = $3, version = version + 1 WHERE id = $1 AND version = $2 AND status = 'draft' RETURNING version`,
        [r.id, req.body.expectedVersion, JSON.stringify(next)],
      );
      return rows[0] ? { version: rows[0].version } : stale(reply);
    },
  );

  // Confirm needs the current version, a review that still matches what was kept, and an explicit call.
  app.post<{ Body: { expectedVersion: number } }>(
    "/review/confirm",
    { preHandler: auth, schema: { body: { type: "object", required: ["expectedVersion"], additionalProperties: false, properties: { expectedVersion: { type: "integer", minimum: 1 } } } } },
    async (req, reply) => {
      const j = await needsReview(req.accountId!, reply);
      if (!j) return;
      const r = await currentReview(db, j.id);
      if (!r) return reply.code(404).send({ error: "no_review" });
      if (r.status !== "draft") return reply.code(409).send({ error: "review_not_editable", status: r.status });
      if (r.source_fingerprint !== fp(await keptDiscoveries(db, j.id))) return reply.code(409).send({ error: "review_out_of_date" });
      const out = await db.transaction(async (tx) => {
        const done = await tx.query(`UPDATE reviews SET status = 'confirmed', confirmed_at = now(), version = version + 1 WHERE id = $1 AND version = $2 AND status = 'draft' RETURNING version`, [r.id, req.body.expectedVersion]);
        if (!done.rows[0]) return null;
        await tx.query(`UPDATE journeys SET status = 'review_confirmed', version = version + 1 WHERE id = $1`, [j.id]);
        return (done.rows[0] as { version: number }).version;
      });
      return out ? { version: out, status: "confirmed" } : stale(reply);
    },
  );

  // New revision from today's kept wording. Passages whose source did not change keep the person's edits.
  app.post("/review/refresh", { preHandler: auth }, async (req, reply) => {
    const j = await needsReview(req.accountId!, reply);
    if (!j) return;
    const r = await currentReview(db, j.id);
    if (!r) return reply.code(404).send({ error: "no_review" });
    const kept = await keptDiscoveries(db, j.id);
    if (r.source_fingerprint === fp(kept)) return reply.code(409).send({ error: "review_is_current" });
    const made = await db.transaction(async (tx) => {
      await tx.query(`UPDATE reviews SET status = 'superseded' WHERE id = $1`, [r.id]);
      await tx.query(`UPDATE journeys SET status = 'review_pending', version = version + 1 WHERE id = $1 AND status = 'review_confirmed'`, [j.id]);
      await tx.query(`UPDATE generation_jobs SET status = 'discarded', finished_at = now() WHERE review_id = $1 AND status IN ('running','failed')`, [r.id]);
      return tx.query<Row>(
        `INSERT INTO reviews (journey_id, revision, sections, source_fingerprint) VALUES ($1, $2, $3, $4)
         RETURNING id, revision, status, sections, source_fingerprint, version, confirmed_at`,
        [j.id, r.revision + 1, JSON.stringify(buildSections(kept, r.sections)), fp(kept)],
      );
    });
    return reply.code(201).send(view(made.rows[0]!, false));
  });
}
