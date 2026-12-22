import type { DiscoveryType } from "@compass/shared";
import { CHAPTER_PURPOSE, COMPASS_SYSTEM_PROMPT } from "./prompt.js";
import type { ReflectionAdapter, ReflectionInput, ReflectionOutput } from "./reflection.js";

const DISCOVERY_TYPES: DiscoveryType[] = ["strength", "interest", "value", "need", "belief", "boundary"];

// Ollama constrains the model's output to this shape, which small models need.
const FORMAT = {
  type: "object",
  properties: {
    reply: { type: "string" },
    candidates: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        properties: { wording: { type: "string" }, type: { type: "string", enum: DISCOVERY_TYPES } },
        required: ["wording", "type"],
      },
    },
  },
  required: ["reply", "candidates"],
} as const;

const OUTPUT_RULES = `Answer as JSON with two fields.
"reply": the conversational reply to the person, as described above, and nothing else.
"candidates": zero or one short tentative interpretations of what the person meant, in their own words where possible. Put exact quotes of the person in double quotes. Leave it empty when nothing is worth proposing. The person decides whether it is true.`;

export interface OllamaOptions {
  model: string;
  baseUrl?: string;
  timeoutMs?: number;
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
}

const norm = (s: string) => s.toLowerCase().replace(/[“”"‘’']/g, "'").replace(/\s+/g, " ").trim();
// Trailing punctuation inside a quote is ignored: models often move the full stop.
const quotesIn = (s: string) => [...s.matchAll(/[“"]([^”"]{3,})[”"]/g)].map((m) => m[1]!.replace(/[.,!?;:\s]+$/, ""));

/** Talks to a local or rented Ollama. Config: OLLAMA_MODEL, optional OLLAMA_URL. */
export class OllamaReflectionAdapter implements ReflectionAdapter {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly opts: OllamaOptions) {
    this.baseUrl = opts.baseUrl ?? "http://localhost:11434";
    this.timeoutMs = opts.timeoutMs ?? 90_000;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  /** One retry when the model returns something unusable. Then the caller leaves the reflection pending. */
  async reflect(input: ReflectionInput): Promise<ReflectionOutput> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return this.validate(await this.call(input), input);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  }

  private async call(input: ReflectionInput): Promise<unknown> {
    const res = await this.fetchImpl(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(this.timeoutMs),
      body: JSON.stringify({
        model: this.opts.model,
        stream: false,
        think: false,
        format: FORMAT,
        options: { temperature: 0.7, num_predict: 500 },
        messages: [
          { role: "system", content: `${COMPASS_SYSTEM_PROMPT}\n\n${buildContext(input)}\n\n${OUTPUT_RULES}` },
          { role: "user", content: input.answer },
        ],
      }),
    });
    if (!res.ok) throw new Error(`ollama_http_${res.status}`);
    const data = (await res.json()) as { message?: { content?: string } };
    return JSON.parse(data.message?.content ?? "");
  }

  private validate(raw: unknown, input: ReflectionInput): ReflectionOutput {
    const o = raw as { reply?: unknown; candidates?: unknown };
    if (typeof o?.reply !== "string" || !o.reply.trim()) throw new Error("empty_reply");
    const reply = o.reply.trim();
    const spoken = norm([input.answer, ...input.recentAnswers].join(" "));

    // A quotation must match something the person actually said. Otherwise the model made it up.
    if (quotesIn(reply).some((q) => !spoken.includes(norm(q)))) throw new Error("reply_quotes_unsupported_text");

    const candidates: ReflectionOutput["candidates"] = [];
    for (const c of Array.isArray(o.candidates) ? o.candidates : []) {
      const w = (c as { wording?: unknown }).wording;
      const t = (c as { type?: unknown }).type;
      if (typeof w !== "string" || !w.trim() || !DISCOVERY_TYPES.includes(t as DiscoveryType)) continue;
      if (quotesIn(w).some((q) => !spoken.includes(norm(q)))) continue;
      candidates.push({ wording: w.trim().slice(0, 500), type: t as DiscoveryType });
    }
    return { reply, candidates: candidates.slice(0, 1) };
  }
}

function buildContext(input: ReflectionInput): string {
  const lines = [`Current chapter: ${CHAPTER_PURPOSE[input.chapter] ?? input.chapter}`];
  if (input.recentAnswers.length) lines.push("Earlier answers from this person, newest first:", ...input.recentAnswers.map((a) => `- ${a.slice(0, 600)}`));
  if (input.previous?.length) {
    lines.push("What you already replied, newest first. Do not repeat a question you asked before:", ...input.previous.slice(0, 3).map((t) => `- ${t.reply.slice(0, 400)}${t.skipped ? " (The person chose to skip this. Leave the subject.)" : ""}`));
  }
  if (input.corrections.length) {
    lines.push(
      "Corrections on record. Do not repeat or build on this wording:",
      ...input.corrections.map((c) => `- ${c.status === "rejected" ? "Rejected by the person" : "Corrected by the person"}: ${c.wording.slice(0, 300)}`),
    );
  }
  return `Context for this turn:\n${lines.join("\n")}`;
}
