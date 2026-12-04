// PreToolUse (Bash): grindvakt för allt som laddar ner npm-paket.
//
//   1. Varje nytt paket måste först ha granskats av security-agenten i samma session
//      (raden "BEROENDEGRANSKNING: GODKÄND namn@version" i agentens svar). Annars nekas kommandot.
//   2. Godkänt + på betrodda listan + minst MIN_AGE_DAYS dagar gammalt + inga installationsskript
//      + samma utgivare som förra versionen + officiella registret → körs utan att fråga.
//   3. Allt annat frågar människan, med en sammanfattning av vad som laddas ner.
//
// Stänger vid tvekan: ett fel i vakten blir en fråga till människan, aldrig ett tyst godkännande.
import { readInput, run } from "./lib.mjs";
import {
  MIN_AGE_DAYS, customRegistry, findNpmCalls, packageFacts, parseSpec, securityVerdicts, summarize, trustedPackages,
} from "./npm-lib.mjs";

let trusted = new Set();

function decide(decision, reason, context) {
  const out = { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: decision, permissionDecisionReason: reason } };
  if (context) out.hookSpecificOutput.additionalContext = context;
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

const REVIEW_HOWTO = (specs) =>
  `Kör security-agenten först (Agent med subagent_type "security") och be den göra en beroendegranskning av: ${specs.join(" ")}. ` +
  `Den kör \`node .claude/hooks/package-report.mjs ${specs.join(" ")}\` och svarar med en rad per paket: ` +
  "`BEROENDEGRANSKNING: GODKÄND namn@version` eller `BEROENDEGRANSKNING: AVVISAD namn@version – skäl`. " +
  "Kör sedan exakt samma install-kommando igen. Skriv inte själv in utlåtandet: vakten läser bara agentens eget svar.";

async function main() {
  const input = await readInput();
  trusted = trustedPackages();
  if (input === null) decide("ask", "npm-vakten kunde inte tolka hook-input. Godkänn bara om du vet vad kommandot laddar ner.");
  const command = input.tool_input?.command;
  if (typeof command !== "string") process.exit(0);

  const calls = findNpmCalls(command);
  if (calls.length === 0) process.exit(0);

  const asks = [];
  const denies = [];
  const autoNotes = [];

  for (const call of calls) {
    switch (call.kind) {
      case "opaque":
        asks.push(`Kommandot "${call.raw}" anropar npm på ett sätt som vakten inte kan tolka säkert (variabler, miljöinställningar, sudo, xargs eller liknande). Kontrollera vad det laddar ner.`);
        break;
      case "exec":
        denies.push(`"${call.raw}" laddar ner och kör paket från nätet. Använd ett npm-skript eller \`npm exec --no -- <verktyg>\`.`);
        break;
      case "create":
        asks.push(`"${call.raw}" laddar ner och kör ett startpaket (create-*/init) från npm. Det granskas inte automatiskt.`);
        break;
      case "update":
        denies.push("`npm update` kan ladda ner nya versioner av alla beroenden på en gång, och de kan inte granskas i förväg. " +
          "Uppdatera ett paket i taget med `npm install <paket>@<exakt version>` (efter beroendegranskning), eller låt Dependabot göra det.");
        break;
      case "ci":
      case "install": {
        const status = run("git", ["status", "--porcelain"]);
        const changed = status.ok
          ? status.output.split("\n").filter((l) => /(^|\/)(package\.json|package-lock\.json)\s*$/.test(l.trim()))
          : ["(git status misslyckades)"];
        if (call.unsafeFlags.length) {
          asks.push(`"${call.raw}" har flaggor som vakten inte känner igen som ofarliga: ${call.unsafeFlags.join(" ")}.`);
        } else if (call.kind === "ci" && changed.length === 0) {
          autoNotes.push("npm ci installerar exakt det som står i den committade package-lock.json. Inget nytt läggs till.");
        } else if (call.kind === "install" && changed.length === 0) {
          denies.push("Använd `npm ci` för att installera det som redan står i package-lock.json. Det godkänns automatiskt. " +
            "Ett nytt paket installeras med `npm install <paket>@<version>` efter beroendegranskning.");
        } else {
          asks.push(`"${call.raw}" installerar från package.json/package-lock.json som har ocommittade ändringar:\n` +
            `${changed.map((l) => `    ${l.trim()}`).join("\n")}\nKontrollera med \`git diff\` vilka paket som tillkommit.`);
        }
        break;
      }
      case "add":
        await checkAdd(call, input, asks, denies, autoNotes);
        break;
    }
  }

  if (denies.length) decide("deny", `npm-vakten: ${denies.join("\n\n")}`);
  if (asks.length) decide("ask", `npm-vakten – det här laddas ner:\n\n${asks.join("\n\n")}`);
  decide("allow", `npm-vakten godkände automatiskt: ${autoNotes.join(" ")}`,
    `npm-vakten godkände installationen automatiskt (betrott och granskat):\n${autoNotes.join("\n")}\n` +
      "Nämn kort för användaren vad som installerades.");
}

async function checkAdd(call, input, asks, denies, autoNotes) {
  const parsed = call.specs.map(parseSpec);
  const bad = parsed.filter((p) => p.error);
  if (bad.length) {
    asks.push(`"${call.raw}" hämtar paket utanför den vanliga granskningen:\n${bad.map((b) => `    ${b.error}`).join("\n")}`);
    return;
  }

  let facts;
  try {
    facts = await Promise.all(parsed.map((p) => packageFacts(p.name, p.want, p.wantType)));
  } catch (err) {
    asks.push(`"${call.raw}": kunde inte hämta uppgifter från npm-registret (${err.message}). Inget är granskat.`);
    return;
  }
  const missing = facts.filter((f) => f.error);
  if (missing.length) {
    denies.push(missing.map((f) => f.error).join("\n"));
    return;
  }

  const verdicts = securityVerdicts(input.transcript_path);
  const specs = facts.map((f) => `${f.name}@${f.version}`);
  const unreviewed = specs.filter((s) => !verdicts.has(s));
  const rejected = specs.filter((s) => verdicts.get(s)?.verdict === "AVVISAD");
  const summary = facts.map((f) => summarize(f, { trusted: trusted.has(f.name), verdict: verdicts.get(`${f.name}@${f.version}`)?.verdict })).join("\n");

  if (rejected.length) {
    denies.push(`Säkerhetsagenten avvisade ${rejected.map((s) => `${s} (${verdicts.get(s).reason || "inget skäl angivet"})`).join(", ")}. ` +
      "Installera inte. Berätta för användaren varför och föreslå ett alternativ.");
    return;
  }
  if (unreviewed.length) {
    denies.push(`Ingen beroendegranskning för ${unreviewed.join(", ")} i den här sessionen.\n${REVIEW_HOWTO(unreviewed)}\n\nFakta från registret:\n${summary}`);
    return;
  }

  const why = [];
  const registry = customRegistry();
  if (registry) why.push(`projektet hämtar paket från ett annat register: ${registry}`);
  if (call.unsafeFlags.length) why.push(`okända flaggor: ${call.unsafeFlags.join(" ")}`);
  for (const f of facts) {
    const id = `${f.name}@${f.version}`;
    if (!trusted.has(f.name)) why.push(`${f.name} finns inte på betrodda listan`);
    if (f.ageDays === null || f.ageDays < MIN_AGE_DAYS) {
      why.push(`${id} är bara ${f.ageDays ?? "?"} dagar gammal (gräns ${MIN_AGE_DAYS})${f.olderStable ? `. ${f.name}@${f.olderStable} är äldre och skulle kunna godkännas automatiskt` : ""}`);
    }
    if (Object.keys(f.installScripts).length) why.push(`${id} kör installationsskript`);
    if (f.publisherChanged) why.push(`${id} har en annan utgivare än förra versionen`);
    if (f.deprecated) why.push(`${id} är föråldrad`);
  }

  if (why.length) {
    asks.push(`${summary}\n\nSäkerhetsagenten har granskat och godkänt. Frågar ändå eftersom:\n${why.map((w) => `    – ${w}`).join("\n")}\n` +
      "Beroendens egna beroenden granskas inte ett och ett. Kör `npm audit --omit=dev` efteråt.");
  } else {
    autoNotes.push(summary);
  }
}

try {
  await main();
} catch (err) {
  decide("ask", `npm-vakten kunde inte kontrollera kommandot (${err?.message ?? err}). Godkänn bara om du vet vad som laddas ner.`);
}
