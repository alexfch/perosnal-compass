import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OllamaReflectionAdapter } from "./ollama.js";
import { COMPASS_SYSTEM_PROMPT } from "./prompt.js";
import type { ReflectionInput } from "./reflection.js";

const input: ReflectionInput = {
  chapter: "personal-dna",
  answer: "I stopped going because I hated the teacher. I still make prints at home.",
  recentAnswers: ["I like being trusted with hard decisions at work."],
  corrections: [{ wording: "You gave up the class for a busy month", status: "rejected" }],
};

/** A fake Ollama that answers with each content string in turn and records the requests. */
function fakeOllama(...contents: string[]) {
  const requests: { url: string; body: any }[] = [];
  const fetchImpl = (async (url: string, init: { body: string }) => {
    requests.push({ url, body: JSON.parse(init.body) });
    const content = contents[Math.min(requests.length - 1, contents.length - 1)]!;
    return new Response(JSON.stringify({ message: { content } }), { status: 200 });
  }) as unknown as typeof fetch;
  return { fetchImpl, requests };
}
const ok = (reply: string, candidates: object[] = []) => JSON.stringify({ reply, candidates });

describe("OllamaReflectionAdapter", () => {
  it("sends the design prompt, the chapter, earlier answers and corrections", async () => {
    const { fetchImpl, requests } = fakeOllama(ok("You still make prints at home."));
    await new OllamaReflectionAdapter({ model: "m", fetchImpl }).reflect(input);
    const body = requests[0]!.body;
    expect(requests[0]!.url).toBe("http://localhost:11434/api/chat");
    expect(body).toMatchObject({ model: "m", stream: false, think: false });
    expect(body.format.required).toEqual(["reply", "candidates"]);
    const system = body.messages[0].content as string;
    expect(system).toContain("You are Compass");
    expect(system).toContain("Personal DNA");
    expect(system).toContain("I like being trusted");
    expect(system).toContain("Rejected by the person: You gave up the class");
    expect(body.messages[1]).toEqual({ role: "user", content: input.answer });
  });

  it("returns the reply and a validated candidate", async () => {
    const { fetchImpl } = fakeOllama(ok("You left a teacher you didn’t enjoy.", [{ wording: "You kept making prints at home", type: "interest" }]));
    const out = await new OllamaReflectionAdapter({ model: "m", fetchImpl }).reflect(input);
    expect(out.reply).toBe("You left a teacher you didn’t enjoy.");
    expect(out.candidates).toEqual([{ wording: "You kept making prints at home", type: "interest" }]);
  });

  it("drops a candidate that quotes words the person never said, and bad types", async () => {
    const { fetchImpl } = fakeOllama(
      ok("Okay.", [
        { wording: "She said “I put myself last”", type: "belief" },
        { wording: "Makes prints", type: "hobby" },
        { wording: "In your words: “I still make prints at home”", type: "interest" },
      ]),
    );
    const out = await new OllamaReflectionAdapter({ model: "m", fetchImpl }).reflect(input);
    expect(out.candidates.map((c) => c.type)).toEqual(["interest"]);
  });

  it("retries once when the reply quotes invented text, then succeeds", async () => {
    const { fetchImpl, requests } = fakeOllama(ok("You said “I always put myself last.”"), ok("You still make prints at home."));
    const out = await new OllamaReflectionAdapter({ model: "m", fetchImpl }).reflect(input);
    expect(requests).toHaveLength(2);
    expect(out.reply).toBe("You still make prints at home.");
  });

  it("accepts a real quote even when the full stop moved", async () => {
    const { fetchImpl } = fakeOllama(ok("“I still make prints at home.” That is worth keeping."));
    expect((await new OllamaReflectionAdapter({ model: "m", fetchImpl }).reflect(input)).reply).toContain("worth keeping");
  });

  it("retries on malformed JSON and throws after two bad attempts", async () => {
    const { fetchImpl, requests } = fakeOllama("not json", ok(""));
    await expect(new OllamaReflectionAdapter({ model: "m", fetchImpl }).reflect(input)).rejects.toThrow();
    expect(requests).toHaveLength(2);
  });

  it("throws on an HTTP error so the reflection stays pending", async () => {
    const fetchImpl = (async () => new Response("down", { status: 503 })) as unknown as typeof fetch;
    await expect(new OllamaReflectionAdapter({ model: "m", fetchImpl }).reflect(input)).rejects.toThrow("ollama_http_503");
  });
});

describe("system prompt", () => {
  it("matches reference/08 section 3 exactly", () => {
    const doc = readFileSync(new URL("../../../reference/08_Conversation_Design.md", import.meta.url), "utf8");
    expect(COMPASS_SYSTEM_PROMPT).toBe(doc.split("~~~text")[1]!.split("~~~")[0]!.trim());
  });
});
