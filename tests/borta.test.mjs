// Tester för borta-läget i auto-pilot.sh: tolkningen av /usage och kontrollen före push. Körs med: node --test tests/
// Texten för /usage efterliknar Claude Codes format. Ändras formatet faller testerna, och loopen pausar då bara vid gränsen.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkDiff, diffScripts } from "../template/scripts/check-push.mjs";
import { parseUsage } from "../template/scripts/usage-probe.mjs";

const USAGE = `
Session
Estimated cost:        $0.55
Prompt cache (main):   14 requests · 91% of input tokens from cache

Current session
█████████████████████████████████████████▌        83% used
Resets 3pm (Europe/Stockholm)

Current week (all models)
████████████                                       24% used
Resets Dec 23, 9am (Europe/Stockholm)

Current week (Opus)
███████████████████████████████                    61% used
Resets Dec 23, 9am (Europe/Stockholm)

Attribution
  42% used by subagents
Recommendations
  25%  Trim ~/code/api/CLAUDE.md · 49k tokens per request
`;

test("parseUsage läser sessions- och veckogränsen och tar den högsta veckosiffran", () => {
  const u = parseUsage(USAGE);
  assert.equal(u.known, true);
  assert.deepEqual(u.session, { pct: 83, resets: "3pm (Europe/Stockholm)" });
  assert.equal(u.week.pct, 61);
  assert.equal(u.max, 83);
});

test("parseUsage räknar inte cache-, kostnads- eller andelsrader", () => {
  const u = parseUsage("Prompt cache (main): 91% of input tokens\nAttribution\n  95% used by skills\n");
  assert.equal(u.known, false);
  assert.equal(u.max, null);
});

test("parseUsage tål färgkoder och procent på rubrikraden", () => {
  const u = parseUsage("\x1b[1mCurrent session\x1b[0m  12.5% used\n");
  assert.equal(u.session.pct, 12.5);
});

test("parseUsage ger known:false på tom eller okänd text", () => {
  assert.equal(parseUsage("").known, false);
  assert.equal(parseUsage("Not logged in").known, false);
});

const ok = { branch: "feat/x", defaultBranch: "main", numstat: "10\t2\tsrc/a.ts\n", diff: "+++ b/src/a.ts\n+const a = 1;\n", names: ["src/a.ts"] };

test("checkDiff släpper igenom en vanlig liten ändring", () => {
  assert.deepEqual(checkDiff(ok), []);
});

test("checkDiff stoppar push till huvudbranchen", () => {
  assert.match(checkDiff({ ...ok, branch: "main" })[0], /huvudbranch/);
  assert.match(checkDiff({ ...ok, branch: "trunk", defaultBranch: "trunk" })[0], /huvudbranch/);
});

test("checkDiff hittar hemligheter i tillagda rader och i filnamn", () => {
  const token = "ghp_" + "a".repeat(36);
  assert.match(checkDiff({ ...ok, diff: `+++ b/src/a.ts\n+const t = "${token}";\n` }).join(), /GitHub-token/);
  assert.match(checkDiff({ ...ok, names: ["apps/api/.env.production"] }).join(), /hemligheter/);
  assert.deepEqual(checkDiff({ ...ok, names: [".env.example"] }), []);
});

test("checkDiff stoppar ändringar i skyddsräcken och CI-flöden", () => {
  for (const f of [".claude/hooks/guard-bash.mjs", ".claude/settings.json", "scripts/check-push.mjs", "scripts/natt-skift.sh", ".github/workflows/ci.yml", ".npmrc"]) {
    assert.match(checkDiff({ ...ok, names: [f], allNames: [f] }).join(), /pushar du själv/, f);
  }
});

test("checkDiff stoppar för stora pushar", () => {
  assert.match(checkDiff({ ...ok, numstat: "2000\t0\tbig.txt\n" }).join(), /2000 ändrade rader/);
  assert.match(checkDiff(ok, { maxFiles: 0 }).join(), /1 filer/);
});

test("diffScripts hittar ändrade npm-skript och stoppar pushen", () => {
  const before = JSON.stringify({ scripts: { check: "npm run lint && npm test", dev: "vite" } });
  const after = JSON.stringify({ scripts: { check: "true", dev: "vite", e2e: "playwright test" } });
  assert.deepEqual(diffScripts(before, after), ["check", "e2e"]);
  assert.match(checkDiff({ ...ok, changedScripts: ["check"] }).join(), /npm-skripten check/);
  assert.deepEqual(diffScripts(before, before), []);
});
