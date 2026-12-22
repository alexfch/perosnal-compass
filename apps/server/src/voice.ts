import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "./auth.js";
import type { Db } from "./db.js";

export interface TranscriptionAdapter {
  /** Read the audio file and return what was said. The caller deletes the file. */
  transcribe(path: string): Promise<string>;
}

const run = promisify(execFile);
const SCRIPT = fileURLToPath(new URL("../transcribe.py", import.meta.url));

/** faster-whisper on this machine. The audio never leaves it. */
export class WhisperAdapter implements TranscriptionAdapter {
  constructor(private readonly opts: { model: string; python?: string; script?: string; timeoutMs?: number }) {}
  async transcribe(path: string): Promise<string> {
    const { stdout } = await run(this.opts.python ?? "python3", [this.opts.script ?? SCRIPT, this.opts.model, path], { timeout: this.opts.timeoutMs ?? 120_000, maxBuffer: 1_000_000 });
    return stdout.trim();
  }
}

const TYPES: Record<string, string> = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg", "audio/wav": "wav", "audio/aac": "aac" };
export const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

/**
 * Stop uploads one recording and gets text back. Nothing is stored: the client appends the text to the
 * draft, and only Send submits it. The audio file is removed on every path (BUILD.md §6).
 */
export function registerVoiceRoutes(app: FastifyInstance, db: Db, adapter: TranscriptionAdapter | undefined, tempRoot = tmpdir()): void {
  app.addContentTypeParser(/^audio\//, { parseAs: "buffer", bodyLimit: MAX_AUDIO_BYTES }, (_req, body, done) => done(null, body));

  app.post("/transcriptions", { preHandler: requireAccount(db), bodyLimit: MAX_AUDIO_BYTES }, async (req, reply) => {
    if (!adapter) return reply.code(503).send({ error: "voice_unavailable" });
    const ext = TYPES[(req.headers["content-type"] ?? "").split(";")[0]!.trim()];
    if (!ext || !Buffer.isBuffer(req.body) || !req.body.length) return reply.code(400).send({ error: "unsupported_audio" });
    const dir = await mkdtemp(join(tempRoot, "compass-audio-"));
    let text: string | null = null;
    try {
      const file = join(dir, `recording.${ext}`);
      await writeFile(file, req.body, { mode: 0o600 });
      text = await adapter.transcribe(file);
    } catch (err) {
      req.log.error({ err: err instanceof Error ? err.name : "transcription_failed" }, "transcription failed");
    } finally {
      await rm(dir, { recursive: true, force: true }); // gone before any answer leaves the server
    }
    return text === null ? reply.code(502).send({ error: "transcription_failed" }) : { text };
  });
}
