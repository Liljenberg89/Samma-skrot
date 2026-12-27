// PreToolUse (Agent|Task): i auto-piloten (CLAUDE_AUTOPILOT=1) får inga underagenter startas.
// De skulle ärva loopens frihet utan tillsyn.
import { block } from "./lib.mjs";

if (process.env.CLAUDE_AUTOPILOT === "1") block("i loopen får inga underagenter startas. Gör arbetet själv.");
process.exit(0);
