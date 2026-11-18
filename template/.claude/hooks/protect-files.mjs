// PreToolUse (Write|Edit): blockerar ändringar i filer som agenten inte ska röra.
// Exit 2 = blockera, och stderr skickas till Claude som förklaring.
import path from "node:path";
import { readInput, relativeToProject } from "./lib.mjs";

const input = await readInput();
const rel = relativeToProject(input.tool_input?.file_path);
if (!rel || rel.startsWith("..")) process.exit(0); // utanför projektet: normal behörighetskontroll gäller

const base = path.posix.basename(rel);
const allowStandardEdits = process.env.CLAUDE_STANDARD_EDIT === "1";

const rules = [
  {
    test: () => /^\.env(\..+)?$/.test(base) && base !== ".env.example",
    reason: `${rel} innehåller hemligheter och får inte ändras av agenten. Uppdatera .env.example och be människan ändra ${base}.`,
  },
  {
    test: () => base === "package-lock.json",
    reason: "package-lock.json redigeras inte för hand. Kör npm install/npm uninstall i stället.",
  },
  {
    test: () => rel === ".git" || rel.startsWith(".git/"),
    reason: "Filer i .git/ får inte ändras direkt. Använd git-kommandon.",
  },
  {
    test: () =>
      !allowStandardEdits &&
      (rel.startsWith(".claude/rules/standard/") || rel.startsWith(".claude/hooks/")),
    reason:
      `${rel} hanteras centralt i claude-standard och skrivs över vid uppdatering. ` +
      "Lägg projektspecifika regler i CLAUDE.md eller .claude/rules/<eget-namn>.md, " +
      "eller ändra i claude-standard-repot och kör install.sh --update.",
  },
];

for (const rule of rules) {
  if (rule.test()) {
    process.stderr.write(`Blockerad: ${rule.reason}\n`);
    process.exit(2);
  }
}
process.exit(0);
