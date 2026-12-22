// Unblind after scoring. Usage: node eval/blind-model-test/reveal.mjs <run-dir> <scores-rater1.csv> [scores-rater2.csv ...]
import { readFileSync } from "node:fs";
import { join } from "node:path";

const [runDir, ...scoreFiles] = process.argv.slice(2);
if (!runDir || !scoreFiles.length) {
  console.error("Usage: node reveal.mjs <run-dir> <scores.csv> [more scores.csv]");
  process.exit(1);
}
const key = JSON.parse(readFileSync(join(runDir, "key.json"), "utf8"));
const byLabel = new Map(key.map((k) => [k.label, k]));

const parseCsv = (file) =>
  readFileSync(file, "utf8").trim().split("\n").slice(1).map((line) => {
    const [id, faithful, invented, tone, useful, correction_ok] = line.split(",");
    const n = (v) => (v === undefined || v.trim() === "" ? null : Number(v));
    return { id, faithful: n(faithful), invented: n(invented), tone: n(tone), useful: n(useful), correction_ok: n(correction_ok) };
  });

const stats = {};
const add = (model, field, v) => {
  if (v === null || Number.isNaN(v)) return;
  ((stats[model] ??= {})[field] ??= []).push(v);
};
for (const file of scoreFiles) {
  for (const row of parseCsv(file)) {
    const k = byLabel.get(row.id);
    if (!k) continue;
    for (const f of ["faithful", "invented", "tone", "useful", "correction_ok"]) add(k.model, f, row[f]);
  }
}
for (const k of key) {
  add(k.model, "words", k.words);
  add(k.model, "questions", k.questions);
  add(k.model, "over1question", k.questions > 1 ? 1 : 0);
  add(k.model, "outside2to4sentences", k.sentences < 2 || k.sentences > 4 ? 1 : 0);
}

const avg = (xs = []) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const sum = (xs = []) => xs.reduce((a, b) => a + b, 0);
const f = (x, d = 2) => (Number.isNaN(x) ? "-" : x.toFixed(d));

console.log("model | faithful | tone | useful | correction | invented (count) | avg words | >1 question | outside 2-4 sentences");
for (const [model, s] of Object.entries(stats)) {
  console.log(
    [model, f(avg(s.faithful)), f(avg(s.tone)), f(avg(s.useful)), f(avg(s.correction_ok)), sum(s.invented), f(avg(s.words), 0), sum(s.over1question), sum(s.outside2to4sentences)].join(" | "),
  );
}
console.log("\nAny invented = 1 is a failure per docs/reference 08, however warm the wording. Look at those replies first.");
