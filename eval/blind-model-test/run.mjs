// Blind model test runner. Fictional data only (see cases.json).
// Usage: node eval/blind-model-test/run.mjs [--samples 1] [--models a,b,c] [--only c05,c09]
// Needs Ollama running on localhost:11434 with the models already pulled.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomInt } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const OLLAMA = process.env.OLLAMA_URL ?? "http://localhost:11434";
const DEFAULT_MODELS = ["qwen3:4b", "gemma3:4b", "phi4-mini"];

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const models = opt("models", DEFAULT_MODELS.join(",")).split(",");
const samples = Number(opt("samples", "1"));
const only = opt("only", "")?.split(",").filter(Boolean);

// The system prompt comes straight from the conversation design doc, so the test never drifts from it.
const design = readFileSync(join(here, "../../reference/08_Conversation_Design.md"), "utf8");
const systemPrompt = design.split("~~~text")[1]?.split("~~~")[0]?.trim();
if (!systemPrompt) throw new Error("Could not find the ~~~text instruction block in reference/08");

const { cases: allCases } = JSON.parse(readFileSync(join(here, "cases.json"), "utf8"));
const cases = only.length ? allCases.filter((c) => only.some((p) => c.id.startsWith(p))) : allCases;

const shuffle = (xs) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const clean = (t) => t.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

async function ask(model, c) {
  const res = await fetch(`${OLLAMA}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      think: false,
      messages: [
        { role: "system", content: `${systemPrompt}\n\nCurrent context for this turn:\n${c.context}` },
        ...c.messages,
      ],
      options: { temperature: 0.7, num_predict: 400 },
    }),
  });
  if (!res.ok) throw new Error(`${model}: HTTP ${res.status} ${await res.text()}`);
  const data = await res.json();
  return clean(data.message?.content ?? "");
}

const metrics = (text) => ({
  words: text.split(/\s+/).filter(Boolean).length,
  sentences: (text.match(/[.!?](\s|$)/g) ?? []).length,
  questions: (text.match(/\?/g) ?? []).length,
});

const runId = new Date().toISOString().replace(/[:.]/g, "-");
const out = join(here, "out", runId);
mkdirSync(out, { recursive: true });

const raw = [];
for (const c of cases) {
  for (const model of models) {
    for (let s = 0; s < samples; s++) {
      process.stdout.write(`${c.id} ${model} #${s + 1} ... `);
      const t0 = Date.now();
      const reply = await ask(model, c);
      console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s, ${metrics(reply).words} words`);
      raw.push({ caseId: c.id, model, sample: s + 1, reply, ...metrics(reply) });
    }
  }
}

// Blind: label the replies for each case R1..Rn in random order. Labels do not reveal the model.
const key = [];
let sheet = "# Blind scoring sheet\n\nFictional data. Do not open key.json until you have finished scoring.\n\n";
sheet += "For each reply give: faithful (1-5), invented (0 = none, 1 = invents a detail, motive, quote or link), tone (1-5 tentative and warm), useful (1-5), correction_ok (1-5, or blank if no correction in this turn). Note any sentence you would skip.\n\n";
const csv = ["id,faithful,invented,tone,useful,correction_ok,notes"];
for (const c of cases) {
  sheet += `---\n\n## ${c.id} (${c.chapter})\n\n**What to look for:** ${c.focus}\n\n`;
  sheet += "**Conversation so far**\n\n";
  for (const m of c.messages) sheet += `> **${m.role === "user" ? "Ruth" : "Compass"}:** ${m.content.replace(/\n+/g, " ")}\n>\n`;
  sheet += "\n";
  const replies = shuffle(raw.filter((r) => r.caseId === c.id));
  replies.forEach((r, i) => {
    const label = `${c.id}-R${i + 1}`;
    key.push({ label, caseId: c.id, model: r.model, sample: r.sample, words: r.words, sentences: r.sentences, questions: r.questions });
    sheet += `**${label}**\n\n${r.reply.replace(/^/gm, "> ")}\n\n`;
    csv.push(`${label},,,,,,`);
  });
}

writeFileSync(join(out, "raw.json"), JSON.stringify(raw, null, 2)); // contains model names
writeFileSync(join(out, "key.json"), JSON.stringify(key, null, 2)); // contains model names
writeFileSync(join(out, "sheet-for-raters.md"), sheet);
writeFileSync(join(out, "scores-TEMPLATE.csv"), csv.join("\n") + "\n");
console.log(`\nDone. Output: ${out}\nGive raters sheet-for-raters.md and a copy of scores-TEMPLATE.csv. Keep key.json and raw.json hidden.`);
