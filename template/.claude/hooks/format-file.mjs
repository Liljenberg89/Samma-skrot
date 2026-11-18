// PostToolUse (Write|Edit): formaterar den ändrade filen med projektets Prettier.
// Gör ingenting om Prettier inte är installerat i projektet. Blockerar aldrig.
import { existsSync } from "node:fs";
import path from "node:path";
import { isWindows, projectDir, readInput, relativeToProject, run } from "./lib.mjs";

const FORMATTABLE = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".json", ".css", ".scss", ".html", ".md", ".yml", ".yaml",
]);

const input = await readInput();
const rel = relativeToProject(input.tool_input?.file_path);
if (!rel || rel.startsWith("..") || rel.startsWith(".claude/")) process.exit(0);
if (!FORMATTABLE.has(path.extname(rel))) process.exit(0);

const bin = path.join(projectDir, "node_modules", ".bin", isWindows ? "prettier.cmd" : "prettier");
if (!existsSync(bin)) process.exit(0);

const res = run(bin, ["--write", "--log-level", "warn", rel], { timeout: 30_000 });
if (!res.ok && res.output.trim()) {
  // Syntaxfel o.d. Visas för Claude som information, inte som blockering.
  process.stderr.write(`Prettier kunde inte formatera ${rel}:\n${res.output.slice(0, 2000)}\n`);
}
process.exit(0);
