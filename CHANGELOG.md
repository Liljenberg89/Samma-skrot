# Ändringslogg

Versionering: MAJOR = ändrad struktur eller arbetsflöde som kräver manuella steg i projekten, MINOR = nya skills, agenter eller regler, PATCH = förtydliganden och buggfixar.

## 4.7.0 – 2026-12-28

- **Nytt: `personal-agents/affarskoll.md`.** Kritisk affärsgranskare som prövar om en produktidé går att tjäna pengar på. Installeras inte i projekten, utan kopieras till `~/.claude/agents/` (se README, "Personliga agenter"). Se beslut 27.
- **Ändrat:** `problemlosare` hänvisar till `affarskoll` när det redan finns en produktidé. Lägg upp skillen på ditt Claude-konto igen.
- **Ändrat i samma-skrot (installeras inte):** `check-skills.mjs`, dess hook och `agent-granskare` tar med `personal-agents/`.
- Inget att göra i projekten.

## 4.6.0 – 2026-12-27

- **Borttaget: npm-vakten.** Den stoppade och frågade i onödan. `guard-npm.mjs`, `record-npm.mjs`, `npm-lib.mjs`, `package-report.mjs`, `trusted-packages.json` och `security`-agentens beroendegranskning är borta. Se beslut 26.
- **Ändrat:** `npm install` och `npm ci` står på allow-listan och körs utan att fråga, även i auto-piloten och natt-skiftet. Paketen granskas inte längre före installation. `npm update` och `npm uninstall` frågar, och `npm audit fix`, `--force` och `npx` utan `--no` är spärrade som förut.
- **Nytt: `.npmrc` med `min-release-age=7`.** npm installerar bara versioner som är minst 7 dagar gamla, även av paketens egna beroenden. `npm ci` påverkas inte. Filen kopieras bara om den saknas: har projektet redan en `.npmrc`, lägg till raden själv. Äldre npm-versioner känner inte till inställningen och ger inget skydd (provat med npm 11.20).
- **Ändrat:** loopen får inte starta några underagenter. Tidigare fick den starta `security` för beroendegranskning.
- Kör `npm run samma-skrot`. Uppdateringen tar bort filerna. Har du en egen `.claude/trusted-packages.local.json` kan du radera den.

## 4.5.0 – 2026-12-20

- **Veckouppdateringen kör `npm run check`** och skriver resultatet först i PR:en (✅, ❌ med de sista raderna, eller varför den inte kördes). Projektets CI startar inte av sig själv på PR:er som flödet skapar, så utan det syntes inte om uppdateringen bröt något. `samma-skrot.yml` sätter upp Node från `.nvmrc` och har 20 minuters tidsgräns. `SAMMA_SKROT_SKIP_CHECK=1` hoppar över kontrollen.
- **Veckouppdateringen uppdaterar aldrig bakåt.** Har projektet en nyare version än samma-skrots `main`, till exempel efter en installation från en gren som inte mergats, görs ingenting.
- Båda idéerna kommer från ett eget veckoflöde som en tidigare session lade i bilderbok. Det ersätts av standardens flöde vid uppdatering.
- Nya tester i `tests/ci-update.test.mjs`.

## 4.4.1 – 2026-12-20

- **Rättat:** standardens skript fällde projektens lint och formatkontroll, så att `npm run check` blev rött efter en uppdatering.
  - `npm-lib.mjs`, `package-report.mjs` och `usage-probe.mjs`: utan kontrolltecken i regex (`no-control-regex`) och utan `console` (`no-console`). Rättelserna fanns redan i projekt som installerats från en lokal samma-skrot, men hade aldrig kommit till GitHub, så 4.2.0–4.4.0 tog bort dem igen.
  - `check-ui.mjs`: utan `console` och utan `document` i Node-koden (`no-undef`).
  - `docs/drift.md`: formaterad med Prettier.
- Kontrollerat mot Odds, VM-tipparen, Portfolio, skisser, bilderbok och PuderS-kert: format, dolda tecken, tokens, typecheck och lint.

## 4.4.0 – 2026-12-20

- **Nytt: veckovis uppdatering.** `.github/workflows/samma-skrot.yml` hämtar senaste samma-skrot varje måndag, kör `install.sh --update` och öppnar (eller uppdaterar) en PR med diffen och ändringsloggen. Ingen PR om inget i standarden ändrats. Logiken ligger i samma-skrots `scripts/ci-update.sh`. Flödesfilen hanteras centralt och skrivs över vid uppdatering. `install.sh` skriver `.claude/.samma-skrot-source` (varifrån samma-skrot hämtas). Nytt: `tests/ci-update.test.mjs`. Se beslut 25.
- **Nytt: `personal-skills/nytt-repo`.** När du ber Claude skapa ett repo skapas det på GitHub med samma-skrot installerat, första commiten pushad och Actions-inställningen påslagen.
- **Ändrat: mallens CI** hoppar över install, kontroller och bygge när projektet inte är uppsatt än (ingen `package-lock.json`, `.nvmrc` eller `npm run check`), så att ett nytt repo inte får rött kryss före `/scaffold-project`. Gäller nya projekt. Befintliga projekts `ci.yml` rörs inte.
- **Ändrat:** `scaffold-project` behåller en befintlig `package.json` och lägger in `samma-skrot`-skriptet.
- Kör `npm run samma-skrot`. Slå sedan på **Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests"** i varje befintligt repo, och lägg gärna till secreten `SAMMA_SKROT_TOKEN` (se README, "Veckovis uppdatering"). Committa och pusha `.claude/.samma-skrot-source`.

## 4.3.0 – 2026-12-20

- **Namnbyte (kräver ett manuellt steg): `/debug` heter nu `/root-cause`.** Claude Code har redan en inbyggd skill som heter `/debug` (felsökning av själva sessionen), så namnen krockade. `--update` tar bort `.claude/skills/debug/` och lägger till `.claude/skills/root-cause/`. Skriv `/root-cause` i stället för `/debug` i egna anteckningar och i `CLAUDE.md`.
- **Nytt i samma-skrot (installeras inte): `scripts/check-skills.mjs`.** Hittar namnkrockar mellan skills, mellan agenter och med Claude Codes kommandon och inbyggda skills (`scripts/claude-commands.json`), formfel, och beskrivningar som är så lika att Claude kan välja fel. Körs av en hook i samma-skrots `.claude/settings.json` när en skill eller agent ändras, och i CI (`--strict`). Avsiktliga par godkänns med skäl i `scripts/skills-overlap-ok.json`. Nytt: `tests/check-skills.test.mjs`. Se beslut 24.
- **Ändrat:** `agent-granskare` granskar nu även skills och bedömer överlapp i syfte, mot befintliga skills och agenter och mot Claude Codes inbyggda skills.
- Kör `npm run samma-skrot` i projekten (eller `install.sh <projekt> --update` om de är äldre än 4.2.0).

## 4.2.0 – 2026-12-20

Fynd från en genomgång av hela standarden: säkerhets- och driftsluckor, agenter som inte kunde se gränssnittet, och designregler som sa emot varandra.

- **Säkerhet:** `backend.md` kräver CSRF-skydd (Origin och `Sec-Fetch-Site` ovanpå `SameSite=Lax`), signerade och idempotenta webhooks, och nytt sessions-id vid inloggning. `security`-agenten kontrollerar CSRF, återställningstokens, webhooks och personuppgifter. Se beslut 18.
- **Auth-mönster:** `scaffold-project/references/structure.md` har ett avsnitt "Auth" (sessioner i databasen, `@node-rs/argon2`, återställning, e-postverifiering, tester) och en `sameOrigin`-middleware.
- **Drift och GDPR:** `backend.md` kräver hantering av `unhandledRejection`/`uncaughtException`, felövervakning, backup med provad återställning, och export och radering av personuppgifter. Ny projektmall `docs/drift.md` (kopieras bara om den saknas). `.env` läses med Nodes inbyggda stöd i stället för `dotenv`.
- **Nytt: `/check-ui`.** Skärmdumpar i 360, 768 och 1280 px i ljust och mörkt läge, horisontell scroll, konsolfel, misslyckade anrop och axe (WCAG 2.2 AA). Används av `frontend`, `ui-designer`, `/polish-ui` och `/implement-task`. Kräver `@playwright/test` och `@axe-core/playwright`. Se beslut 19.
- **Nytt: `/debug`**, från `systematic-debugging` i obra/superpowers (MIT). `implement-task` och `test-writer` använder den.
- **Nytt: `website.md`** för publika sidor med Astro i `apps/site`. `check-design-tokens` kontrollerar också `apps/site`, `packages/ui` och `.astro`-filer. Se beslut 20.
- **Ändrat: designreglerna.** `frontend.md` har nu "Designriktning" (fälten, bara här), "Alltid" och "Standardval" som riktningen får bryta. `grill-me`, `polish-ui`, `signs.md` och `frontend-design` hänvisar dit, och motsägelserna om betoning och inträdesrörelser är borta. Varje route får `errorElement`, och PWA nämns för mobil. Se beslut 21.
- **Ändrat: testing.md** kräver en axe-kontroll i varje E2E-flöde.
- **Flyttat: `agent-granskare`** till samma-skrots egen `.claude/agents/`. `--update` tar bort den ur projekten. Se beslut 22.
- **Städat:** agenttabellen i `general.md` är ersatt av en mening, `backend`-agenten upprepar inte längre `backend.md`, `architect` avgränsas mot `database`, och mallens CI kör inte längre unicode-kontrollen två gånger.
- **Betrodda paket:** borttaget `dotenv`. Tillagda `@node-rs/argon2`, `csrf-csrf`, `dompurify`, `lucide-react`, `class-variance-authority`, `msw`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier`, `@axe-core/playwright`, `astro` och `@astrojs/sitemap`.
- **README:** tillägg på användarnivå (Context7, MongoDB, Stripe, Sentry).
- **Nytt: `npm run samma-skrot`** uppdaterar standarden i ett projekt: hittar samma-skrot, hämtar senaste versionen med `git pull --ff-only`, kontrollerar att projektet är committat och kör `install.sh --update`. `-- --dry-run`, `-- --no-pull` och `-- --force` finns. Claude kan inte köra det (deny-listan och `CLAUDECODE`). `install.sh` lägger till skriptet i `package.json` och sparar sökvägen i `.claude/.samma-skrot-dir`. Nytt: `tests/samma-skrot.test.mjs`. Se beslut 23.
- Kör `install.sh <projekt> --update` en sista gång. Därefter räcker `npm run samma-skrot`. Projekt som läser `.env` med `dotenv` fungerar som förut, men nya installationer av paketet frågar. Uppdatera `CLAUDE.md` för hand om du vill ha raden "Avvikelser från standardvalen" under Designriktning.

## 4.1.0 – 2026-12-20

- **Nytt:** skillen `frontend-design` från Anthropics officiella skills-repo (Apache-2.0). Claude använder den automatiskt när ett nytt gränssnitt ska byggas eller en vy göras om: designplan med färg, typografi och layout, granskning mot briefen innan koden skrivs, och självkritik. Ett tillagt avsnitt säger att `CLAUDE.md`, `frontend.md` och `tokens.css` går före skillen. `/polish-ui` är kvar för att putsa befintliga vyer. Se beslut 17.
- Kör `install.sh <projekt> --update`.

## 4.0.0 – 2026-12-20

Repot heter nu **samma-skrot** (tidigare claude-standard), Ralph heter **auto-pilot**, och loopen har fått ett läge för när du är borta: **natt-skift**.

- **Repot har bytt namn till `samma-skrot`.** GitHub skickar vidare från den gamla adressen. Uppdatera din klon med `git remote set-url origin git@github.com:<du>/samma-skrot.git && mv ~/claude-standard ~/samma-skrot`. `install.sh` byter ut det gamla `claude-standard`-blocket i `.prettierignore`.
- **Namnbyte (kräver manuella steg):**
  - `scripts/ralph.sh` heter nu `scripts/auto-pilot.sh`.
  - Miljövariablerna `RALPH_*` heter `AUTOPILOT_*`, till exempel `AUTOPILOT_WAIT` och `AUTOPILOT_ALLOW_SECRETS`.
  - `CLAUDE_RALPH` heter `CLAUDE_AUTOPILOT`.
  - Loggen heter `plan/auto-pilot.log`.

  `--update` tar bort den gamla `ralph.sh`. Byt namn i egna alias och skript, och ta bort `plan/ralph.log` om du vill.
- **Nytt: natt-skift**, `npm run natt-skift` (samma som `./scripts/natt-skift.sh` och `./scripts/auto-pilot.sh --borta 20`), låter loopen jobba när du inte är vid datorn. Se README och beslut 16.
  - **Push och PR:** efter varje varv med nya commits pushar skriptet (aldrig agenten) och öppnar en utkast-PR med `gh`. Det sker bara om `npm run check` och den nya `scripts/check-push.mjs` går igenom. Kontrollen stoppar huvudbranchen, hemligheter, ändringar i skyddsräcken, CI-flöden och npm-skript, och pushar över 1 500 rader eller 60 filer.
  - **Paket:** granskade paket installeras utan fråga även om de inte står på betrodda listan, om de har minst 10 000 nedladdningar i veckan och har funnits i 90 dagar. Alla vanliga krav gäller också.
  - **Paus vid 90 %:** den nya `scripts/usage-probe.mjs` läser av användningen med `/usage` före varje varv. Vid 90 % (`AUTOPILOT_PAUSE_AT`) stannar loopen med kod 5 och skriver `plan/nasta-steg.md` med kommandot för att fortsätta. Med `AUTOPILOT_RESUME=1` väntar den i stället och fortsätter.
  - `install.sh` lägger till `"natt-skift": "bash scripts/natt-skift.sh"` i projektets `package.json` om det saknas.
- **Ändrat:** `protect-files` skyddar nu också `scripts/auto-pilot.sh`, `scripts/natt-skift.sh`, `scripts/check-push.mjs`, `scripts/usage-probe.mjs` och `plan/prompt.md`, eftersom loopen litar på dem.
- **Nytt:** `tests/borta.test.mjs`.
- Kör `install.sh <projekt> --update`, committa och **pusha uppdateringen själv**. Natt-skiftet pushar aldrig ändringar i standardens filer eller i npm-skripten. Kör sedan `node scripts/usage-probe.mjs --debug` en gång i projektet och kontrollera att procentsiffrorna stämmer med `/usage`.

## 3.2.2 – 2026-12-14

- **Rättat:** `auto-pilot.sh` letade efter `<KLAR>` och `<BLOCKERAD>` var som helst i svaret. En mening som "`<KLAR>` gäller inte än" avslutade loopen som klar, och "`<BLOCKERAD>`-signal behövs inte" stoppade den som blockerad (tre falska stopp i Odds). Nu räknas en signal bara när den står ensam på svarets sista icke-tomma rad. `plan/prompt.md` och `/implement-task` säger detsamma.
- **Rättat:** loopen väntade inte vid "You've hit your 5-hour limit", eftersom mönstret bara tillät bokstäver före "limit". Den avbröts i stället med exit 1. Nu matchas även siffror och bindestreck.
- Kör `install.sh <projekt> --update`.

## 3.2.1 – 2026-12-10

- **Rättat:** npm-vakten såg inte security-agentens utlåtande när agenten kördes i bakgrunden (#13). Då innehåller Agent-anropets svar bara ett kvitto med `agentId`, och `npm install` nekades trots `BEROENDEGRANSKNING: GODKÄND`. Vakten läser nu slutrapporten i agentens eget transkript (`<session>/subagents/agent-<id>.jsonl`): det sista assistant-meddelandet, i praktiken ett `SubagentHandback`-anrop. Det räknas bara om `agent-<id>.meta.json` anger `agentType: "security"` och samma `toolUseId` som anropet. Hand-backen i huvudtranskriptet (`queued_command`) läses inte, eftersom den inte går att knyta säkert till anropet.
- **Nytt:** `tests/npm-lib.test.mjs` (`node --test tests/`, körs i CI) testar transkriptformaten, så att en ändring i Claude Code märks direkt.
- Kör `install.sh <projekt> --update`.

## 3.2.0 – 2026-12-08

npm-vakten frågade om kommandon som inte laddar ner något, och om samma sak flera gånger. Granskaren visste inte vad paketen skulle användas till.

- **Rättat:** `npm run check 2>&1 | grep …`, `npm test > logg` och `PORT=3001 npm run dev` räknades som otolkbara och frågade varje gång (34 gånger i VM-tipparen). Omdirigeringar och vanliga miljövariabler tolkas nu, och `npm run`/`npm test` släpps alltid förbi vakten. `npm_config_*=…` före `npm` frågar fortfarande.
- **Rättat (säkerhet):** vakten missade ocommittade ändringar i rotens `package.json` och `package-lock.json`, så `npm ci` släpptes igenom utan fråga på en ändrad lockfil. Bara filer i undermappar upptäcktes.
- **Rättat (säkerhet):** vakterna (`guard-bash`, `guard-npm`) lyssnade bara på Bash. Kommandon via PowerShell-verktyget, som Windows använder, passerade utan kontroll. Nu gäller båda, och reglerna i `settings.json` finns också som `PowerShell(…)`.
- **Nytt:** vakten minns vad som godkänts i sessionen. Samma `namn@version`, eller samma `package.json`-filer och lockfil (t.ex. `npm ci` efter en godkänd installation), frågas inte om igen. Det sköts av den nya `.claude/hooks/record-npm.mjs` (PostToolUse).
- **Ändrat:** uppdraget till `security` vid beroendegranskning ska innehålla `SYFTE:`, `ANVÄNDS I:` och `ALTERNATIV:`. Agenten läser `package.json` och uppgiften i `plan/tasks.md` själv, och avvisar om syftet saknas i stället för att gissa.
- **Ändrat:** fler ofarliga kommandon körs utan att fråga: `npm run dev`, `npm run test`, `-w`-varianter av `typecheck`/`lint`/`build`, `npm outdated`/`explain`/`audit`, `git fetch`, `git switch`, `git checkout -b`, `git rev-parse`/`merge-base`/`ls-files`/`blame`, och läsande `gh pr`/`gh run`. `git switch --discard-changes` är spärrat.
- Kör `install.sh <projekt> --update`. `git push` frågar fortfarande varje gång (beslut 9).

## 3.1.1 – 2026-12-07

- **Rättat:** `scripts/check-hidden-unicode.mjs` läste `.avif`-bilder som text och kunde rapportera falska träffar i dem. `.avif` räknas nu som binärt, som `.webp`. Kör `install.sh <projekt> --update`, annars skrivs en lokal fix över vid nästa uppdatering.

## 3.1.0 – 2026-12-07

- **Ändrat:** `/grill-me` går snabbare. Den börjar med en karta över områden och ungefärligt antal frågor. Dyra beslut tas en i taget, billiga i grupp med förval eller som antaganden. Varje fråga visar var man är, och "kör på dina förslag" hoppar över resten av de billiga frågorna.
- **Nytt:** `CLAUDE.md`-mallen har ett avsnitt "Designriktning" (karaktär, värld, höjdpunkter, signatur, varumärke, ljust/mörkt och täthet). `/grill-me` föreslår en riktning när avsnittet saknas, och `/write-prd` skriver in den i `CLAUDE.md`, även i befintliga projekt. `ui-designer` skapar tokens utifrån den, och `/polish-ui` utgår från den.

## 3.0.0 – 2026-12-07

Tailwind CSS v4 ingår i stacken, och `tokens.css` är fortfarande den enda källan till designvärden. Nya `/polish-ui` och regler mot generisk AI-design.

- **Nytt:** `frontend.md` har ett avsnitt "Styling: Tailwind v4 och tokens". Tokens heter `--ds-…` och ligger i `styles/tokens.css`. `styles/theme.css` har ett `@theme inline`-block som stänger av Tailwinds standardpalett och skalor (`--*: initial;`) och pekar varje rad på en token. Godtyckliga värden som `p-[13px]` och `bg-[#f0f]` är inte tillåtna.
- **Nytt:** `scripts/check-design-tokens.mjs` (`npm run check:tokens`, ingår i `npm run check`) stoppar godtyckliga värden, `@theme`-block utan `inline` eller `--*: initial;`, `@theme`-rader som inte pekar på en token och tokens som inte finns. Variantväljare som `data-[state=open]:` är tillåtna. Undantag kräver kommentaren `tokens-ok: <skäl>`.
- **Ändrat:** scaffold sätter upp Tailwind (`@tailwindcss/vite`), `index.css`, `tokens.css`, `theme.css` och `global.css`. `tailwindcss` och `@tailwindcss/vite` finns i `trusted-packages.json`. `check:tokens` är tillåtet i `settings.json` och i loopen. `ui-designer`, `frontend` och `/polish-ui` följer de nya reglerna.
- **Nytt:** `/polish-ui` putsar en vy som ser generisk eller AI-genererad ut. Den granskar vyn mot en checklista (`signs.md`), föreslår en riktning och väntar på godkännande. Sedan låter den `ui-designer` åtgärda vyn i fasta pass: spacing, färg, ikoner, text, typografi, layout, detaljer, bilder och rörelse. Skillen bygger på [unslop](https://github.com/heydamir/unslop) av Damir Sokolovsky (CC BY 4.0), förkortad och anpassad till standardens tokens och agenter.
- **Nytt:** `frontend.md` har ett avsnitt "Undvik generisk AI-design" med de regler som ska gälla varje gång frontendkod skrivs, inte bara när `/polish-ui` körs.
- **Manuella steg i befintliga projekt:** `install.sh --update` installerar skriptet och reglerna, men inte Tailwind. Antingen migrerar du: installera `tailwindcss` och `@tailwindcss/vite`, byt namn på tokens till `--ds-…`, skapa `theme.css` enligt `scaffold-project/references/structure.md` och lägg till `"check:tokens": "node scripts/check-design-tokens.mjs"` i `npm run check`. Eller så skriver du "Ingen Tailwind, vanlig CSS med tokens.css" under "Avvikelser från standarden" i projektets `CLAUDE.md`.

## 2.1.1 – 2026-12-05

- **Rättat:** `.claude/hooks/npm-lib.mjs` innehöll sex osynliga Unicode-tecken som riktiga tecken i regexen i `clean()`, i stället för `\u`-escapes. Därför fallerade `npm run check` och CI i projekt som uppdaterats till 2.1.0. Regexen gör samma sak som förut. Kör `install.sh <projekt> --update`.

## 2.1.0 – 2026-12-04

npm-installationer stoppade loopen och bad om godkännande utan att säga vad som skulle laddas ner.

- **Nytt:** npm-vakten (`.claude/hooks/guard-npm.mjs`) granskar varje `npm install`, `npm ci`, `npm exec`, `npm create` och `npm update`. Nya paket måste först godkännas av `security`-agenten i samma session. Paket på den nya listan `.claude/trusted-packages.json` installeras sedan utan fråga, om versionen är minst 7 dagar gammal, saknar installationsskript och har samma utgivare som förra versionen. Allt annat frågar användaren, med en sammanfattning av vad som laddas ner och varför det inte godkändes automatiskt.
- **Nytt:** `.claude/hooks/package-report.mjs` hämtar paketfakta, kontrollerar checksumman och söker i paketets kod efter misstänkta mönster, utan att köra något. `security`-agenten har fått ett avsnitt om beroendegranskning och ett fast svarsformat som vakten läser.
- **Nytt:** projekt kan lägga egna betrodda paket i `.claude/trusted-packages.local.json`. Agenten kan inte ändra någon av listorna.
- **Ändrat:** ask-reglerna för `npm install`, `npm i` och `npm ci` är borttagna ur `settings.json`, eftersom en ask-regel alltid frågar även när en hook godkänt. Vakten har tagit över. `npm update` nekas nu, och `npm exec` utan `--no` nekas som `npx`.
- **Ändrat:** loopen får starta `security`-agenten (för beroendegranskning) men inga andra underagenter (`guard-agent.mjs`, `CLAUDE_AUTOPILOT=1`). Godkända, betrodda paket installeras i loopen. Övriga gör att loopen blockerar med vaktens sammanfattning.

## 2.0.1 – 2026-11-23

Fynd från en ny genomgång av agenterna med agent-granskarens checklista.

- **Rättat:** `ui-designer` var obligatorisk granskare enligt `CLAUDE.md`-mallen men fick också implementera sina förslag. Den har nu två roller: som granskare ändrar den inga filer och svarar i ett fast format.
- **Rättat:** `frontend` och `ui-designer` bad agenten verifiera vyn vid olika skärmbredder, men agenten har ingen webbläsare. Nu räknas kontrasten ut från tokens, och visningsbredderna listas för manuell kontroll.
- **Rättat:** `security` och `database` sa att `sanitizeFilter` "är på" i stället för att be agenten kontrollera det. `security` kontrollerar nu också `CLAUDE.md`:s "Regler som aldrig bryts".
- **Ändrat:** `architect`, `backend`, `database`, `devops`, `frontend`, `security` och `ui-designer` följer uttryckligen `CLAUDE.md` när projektet avviker från standardens stack. `architect`s mall förutsätter inte längre Mongoose.
- **Ändrat:** gränsen mellan `backend` (config-koden) och `devops` (miljöer, secrets, deploy) är tydlig i båda beskrivningarna. `devops`-beskrivningen och tabellen i `general.md` stämmer nu överens.
- **Ändrat:** `backend` pekar på `.claude/agents/database.md` i stället för att "konsultera" en agent som den inte kan starta. `database` och `devops` har fått kontroll- och rapportavsnitt. `test-writer` får ändra testinfrastruktur och kör E2E med `npm run e2e`. `reviewer` noterar vilka obligatoriska granskare ändringen kräver.
- **Ändrat:** `agent-granskare` har giltiga värden för `model`, rättat ordval och en notering om att `Bash` kan skriva filer.

## 2.0.0 – 2026-11-23

Lärdomar från Skissboken: tumregeln "delegera när det passar" räckte inte för regler som faktiskt alltid måste följas.

- **Nytt (kräver ett manuellt steg i befintliga projekt):** `CLAUDE.md`-mallen har två nya avsnitt: "Regler som aldrig bryts" (de få undantagslösa reglerna i projektet, t.ex. kring personuppgifter, betalning eller säkerhet) och "Agenter" (vilka granskare som **måste** köras innan en PR öppnas, för vilka ändringar). `install.sh` skriver aldrig över en projekts `CLAUDE.md`, så befintliga projekt får **inte** avsnitten automatiskt. Lägg till dem för hand: kopiera de två rubrikerna (och gärna platshållartexten) från `template/CLAUDE.md` i claude-standard till projektets `CLAUDE.md`, eller skriv dem själv i samma stil.
- **Ändrat:** `/scaffold-project` frågar nu om projektets orubbliga regler och om inloggning/betalning, föreslår granskare utifrån svaren (t.ex. `security` vid inloggning eller betalning) och fyller i båda de nya avsnitten.
- **Ändrat:** `/grill-me` påminner om att väva in `CLAUDE.md`:s "Regler som aldrig bryts" i besluten under den icke-funktionella genomgången.
- **Ändrat:** "Expertagenter"-avsnittet i `general.md` säger nu uttryckligen att `CLAUDE.md`:s avsnitt "Agenter" gäller **före** standardens allmänna "delegera när det passar". `implement-task`, `/review-branch` och `reviewer`-agenten pekar nu på det avsnittet i stället för ett generellt "enligt CLAUDE.md".

## 1.2.0 – 2026-11-23

- **Nytt:** agenten `agent-granskare` granskar filerna i `.claude/agents/` (description, verktyg, instruktioner, konsekvens mot projektet, helheten, formfel) och rapporterar fynd med allvarlighetsgrad. Läser bara, ändrar inga filer.
- **Rättat (fynd från agent-granskarens första körning):** `frontend` och `ui-designer` hade överlappande beskrivningar runt "komponenter", vilket kunde få Claude att välja fel agent – gränsen är nu explicit i båda. `devops`-beskrivningen var onödigt lång. `test-writer` saknade `WebSearch`/`WebFetch` för att slå upp aktuella test-API:er, till skillnad från övriga kodskrivande agenter.

## 1.1.0 – 2026-11-18

Lärdomar från första installationen i ett befintligt projekt (Skissboken).

- **Nytt:** `.claude/.standard-exclude` för att välja bort delar av standarden per projekt. Undantagna filer installeras inte, och tas bort vid `--update`.
- **Nytt:** projektets `CLAUDE.md` har uttryckligen företräde framför standarden, om struktur, verktyg, språk, arbetssätt och granskare.
- **Nytt:** `scripts/check-hidden-unicode.mjs` (från Skissboken) stoppar dolda och dubbelriktade Unicode-tecken. Den körs i CI-mallen och ingår i `npm run check` i scaffold.
- **Nytt:** `install.sh` underhåller ett eget block i projektets `.prettierignore`, så att `prettier --check` inte underkänner standardens filer.
- **Ändrat:** `git push` är en ask-regel i stället för deny. Interaktiva sessioner kan pusha grenar efter godkännande, men loopen kan aldrig pusha.
- **Ändrat:** backend- och frontendreglerna laddas även för `server/`, `client/`, `shared/`, `api/`, `web/`, `backend/` och `frontend/`.
- **Ändrat:** commit-språk och format följer `CLAUDE.md`, med Conventional Commits som standard. Lint kan vara ESLint eller oxlint.
- **Ändrat:** CI-mallen använder `actions/checkout@v7` och `actions/setup-node@v7` med `persist-credentials: false`, och har ett förberett e2e-jobb.
- **Säkerhet (efter granskning):** snäv allow-lista med bara namngivna npm-skript. `npm install`, `ci`, `update` och `uninstall` kräver godkännande, och `npm audit fix` och `git commit --amend` är spärrade.
- **Säkerhet:** ny hook `guard-bash.mjs` stoppar `.env` i kommandon, `git diff --no-index` och `--output`, `--ext-diff`, `--amend`, `--no-verify`, force-operationer på git, `npm audit fix`, `npx` utan `--no` och `curl`/`wget` som skickar data.
- **Säkerhet:** `protect-files.mjs` skyddar även mot läsning av `.env`, är skiftlägesokänslig, täcker `MultiEdit` och `NotebookEdit` och stänger vid trasig input. Den skyddar också `.claude/settings.json`.
- **Säkerhet:** `format-file.mjs` kör Prettier via node utan shell och med `--` före sökvägen. Det förhindrar kommandoinjektion på Windows och flagginjektion.
- **Säkerhet:** `auto-pilot.sh` vägrar starta med `.env`-filer i arbetskopian (`AUTOPILOT_ALLOW_SECRETS=1` häver), stänger av WebFetch, WebSearch och underagenter, och blockerar uppgifter som kräver säkerhetsgranskning.
- **Rättat:** `auto-pilot.sh` kraschade med macOS bash 3.2 (tom array med `set -u`). Gränsdetekteringen larmade fel när svaret handlade om rate limiting, och matchar nu bara CLI:ns formulering på de sista raderna.
- **Rättat:** arbetsflödet i reglerna hänvisade till `/review` i stället för `/review-branch`.
- **Rättat:** formatexemplet i `plan/tasks.md` räknades som en öppen uppgift, så loopen kunde starta på en tom lista och lägesbilden visade fel. Kryssrutor i HTML-kommentarer ignoreras nu, och mallen har inget exempel.

## 1.0.0 – 2026-11-18

Första versionen.

- Regler i `.claude/rules/standard/`: allmänt, backend, frontend, test (sökvägsstyrda).
- Skills: `grill-me`, `write-prd`, `prd-to-tasks`, `implement-task`, `review-branch`, `security-check`, `write-adr`, `scaffold-project`.
- Expertagenter: `architect`, `backend`, `database`, `frontend`, `ui-designer`, `security`, `test-writer`, `devops`, `reviewer`.
- Hooks: skydd av hemligheter och centrala filer, Prettier efter ändring, kvalitetsgrind (typecheck + lint) innan Claude avslutar, lägesbild vid sessionsstart.
- `scripts/auto-pilot.sh`: loop med väntan på sessionsgräns, stopp vid veckogräns, framdriftskontroll.
- CI (GitHub Actions), Dependabot, ADR-mall.
