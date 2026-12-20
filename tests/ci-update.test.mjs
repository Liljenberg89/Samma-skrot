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
  assert.deepEqual(output, { changed: "true", before: "1.0.0", after: "1.2.0" });
  const body = readFileSync(path.join(out, "body.md"), "utf8");
  assert.match(body, /\*\*1\.0\.0 → 1\.2\.0\*\*/);
  assert.match(body, /### 1\.2\.0/);
  assert.match(body, /### 1\.1\.0/);
  assert.doesNotMatch(body, /### 1\.0\.0/);
  assert.equal(readFileSync(path.join(project, ".claude/rules/standard/testing.md"), "utf8"), "# Ändrad regel\n");
});
