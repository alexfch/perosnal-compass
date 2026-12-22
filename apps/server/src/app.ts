import Fastify, { type FastifyInstance } from "fastify";
import type { HealthResponse } from "@compass/shared";
import { registerAuthRoutes, type AuthOptions } from "./auth.js";
import type { Db } from "./db.js";
import { registerChapterRoutes } from "./chapters.js";
import { registerDocumentRoutes } from "./documents.js";
import { FixtureDocumentGenerator, type DocumentGenerator } from "./generator.js";
import { registerReviewRoutes } from "./reviews.js";
import { registerConversationRoutes } from "./conversation.js";
import { FixtureReflectionAdapter, type ReflectionAdapter } from "./reflection.js";
import { registerWorkspaceRoutes } from "./workspace.js";

export interface AppDeps {
  db: Db;
  mailer: AuthOptions["mailer"];
  appUrl: string;
  reviewer?: AuthOptions["reviewer"];
  /** Defaults to the fixture adapter until a model is chosen. */
  reflection?: ReflectionAdapter;
  /** Defaults to the fixture generator until a model is chosen. */
  documents?: DocumentGenerator;
}

export function buildApp(deps?: AppDeps): FastifyInstance {
  // Never log request bodies: they hold personal stories (BUILD.md §6).
  const app = Fastify({ logger: { level: process.env.VITEST ? "silent" : "info", redact: ["req.headers.authorization"] } });

  // The native apps load from capacitor://localhost (iOS) and https://localhost (Android); the web dev server is :5173.
  // Bearer tokens are not cookies, so these origins gain nothing a script on them could not already do with a token.
  const allowed = new Set(["capacitor://localhost", "http://localhost", "https://localhost", "http://localhost:5173", ...(process.env.CORS_ORIGINS ?? "").split(",").filter(Boolean)]);
  app.addHook("onRequest", async (req, reply) => {
    const origin = req.headers.origin;
    if (!origin || !allowed.has(origin)) return;
    reply.header("access-control-allow-origin", origin).header("vary", "Origin");
    if (req.method === "OPTIONS") {
      return reply
        .header("access-control-allow-methods", "GET,POST,PUT,OPTIONS")
        .header("access-control-allow-headers", "authorization,content-type")
        .header("access-control-max-age", "600")
        .code(204)
        .send();
    }
  });

  app.get("/health", async (): Promise<HealthResponse> => ({
    ok: true,
    service: "mycompass-server",
    version: "0.0.1",
  }));

  if (deps) {
    registerAuthRoutes(app, deps);
    const adapter = deps.reflection ?? new FixtureReflectionAdapter();
    registerWorkspaceRoutes(app, deps.db, adapter);
    registerConversationRoutes(app, deps.db);
    registerChapterRoutes(app, deps.db);
    registerReviewRoutes(app, deps.db);
    registerDocumentRoutes(app, deps.db, deps.documents ?? new FixtureDocumentGenerator());
  }

  return app;
}
