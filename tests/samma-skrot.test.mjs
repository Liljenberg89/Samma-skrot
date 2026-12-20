// Tester för npm run samma-skrot (template/scripts/samma-skrot.sh). Körs med: node --test tests/
// Bygger en tillfällig klon av samma-skrot med en upstream och ett projekt som installerats från den.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const REPO = path.resolve(import.meta.dirname, "..");
const git = (cwd, ...args) =>
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], { cwd, encoding: "utf8" });

let tmp, project, upstreamClone;
const env = () => {
  const e = { ...process.env, SAMMA_SKROT_DIR: path.join(tmp, "ss") };
  delete e.CLAUDECODE;
  delete e.CLAUDE_AUTOPILOT;
  return e;
};
const run = (args = [], extraEnv = {}) =>
  spawnSync("bash", ["scripts/samma-skrot.sh", ...args], { cwd: project, encoding: "utf8", env: { ...env(), ...extraEnv } });

before(() => {
  tmp = mkdtempSync(path.join(tmpdir(), "samma-skrot-test-"));
  // En kopia av arbetskatalogen (även ocommittade ändringar) som "GitHub", och en klon av den som "~/samma-skrot".
  const source = path.join(tmp, "source");
  execFileSync("cp", ["-R", REPO, source]);
  rmSync(path.join(source, ".git"), { recursive: true, force: true });
  git(source, "init", "-q", "-b", "main");
  git(source, "add", "-A");
  git(source, "commit", "-qm", "start");
  git(tmp, "clone", "-q", "--bare", source, "remote.git");
  git(tmp, "clone", "-q", "remote.git", "ss");
  git(tmp, "clone", "-q", "remote.git", "up");
  upstreamClone = path.join(tmp, "up");

  project = path.join(tmp, "proj");
  execFileSync("mkdir", [project]);
  git(project, "init", "-q");
  writeFileSync(path.join(project, "package.json"), '{ "name": "proj", "private": true }\n');
  execFileSync("bash", [path.join(tmp, "ss", "install.sh"), project], { encoding: "utf8" });
  git(project, "add", "-A");
  git(project, "commit", "-qm", "init");
});

after(() => rmSync(tmp, { recursive: true, force: true }));

test("install.sh lägger till npm-skriptet och sparar var samma-skrot ligger", () => {
  const pkg = JSON.parse(readFileSync(path.join(project, "package.json"), "utf8"));
  assert.equal(pkg.scripts["samma-skrot"], "bash scripts/samma-skrot.sh");
  assert.equal(readFileSync(path.join(project, ".claude/.samma-skrot-dir"), "utf8").trim(), path.join(tmp, "ss"));
  assert.match(readFileSync(path.join(project, ".gitignore"), "utf8"), /^\.claude\/\.samma-skrot-dir$/m);
});

test("vägrar köra inifrån Claude Code och loopen", () => {
  for (const extra of [{ CLAUDECODE: "1" }, { CLAUDE_AUTOPILOT: "1" }]) {
    const r = run([], extra);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /inifrån Claude Code/);
  }
});

test("vägrar när projektet har ocommittade ändringar", () => {
  writeFileSync(path.join(project, "skräp.txt"), "x");
  try {
    const r = run();
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ocommittade ändringar/);
  } finally {
    rmSync(path.join(project, "skräp.txt"));
  }
});

test("hämtar ny version, uppdaterar och skriver versionen", () => {
  writeFileSync(path.join(upstreamClone, "VERSION"), "99.0.0\n");
  writeFileSync(path.join(upstreamClone, "template/.claude/skills/root-cause/ny.md"), "# ny\n");
  git(upstreamClone, "add", "-A");
  git(upstreamClone, "commit", "-qm", "ny version");
  git(upstreamClone, "push", "-q", "origin", "HEAD");

  const dry = run(["--dry-run"]);
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /→ 99\.0\.0/);
  assert.equal(git(project, "status", "--porcelain"), "");

  const r = run();
  assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync(path.join(project, ".claude/.standard-version"), "utf8"), /^99\.0\.0/);
  assert.equal(readFileSync(path.join(project, ".claude/skills/root-cause/ny.md"), "utf8"), "# ny\n");
});
