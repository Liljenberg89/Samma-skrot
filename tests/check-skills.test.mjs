// Tester för scripts/check-skills.mjs. Körs med: node --test tests/
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { check, discover, parseFrontmatter, similarities } from "../scripts/check-skills.mjs";

const skill = (name, description, extra = {}) => ({ kind: "skill", file: `/x/${name}/SKILL.md`, name, description, expected: name, ...extra });
const agent = (name, description) => ({ kind: "agent", file: `/x/agents/${name}.md`, name, description, expected: name });
const builtins = [{ name: "debug", aliases: [], skill: true, description: "Enable debug logging for the current session" }];

test("läser frontmatter med och utan citattecken", () => {
  const fm = parseFrontmatter('---\nname: "problemlosare"\ndescription: Tar ett problem\nagent: reviewer\n---\n# x');
  assert.deepEqual(fm, { name: "problemlosare", description: "Tar ett problem", agent: "reviewer" });
  assert.equal(parseFrontmatter("# ingen frontmatter"), null);
});

test("hittar namnkrockar med en inbyggd skill och mellan egna skills", () => {
  const { errors } = check([skill("debug", "Felsök buggar"), skill("a", "x y z"), { ...skill("a", "q r s"), file: "/y/a/SKILL.md" }], builtins, []);
  assert.ok(errors.some((e) => /\/debug krockar med Claude Codes inbyggda skill/.test(e)));
  assert.ok(errors.some((e) => /två skills heter "a"/.test(e)));
});

test("kräver name och description, och att name stämmer med mappen", () => {
  const { errors } = check([{ ...skill("rätt", ""), name: "fel" }], [], []);
  assert.ok(errors.some((e) => /description saknas/.test(e)));
  assert.ok(errors.some((e) => /name "fel" ska vara samma som mappen/.test(e)));
});

test("varnar för lika beskrivningar, men inte för godkända par eller en skill som startar sin agent", () => {
  const items = [
    agent("reviewer", "Granskar en branch mot PRD och standard innan merge"),
    skill("review-branch", "Granskar en branch mot PRD och standard innan merge", { agent: "reviewer" }),
    agent("granskare-a", "Säkerhetsgranskning av inloggning, behörighet och personuppgifter"),
    agent("granskare-b", "Säkerhetsgranskning av inloggning, behörighet och personuppgifter i API:t"),
    skill("annat", "Skriver en ADR om ett arkitekturbeslut"),
  ];
  const first = check(items, [], []);
  assert.equal(first.warnings.length, 1);
  assert.match(first.warnings[0], /granskare-a och agent granskare-b/);
  const allowed = check(items, [], [{ a: "agent:granskare-b", b: "agent:granskare-a", reason: "test" }]);
  assert.equal(allowed.warnings.length, 0);
});

test("olika ämnen ger låg likhet", () => {
  const [pair] = similarities([skill("a", "Skärmdumpar av vyer i tre bredder"), skill("b", "Databasmigreringar och index")]);
  assert.ok(pair.score < 0.1);
});

test("hittar agenter i personal-agents", () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../personal-agents");
  const found = discover(dir);
  assert.ok(found.some((f) => f.kind === "agent" && path.basename(f.file) === "affarskoll.md"));
});
