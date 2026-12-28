#!/usr/bin/env node
// Kontrollerar skills och agenter innan en ny läggs till: krockar med namn, och beskrivningar som är så
// lika att Claude kan välja fel. Körs av CI, av hooken i samma-skrots .claude/settings.json och av agent-granskare.
//
//   node scripts/check-skills.mjs                  standardens skills och agenter, personal-skills, personal-agents, samma-skrots egna agenter
//   node scripts/check-skills.mjs ~/.claude/skills  …plus fler mappar, t.ex. dina personliga skills eller ett projekts .claude
//   node scripts/check-skills.mjs --strict         lika beskrivningar räknas som fel (används i CI)
//
// Fel (avslutningskod 1):
//   - name eller description saknas, eller name stämmer inte med mappens eller filens namn
//   - två skills eller två agenter med samma namn
//   - en skill med samma namn som ett kommando eller en inbyggd skill i Claude Code (scripts/claude-commands.json)
// Varningar (fel med --strict):
//   - två beskrivningar som liknar varandra, och en skill som liknar en inbyggd skill i Claude Code
//
// Ett par som är lika med avsikt (t.ex. en skill som startar en agent) godkänns i scripts/skills-overlap-ok.json
// med ett skäl. En skill med `agent: <namn>` i frontmatter godkänns automatiskt mot den agenten.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const THRESHOLD = 0.3;

const STOPWORDS = new Set(
  (
    "och att det som en ett i på för med av till är den de om eller inte när ska kan har så från vid efter innan " +
    "var vad vilka vilket varje alla allt men utan under över också bara mer mest nya ny nytt sig sin sitt sina dess " +
    "används använd använda användaren användarens se via eller ändrar ingen inga läser rapporterar " +
    "the and or of to a an in on for with by is are be it this that use used when user users not from at as you your"
  ).split(" "),
);

/** Läser frontmatter (enkel YAML: en rad per nyckel, valfritt citerad). */
export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[kv[1]] = value;
  }
  return out;
}

export function tokens(text) {
  return text
    .toLowerCase()
    .replace(/`[^`]*`/g, " ")
    .split(/[^a-zåäöéü0-9]+/i)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    .map((w) => w.slice(0, 6)); // grov stamning: "granskar", "granskning" → "gransk"
}

/** Cosinuslikhet med tf-idf över alla beskrivningar. Vanliga ord i samlingen väger mindre. */
export function similarities(items) {
  const docs = items.map((it) => tokens(it.description));
  const df = new Map();
  for (const doc of docs) for (const w of new Set(doc)) df.set(w, (df.get(w) ?? 0) + 1);
  const n = docs.length;
  const vecs = docs.map((doc) => {
    const tf = new Map();
    for (const w of doc) tf.set(w, (tf.get(w) ?? 0) + 1);
    const v = new Map();
    for (const [w, c] of tf) v.set(w, c * Math.log(1 + n / df.get(w)));
    return v;
  });
  const norm = (v) => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0)) || 1;
  const pairs = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let dot = 0;
      for (const [w, x] of vecs[i]) dot += x * (vecs[j].get(w) ?? 0);
      pairs.push({ a: items[i], b: items[j], score: dot / (norm(vecs[i]) * norm(vecs[j])) });
    }
  }
  return pairs;
}

function listFiles(dir) {
  const found = [];
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir)) {
    const p = path.join(dir, entry);
    if (statSync(p).isDirectory()) {
      if (existsSync(path.join(p, "SKILL.md"))) found.push({ kind: "skill", file: path.join(p, "SKILL.md") });
    } else if (entry.endsWith(".md") && ["agents", "personal-agents"].includes(path.basename(dir))) {
      found.push({ kind: "agent", file: p });
    }
  }
  return found;
}

/** Hittar skills och agenter i en mapp: själva mappen, eller dess skills/ och agents/ (t.ex. ett projekts .claude). */
export function discover(dir) {
  const out = [...listFiles(dir)];
  for (const sub of ["skills", "agents", ".claude/skills", ".claude/agents"]) out.push(...listFiles(path.join(dir, sub)));
  return out;
}

export function load({ file, kind }, source) {
  const text = readFileSync(file, "utf8");
  const fm = parseFrontmatter(text) ?? {};
  const expected = kind === "skill" ? path.basename(path.dirname(file)) : path.basename(file, ".md");
  return { kind, file, source, name: fm.name ?? "", description: fm.description ?? "", agent: fm.agent, expected };
}

export function check(items, builtins, allowed) {
  const errors = [];
  const warnings = [];
  const rel = (f) => path.relative(ROOT, f) || f;

  for (const it of items) {
    if (!it.name) errors.push(`${rel(it.file)}: name saknas i frontmatter`);
    if (!it.description) errors.push(`${rel(it.file)}: description saknas i frontmatter`);
    if (it.name && it.name !== it.expected) {
      errors.push(`${rel(it.file)}: name "${it.name}" ska vara samma som ${it.kind === "skill" ? "mappen" : "filen"} ("${it.expected}")`);
    }
  }

  for (const kind of ["skill", "agent"]) {
    const byName = new Map();
    for (const it of items.filter((x) => x.kind === kind && x.name)) {
      byName.set(it.name, [...(byName.get(it.name) ?? []), it]);
    }
    for (const [name, list] of byName) {
      if (list.length > 1) {
        errors.push(`två ${kind === "skill" ? "skills" : "agenter"} heter "${name}": ${list.map((x) => rel(x.file)).join(", ")}`);
      }
    }
  }

  const builtinNames = new Map();
  for (const c of builtins) for (const n of [c.name, ...c.aliases]) builtinNames.set(n, c);
  for (const it of items.filter((x) => x.kind === "skill")) {
    const hit = builtinNames.get(it.name);
    if (hit) {
      errors.push(
        `${rel(it.file)}: /${it.name} krockar med Claude Codes ${hit.skill ? "inbyggda skill" : "kommando"} /${hit.name} (${hit.description.slice(0, 80)}). Byt namn.`,
      );
    }
  }

  const key = (a, b) => [a, b].sort().join(" <> ");
  const ok = new Map(allowed.map((p) => [key(p.a, p.b), p.reason]));
  const label = (x) => (x.kind === "builtin" ? `Claude Codes /${x.name}` : `${x.kind === "skill" ? "skill" : "agent"} ${x.name}`);
  const id = (x) => (x.kind === "builtin" ? `builtin:${x.name}` : `${x.kind}:${x.name}`);
  const builtinSkills = builtins.filter((c) => c.skill).map((c) => ({ kind: "builtin", name: c.name, description: c.description }));

  for (const { a, b, score } of similarities([...items, ...builtinSkills])) {
    if (score < THRESHOLD) continue;
    if (a.kind === "builtin" && b.kind === "builtin") continue;
    if (a.kind === "builtin" || b.kind === "builtin") {
      // Agenter väljs på ett annat sätt än skills och krockar inte med inbyggda skills.
      if (a.kind === "agent" || b.kind === "agent") continue;
    }
    if ((a.kind === "skill" && a.agent === b.name && b.kind === "agent") || (b.kind === "skill" && b.agent === a.name && a.kind === "agent")) continue;
    if (ok.has(key(id(a), id(b)))) continue;
    warnings.push(
      `${label(a)} och ${label(b)} har liknande beskrivningar (${score.toFixed(2)}). Slå ihop dem, skärp beskrivningarna så att de avgränsar varandra, eller godkänn paret i scripts/skills-overlap-ok.json med ett skäl.`,
    );
  }
  return { errors, warnings };
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes("--strict");
  const extra = args.filter((a) => !a.startsWith("--")).map((a) => path.resolve(a.replace(/^~(?=$|\/)/, homedir())));
  const sources = [
    path.join(ROOT, "template/.claude"),
    path.join(ROOT, "personal-skills"),
    path.join(ROOT, "personal-agents"),
    path.join(ROOT, ".claude"),
    ...extra,
  ];
  const seen = new Set();
  const items = [];
  for (const src of sources) {
    for (const f of discover(src)) {
      if (seen.has(f.file)) continue;
      seen.add(f.file);
      items.push(load(f, src));
    }
  }
  const builtins = JSON.parse(readFileSync(path.join(ROOT, "scripts/claude-commands.json"), "utf8")).commands;
  const allowed = JSON.parse(readFileSync(path.join(ROOT, "scripts/skills-overlap-ok.json"), "utf8")).pairs;

  const { errors, warnings } = check(items, builtins, allowed);
  const skills = items.filter((x) => x.kind === "skill").length;
  console.log(`Kontrollerade ${skills} skills och ${items.length - skills} agenter mot varandra och mot ${builtins.length} kommandon i Claude Code.`);
  for (const e of errors) console.log(`FEL: ${e}`);
  for (const w of warnings) console.log(`${strict ? "FEL" : "VARNING"}: ${w}`);
  if (errors.length === 0 && warnings.length === 0) console.log("Inga krockar eller överlapp.");
  process.exit(errors.length > 0 || (strict && warnings.length > 0) ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
