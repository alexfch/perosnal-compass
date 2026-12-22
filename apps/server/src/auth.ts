import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Db } from "./db.js";
import type { Mailer } from "./mailer.js";

declare module "fastify" {
  interface FastifyRequest {
    accountId?: string;
    sessionHash?: string;
  }
}

export interface AuthOptions {
  db: Db;
  mailer: Mailer;
  /** Where the client opens the emailed link, for example http://localhost:5173/signin */
  appUrl: string;
  /** Fixed account for store review. Both values must be set or the route stays off. */
  reviewer?: { email: string; code: string };
}

const LINK_MINUTES = 15;
const SESSION_DAYS = 30;
const MAX_LINKS_PER_WINDOW = 5;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const secret = () => randomBytes(32).toString("base64url");
const normaliseEmail = (e: string) => e.trim().toLowerCase();

function safeEqual(a: string, b: string): boolean {
  // Compare fixed-length digests so the length of the real code never leaks.
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

async function startSession(db: Db, accountId: string): Promise<string> {
  const token = secret();
  await db.query(
    `INSERT INTO sessions (token_hash, account_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), accountId, SESSION_DAYS],
  );
  return token;
}

/** Fastify preHandler: resolves the bearer token to an account, or answers 401. */
export function requireAccount(db: Db) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (token) {
      const hash = sha256(token);
      const { rows } = await db.query<{ account_id: string }>(
        `SELECT account_id FROM sessions WHERE token_hash = $1 AND expires_at > now()`,
        [hash],
      );
      if (rows[0]) {
        req.accountId = rows[0].account_id;
        req.sessionHash = hash;
        return;
      }
    }
    return reply.code(401).send({ error: "not_signed_in" });
  };
}

const emailBody = {
  type: "object",
  required: ["email"],
  additionalProperties: false,
  properties: { email: { type: "string", minLength: 3, maxLength: 254 } },
} as const;

export function registerAuthRoutes(app: FastifyInstance, opts: AuthOptions): void {
  const { db, mailer, appUrl, reviewer } = opts;

  // Invite-only: only existing accounts get a link, but the answer never says which.
  app.post<{ Body: { email: string } }>("/auth/request-link", { schema: { body: emailBody } }, async (req, reply) => {
    const email = normaliseEmail(req.body.email);
    const { rows } = await db.query<{ id: string }>(`SELECT id FROM accounts WHERE email = $1`, [email]);
    const account = rows[0];
    if (account) {
      const recent = await db.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM login_tokens
         WHERE account_id = $1 AND created_at > now() - make_interval(mins => $2)`,
        [account.id, LINK_MINUTES],
      );
      if ((recent.rows[0]?.n ?? 0) < MAX_LINKS_PER_WINDOW) {
        const token = secret();
        await db.query(
          `INSERT INTO login_tokens (token_hash, account_id, expires_at)
           VALUES ($1, $2, now() + make_interval(mins => $3))`,
          [sha256(token), account.id, LINK_MINUTES],
        );
        // Not awaited: a slow or failing mail server must not reveal whether the address is invited.
        void mailer.sendSignInLink(email, `${appUrl}?token=${token}`).catch((err) => req.log.error({ err: err instanceof Error ? err.message : "mail_failed" }, "sign-in mail failed"));
      }
    }
    return reply.code(202).send({ ok: true });
  });

  // A link works once. The UPDATE is the check, so two taps cannot both succeed.
  app.post<{ Body: { token: string } }>(
    "/auth/verify",
    { schema: { body: { type: "object", required: ["token"], additionalProperties: false, properties: { token: { type: "string", minLength: 10, maxLength: 200 } } } } },
    async (req, reply) => {
      const { rows } = await db.query<{ account_id: string }>(
        `UPDATE login_tokens SET used_at = now()
         WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
         RETURNING account_id`,
        [sha256(req.body.token)],
      );
      const row = rows[0];
      if (!row) return reply.code(401).send({ error: "link_invalid_or_used" });
      return { sessionToken: await startSession(db, row.account_id) };
    },
  );

  if (reviewer) {
    const reviewerEmail = normaliseEmail(reviewer.email);
    app.post<{ Body: { email: string; code: string } }>(
      "/auth/reviewer",
      {
        schema: {
          body: {
            type: "object",
            required: ["email", "code"],
            additionalProperties: false,
            properties: { email: { type: "string", maxLength: 254 }, code: { type: "string", maxLength: 200 } },
          },
        },
      },
      async (req, reply) => {
        const emailOk = safeEqual(normaliseEmail(req.body.email), reviewerEmail);
        const codeOk = safeEqual(req.body.code, reviewer.code);
        if (!(emailOk && codeOk)) return reply.code(401).send({ error: "invalid_reviewer_credentials" });
        const { rows } = await db.query<{ id: string }>(`SELECT id FROM accounts WHERE email = $1 AND role = 'reviewer'`, [reviewerEmail]);
        const account = rows[0];
        if (!account) return reply.code(401).send({ error: "invalid_reviewer_credentials" });
        return { sessionToken: await startSession(db, account.id) };
      },
    );
  }

  app.post("/auth/sign-out", { preHandler: requireAccount(db) }, async (req, reply) => {
    await db.query(`DELETE FROM sessions WHERE token_hash = $1`, [req.sessionHash]);
    return reply.code(204).send();
  });
}
