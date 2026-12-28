// PostToolUse (Write|Edit|MultiEdit) i samma-skrot: när en skill eller agent skapas eller ändras körs
// scripts/check-skills.mjs. Krockar visas för Claude (exit 2). En ny fil påminner om agent-granskare,
// som bedömer överlapp i syfte, även mellan språk, vilket ordjämförelsen i skriptet inte klarar.
import { spawnSync } from "node:child_process";
import path from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;
let input;
try {
  input = JSON.parse(raw);
} catch {
  process.exit(0);
}
const file = input.tool_input?.file_path;
if (typeof file !== "string" || !/(\/SKILL\.md|\/(personal-)?agents\/[^/]+\.md)$/.test(file.replaceAll("\\", "/"))) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const r = spawnSync(process.execPath, [path.join(root, "scripts/check-skills.mjs")], { cwd: root, encoding: "utf8" });
const out = `${r.stdout}${r.stderr}`.trim();
if (r.status !== 0 || /VARNING:/.test(out)) {
  process.stderr.write(`check-skills hittade problem efter ändringen i ${path.relative(root, file)}:\n${out}\n`);
  process.exit(2);
}
if (input.tool_name === "Write") {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext:
          "En skill eller agent skrevs. check-skills hittade inga namnkrockar eller ordöverlapp. " +
          "Innan du är klar: låt agent-granskare bedöma om den överlappar i syfte med en befintlig skill, agent " +
          "eller inbyggd skill i Claude Code (scripts/claude-commands.json).",
      },
    }),
  );
}
process.exit(0);
