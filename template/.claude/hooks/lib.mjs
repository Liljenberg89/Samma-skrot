// Gemensamma hjälpfunktioner för hooks. Hanteras centralt av claude-standard.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
export const isWindows = process.platform === "win32";

/** Läser och tolkar hook-input (JSON på stdin). Returnerar {} om inget finns. */
export async function readInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/** Kör ett kommando i projektmappen. */
export function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: projectDir,
    encoding: "utf8",
    shell: isWindows, // npm/npx är .cmd-filer på Windows
    timeout: opts.timeout ?? 5 * 60 * 1000,
    env: process.env,
  });
  return {
    ok: res.status === 0,
    status: res.status,
    output: `${res.stdout ?? ""}${res.stderr ?? ""}`,
  };
}

/** Projektets npm-skript, eller {} om package.json saknas. */
export function npmScripts() {
  const file = path.join(projectDir, "package.json");
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, "utf8")).scripts ?? {};
  } catch {
    return {};
  }
}

/** Sökväg relativ till projektet, med / som separator. */
export function relativeToProject(filePath) {
  if (!filePath) return "";
  const abs = path.isAbsolute(filePath) ? filePath : path.join(projectDir, filePath);
  return path.relative(projectDir, abs).split(path.sep).join("/");
}

/** Sista n raderna av en text. */
export function tail(text, n = 60) {
  const lines = text.trimEnd().split("\n");
  return lines.length > n ? ["…", ...lines.slice(-n)].join("\n") : lines.join("\n");
}
