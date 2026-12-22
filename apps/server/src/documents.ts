import type { FastifyInstance, FastifyReply } from "fastify";
import { ARTIFACTS } from "@compass/shared";
import { requireAccount } from "./auth.js";
import type { Db } from "./db.js";
import type { DocumentGenerator } from "./generator.js";
import { currentReview } from "./reviews.js";
import { journeyFor } from "./workspace.js";

interface Job { id: string; review_id: string; status: string; attempts: number; error: string | null }

const jobView = (j: Job) => ({ id: j.id, status: j.status, attempts: j.attempts, error: j.error });

export function registerDocumentRoutes(app: FastifyInstance, db: Db, generator: DocumentGenerator): void {
  const auth = requireAccount(db);

  /** Run the generator and publish all three documents together, only if this review is still the current confirmed one. */
  async function run(job: Job, journeyId: string): Promise<Job> {
    const review = await db.query<{ sections: never }>(`SELECT sections FROM reviews WHERE id = $1`, [job.review_id]);
    try {
      const docs = await generator.generate(review.rows[0]!.sections);
      const published = await db.transaction(async (tx) => {
        const still = await tx.query(`SELECT 1 FROM reviews r WHERE r.id = $1 AND r.status = 'confirmed' AND r.revision = (SELECT max(revision) FROM reviews WHERE journey_id = $2)`, [job.review_id, journeyId]);
        const open = await tx.query(`SELECT 1 FROM generation_jobs WHERE id = $1 AND status = 'running'`, [job.id]);
        if (!still.rows[0] || !open.rows[0]) return false; // source moved or job was discarded: never overwrite newer work
        for (const a of ARTIFACTS) await tx.query(`INSERT INTO documents (job_id, journey_id, type, content) VALUES ($1, $2, $3, $4)`, [job.id, journeyId, a.id, docs[a.id]]);
        await tx.query(`UPDATE generation_jobs SET status = 'succeeded', finished_at = now(), error = NULL WHERE id = $1`, [job.id]);
        return true;
      });
      if (!published) await db.query(`UPDATE generation_jobs SET status = 'discarded', finished_at = now() WHERE id = $1 AND status = 'running'`, [job.id]);
    } catch (err) {
      // Keep the review and edits. Record only the error name, never the person's text.
      await db.query(`UPDATE generation_jobs SET status = 'failed', finished_at = now(), error = $2 WHERE id = $1 AND status = 'running'`, [job.id, err instanceof Error ? err.name : "generation_failed"]);
    }
    return (await db.query<Job>(`SELECT id, review_id, status, attempts, error FROM generation_jobs WHERE id = $1`, [job.id])).rows[0]!;
  }

  const notCurrent = (reply: FastifyReply) => reply.code(409).send({ error: "review_not_current" });

  // Create the job for the exact confirmed revision. A second tap returns the same job.
  app.post<{ Body: { reviewId: string; reviewRevision: number } }>(
    "/documents/generate",
    {
      preHandler: auth,
      schema: { body: { type: "object", required: ["reviewId", "reviewRevision"], additionalProperties: false, properties: { reviewId: { type: "string", format: "uuid" }, reviewRevision: { type: "integer", minimum: 1 } } } },
    },
    async (req, reply) => {
      const j = await journeyFor(db, req.accountId!);
      const r = await currentReview(db, j.id);
      if (!r || r.id !== req.body.reviewId || r.revision !== req.body.reviewRevision || r.status !== "confirmed") return notCurrent(reply);
      const key = `${j.id}:${r.id}`;
      const made = await db.query<Job>(
        `INSERT INTO generation_jobs (journey_id, review_id, job_key) VALUES ($1, $2, $3) ON CONFLICT (job_key) DO NOTHING RETURNING id, review_id, status, attempts, error`,
        [j.id, r.id, key],
      );
      if (made.rows[0]) return reply.code(201).send(jobView(await run(made.rows[0], j.id)));
      const existing = await db.query<Job>(`SELECT id, review_id, status, attempts, error FROM generation_jobs WHERE job_key = $1`, [key]);
      return jobView(existing.rows[0]!);
    },
  );

  // Retry a failed job without repeating the journey. Only while its review is still current.
  app.post<{ Params: { id: string } }>(
    "/documents/jobs/:id/retry",
    { preHandler: auth, schema: { params: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } } } },
    async (req, reply) => {
      const j = await journeyFor(db, req.accountId!);
      const found = await db.query<Job>(`SELECT id, review_id, status, attempts, error FROM generation_jobs WHERE id = $1 AND journey_id = $2`, [req.params.id, j.id]);
      const job = found.rows[0];
      if (!job) return reply.code(404).send({ error: "not_found" });
      if (job.status !== "failed") return reply.code(409).send({ error: "job_not_failed", status: job.status });
      const r = await currentReview(db, j.id);
      if (!r || r.id !== job.review_id || r.status !== "confirmed") return notCurrent(reply);
      const claimed = await db.query<Job>(`UPDATE generation_jobs SET status = 'running', attempts = attempts + 1, error = NULL WHERE id = $1 AND status = 'failed' RETURNING id, review_id, status, attempts, error`, [job.id]);
      if (!claimed.rows[0]) return reply.code(409).send({ error: "job_not_failed" }); // a double tap lost the race
      return jobView(await run(claimed.rows[0], j.id));
    },
  );

  app.get("/documents", { preHandler: auth }, async (req) => {
    const j = await journeyFor(db, req.accountId!);
    const jobs = await db.query<Job>(`SELECT id, review_id, status, attempts, error FROM generation_jobs WHERE journey_id = $1 ORDER BY created_at DESC LIMIT 1`, [j.id]);
    const ok = await db.query<{ id: string; review_id: string }>(`SELECT id, review_id FROM generation_jobs WHERE journey_id = $1 AND status = 'succeeded' ORDER BY created_at DESC LIMIT 1`, [j.id]);
    const set = ok.rows[0];
    const docs = set ? await db.query<{ id: string; type: string; content: string }>(`SELECT id, type, content FROM documents WHERE job_id = $1`, [set.id]) : { rows: [] };
    const r = set ? await db.query<{ status: string }>(`SELECT status FROM reviews WHERE id = $1`, [set.review_id]) : { rows: [] };
    return {
      latestJob: jobs.rows[0] ? jobView(jobs.rows[0]) : null,
      // A set made from an older confirmation stays readable but is marked out of date. Downloaded files cannot update.
      outOfDate: set ? r.rows[0]?.status !== "confirmed" : false,
      documents: ARTIFACTS.map((a) => docs.rows.find((d) => d.type === a.id)).filter(Boolean),
    };
  });
}
