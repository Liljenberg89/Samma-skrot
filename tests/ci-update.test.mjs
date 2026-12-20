// Tester för scripts/ci-update.sh, som den veckovisa uppdateringen (.github/workflows/samma-skrot.yml) kör. Körs med: node --test tests/
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const REPO = path.resolve(import.meta.dirname, "..");
const git = (cwd, ...args) =>
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], { cwd, encoding: "utf8" });

let tmp, ss, project;
const changelog = (versions) =>
  `# Ändringslogg\n\nVersionering: …\n\n${versions.map((v) => `## ${v} – 2026-12-20\n\n- ändring i ${v}\n`).join("\n")}`;
const runUpdate = (name) => {
  const out = path.join(tmp, name);
  const r = spawnSync("bash", [path.join(ss, "scripts/ci-update.sh"), project, out], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: "" },
  });
  assert.equal(r.status, 0, r.stderr);
  const output = Object.fromEntries(
    readFileSync(path.join(out, "output"), "utf8").trim().split("\n").map((l) => l.split("=")),
  );
  return { output, out };
};

before(() => {
  tmp = mkdtempSync(path.join(tmpdir(), "ci-update-test-"));
  ss = path.join(tmp, "ss");
  execFileSync("cp", ["-R", REPO, ss]);
  rmSync(path.join(ss, ".git"), { recursive: true, force: true });
  writeFileSync(path.join(ss, "VERSION"), "1.0.0\n");
  writeFileSync(path.join(ss, "CHANGELOG.md"), changelog(["1.0.0", "0.9.0"]));

  project = path.join(tmp, "proj");
  execFileSync("mkdir", [project]);
  git(project, "init", "-q");
  writeFileSync(path.join(project, "package.json"), '{ "name": "proj", "private": true }\n');
  execFileSync("bash", [path.join(ss, "install.sh"), project], { encoding: "utf8" });
  git(project, "add", "-A");
  git(project, "commit", "-qm", "init");
});

after(() => rmSync(tmp, { recursive: true, force: true }));

test("ingen PR när bara versionsfilerna ändrats", () => {
  const { output } = runUpdate("ingen-andring");
  assert.equal(output.changed, "false");
  git(project, "checkout", "-q", "--", ".");
});

test("PR-text med versionerna och bara den nya delen av ändringsloggen", () => {
  writeFileSync(path.join(ss, "VERSION"), "1.2.0\n");
  writeFileSync(path.join(ss, "CHANGELOG.md"), changelog(["1.2.0", "1.1.0", "1.0.0", "0.9.0"]));
  writeFileSync(path.join(ss, "template/.claude/rules/standard/testing.md"), "# Ändrad regel\n");

  const { output, out } = runUpdate("ny-version");
  assert.deepEqual(output, { changed: "true", before: "1.0.0", after: "1.2.0", check: "skipped" });
  const body = readFileSync(path.join(out, "body.md"), "utf8");
  assert.match(body, /\*\*1\.0\.0 → 1\.2\.0\*\*/);
  assert.match(body, /### 1\.2\.0/);
  assert.match(body, /### 1\.1\.0/);
  assert.doesNotMatch(body, /### 1\.0\.0/);
  assert.equal(readFileSync(path.join(project, ".claude/rules/standard/testing.md"), "utf8"), "# Ändrad regel\n");
  assert.match(body, /➖ `npm run check` kördes inte/);
  git(project, "add", "-A");
  git(project, "commit", "-qm", "1.2.0");
});

test("uppdaterar aldrig bakåt", () => {
  const versionFile = path.join(project, ".claude/.standard-version");
  const saved = readFileSync(versionFile, "utf8");
  writeFileSync(versionFile, "9.0.0 (abc1234)\n");
  try {
    const { output } = runUpdate("bakat");
    assert.equal(output.changed, "false");
    assert.equal(readFileSync(versionFile, "utf8"), "9.0.0 (abc1234)\n");
  } finally {
    writeFileSync(versionFile, saved);
  }
});

test("kör npm run check och skriver resultatet i PR-texten", () => {
  // Projektet är nu på 1.2.0. En ny version och ett projekt med lockfil och check-skript.
  writeFileSync(path.join(ss, "VERSION"), "1.3.0\n");
  writeFileSync(path.join(ss, "CHANGELOG.md"), changelog(["1.3.0", "1.2.0", "1.1.0", "1.0.0"]));
  writeFileSync(path.join(ss, "template/.claude/rules/standard/testing.md"), "# Ändrad igen\n");
  const pkg = JSON.parse(readFileSync(path.join(project, "package.json"), "utf8"));
  pkg.scripts = { ...pkg.scripts, check: "node -e \"console.log('allt grönt'); process.exit(process.env.FALLERA ? 1 : 0)\"" };
  writeFileSync(path.join(project, "package.json"), JSON.stringify(pkg, null, 2) + "\n");
  writeFileSync(path.join(project, "package-lock.json"), JSON.stringify({ name: "proj", lockfileVersion: 3, requires: true, packages: { "": { name: "proj" } } }) + "\n");
  git(project, "add", "-A");
  git(project, "commit", "-qm", "check-skript");

  const ok = runUpdate("check-ok");
  assert.equal(ok.output.check, "success");
  assert.match(readFileSync(path.join(ok.out, "body.md"), "utf8"), /✅ `npm run check` gick igenom/);
  git(project, "checkout", "-q", "--", ".");
  git(project, "clean", "-qfd");

  const r = spawnSync("bash", [path.join(ss, "scripts/ci-update.sh"), project, path.join(tmp, "check-fel")], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: "", FALLERA: "1" },
  });
  assert.equal(r.status, 0, r.stderr);
  const body = readFileSync(path.join(tmp, "check-fel", "body.md"), "utf8");
  assert.match(readFileSync(path.join(tmp, "check-fel", "output"), "utf8"), /check=failure/);
  assert.match(body, /❌ `npm run check` fallerade/);
  assert.match(body, /allt grönt/);
});

