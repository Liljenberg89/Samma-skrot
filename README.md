# samma-skrot

Min gemensamma standard för projekt som byggs med Claude Code: samma stack, struktur, arbetsflöde och kvalitetskrav i varje projekt, med skills, expertagenter och hooks som ser till att de följs.

**Stack:** React + Vite + TypeScript · Tailwind CSS v4 · Express 5 · MongoDB/Mongoose · zod · Vitest · npm workspaces · Node 26 LTS

---

## Innehåll

```
samma-skrot/
├── install.sh                 installerar/uppdaterar i ett projekt
├── VERSION, CHANGELOG.md
├── docs/decisions.md          varför repot ser ut som det gör
├── .claude/                   för arbetet i samma-skrot (installeras inte)
│   ├── agents/agent-granskare.md   granskar agenter och skills, även överlapp i syfte
│   └── hooks/check-skills.mjs      kör check-skills när en skill eller agent ändras
├── scripts/check-skills.mjs   namnkrockar och överlapp mellan skills, agenter och Claude Codes kommandon
├── scripts/claude-commands.json    Claude Codes kommandon och inbyggda skills
├── scripts/skills-overlap-ok.json  par som får likna varandra, med skäl
├── scripts/ci-update.sh      körs av projektens veckovisa uppdatering
├── personal-skills/           allmänna skills som INTE installeras i projekten
│   ├── nytt-repo/             skapar ett GitHub-repo med samma-skrot från start
│   └── problemlosare/         problem → research → enklare lösning + affärskoll
└── template/                  det som hamnar i projektet
    ├── CLAUDE.md                          projektets egen fil (rörs aldrig vid uppdatering)
    ├── .claude/
    │   ├── settings.json                  behörigheter + hooks
    │   ├── rules/standard/                regler som laddas automatiskt
    │   │   ├── general.md                 stack, struktur, principer, arbetsflöde, git
    │   │   ├── backend.md                 (apps/api) lager, API, säkerhet och CSRF, drift, GDPR, Mongoose
    │   │   ├── frontend.md                (apps/web) komponenter, TanStack Query, a11y, designriktning, standardval
    │   │   ├── website.md                 (apps/site) hemsidor med Astro: SEO, Open Graph, prestanda
    │   │   └── testing.md                 (testfiler) testnivåer och regler
    │   ├── skills/
    │   │   ├── grill-me/                  /grill-me – intervju tills idén är tydlig
    │   │   ├── write-prd/                 /write-prd – plan/prd.md
    │   │   ├── prd-to-tasks/              /prd-to-tasks – plan/tasks.md i vertikala skivor
    │   │   ├── implement-task/            /implement-task – test → kod → check → commit
    │   │   ├── review-branch/             /review-branch – granskning via reviewer-agenten
    │   │   ├── security-check/            /security-check – granskning via security-agenten
    │   │   ├── polish-ui/                 /polish-ui – putsa en vy som ser AI-genererad ut
    │   │   ├── frontend-design/           Anthropics designskill – riktning och nytt UI som inte ser mallat ut
    │   │   ├── check-ui/                  /check-ui – skärmdumpar i tre bredder och axe-kontroll
    │   │   ├── root-cause/                /root-cause – grundorsak först, ett fallerande test, stopp efter tre försök
    │   │   ├── write-adr/                 /write-adr – dokumentera arkitekturbeslut
    │   │   └── scaffold-project/          /scaffold-project – projektskelett
    │   ├── agents/                        expertagenter (se nedan)
    │   └── hooks/                         Node-skript (se nedan)
    ├── plan/                              prd.md, tasks.md, progress.md, prompt.md
    ├── scripts/auto-pilot.sh              loopen (med --borta: pushar, öppnar utkast-PR, pausar vid 90 %)
    ├── scripts/natt-skift.sh              startar loopen i borta-läget (npm run natt-skift)
    ├── scripts/check-push.mjs             kontroll före push i borta-läget
    ├── scripts/usage-probe.mjs            läser av användningsgränsen i borta-läget
    ├── scripts/check-hidden-unicode.mjs   stoppar dolda Unicode-tecken
    ├── scripts/check-design-tokens.mjs    stoppar designvärden utanför tokens.css
    ├── docs/adr/                          arkitekturbeslut
    ├── docs/drift.md                      mall: miljöer, deploy, backup, felövervakning, personuppgifter
    └── .github/                           CI, Dependabot och samma-skrot.yml (veckovis uppdatering)
```

## Expertagenterna

| Agent | Expertis | Skriver kod? |
|-------|----------|:---:|
| `architect` | datamodell, API-kontrakt, modulgränser, alternativ | nej |
| `backend` | Express 5, services, validering, auth, loggning | ja |
| `database` | MongoDB-scheman, index, queries, migreringar, prestanda | ja |
| `frontend` | React, hooks, routing, TanStack Query, formulär | ja |
| `ui-designer` | layout, hierarki, designtokens, WCAG 2.2 AA, responsivt | ja |
| `security` | AppSec: auth, IDOR, injektion, hemligheter, beroenden | nej |
| `test-writer` | Vitest, RTL, Supertest, Playwright, kantfall | bara tester |
| `devops` | CI, Docker, config, Node-versioner, Dependabot | ja |
| `reviewer` | slutgranskning mot PRD och standard | nej |

Claude delegerar automatiskt utifrån agentens beskrivning. Du kan också be om en agent uttryckligen: *"Använd ui-designer för att se över inställningssidan"* eller `@agent-security`.

## Hooks (automatiska skyddsräcken)

| När | Vad |
|-----|-----|
| Sessionsstart | Ger Claude en lägesbild: branch, antal uppgifter kvar, eventuella blockeringar. |
| Före filändring | Blockerar ändringar i `.env*` (utom `.env.example`), `package-lock.json`, `.git/`, listorna över betrodda paket och standardens egna filer. |
| Före npm-kommandon | npm-vakten: säkerhetsagenten granskar varje nytt paket, betrodda paket installeras utan fråga, övriga visas med en sammanfattning (se Säkerhet). |
| Efter filändring | Formaterar filen med projektets Prettier (om det är installerat). |
| När Claude är klar | Har kod ändrats körs `typecheck` och `lint`. Fallerar de måste Claude fixa felen innan den får sluta. |

Stäng tillfälligt av kvalitetsgrinden: `CLAUDE_SKIP_QUALITY_GATE=1 claude`. Behöver du ändra standardens filer i ett projekt: `CLAUDE_STANDARD_EDIT=1 claude`. Gör det helst i det här repot i stället.

---

## Nytt repo

Säg till Claude att skapa ett nytt repo eller projekt. Skillen `nytt-repo` (i `personal-skills/`, se [Personliga skills](#personliga-skills)) gör resten: skapar repot på GitHub (privat om du inte säger annat), installerar senaste samma-skrot, pushar första commiten och slår på inställningen som den veckovisa uppdateringen behöver. Sedan kör du `/scaffold-project` och `/grill-me`.

Utan skillen fungerar det som förut, se nedan.


1. **Lägg repot på GitHub** (privat räcker) och klona det en gång:
   ```bash
   git clone git@github.com:<du>/samma-skrot.git ~/samma-skrot
   ```
2. **Installera i ett projekt** (nytt eller befintligt):
   ```bash
   mkdir ~/kod/receptappen && ~/samma-skrot/install.sh ~/kod/receptappen
   cd ~/kod/receptappen && git init
   ```
   Befintliga filer skrivs aldrig över vid installation.
3. **Öppna Claude Code** i projektet (`claude`) och godkänn mappen när den frågar. Innan dess gäller inte behörigheterna i `settings.json`.
4. Tomt projekt? Kör `/scaffold-project`.

## Arbetsflöde för en feature

```text
/grill-me Användare ska kunna spara favoritrecept
/write-prd
/prd-to-tasks
```
```bash
git checkout -b feat/favoriter
```
Sedan antingen manuellt, en uppgift i taget (rekommenderas tills du litar på flödet):
```text
/implement-task
```
…eller med loopen:
```bash
./scripts/auto-pilot.sh 1                    # ett varv, granska resultatet
./scripts/auto-pilot.sh 5                    # fler varv
caffeinate -i ./scripts/auto-pilot.sh 20     # Mac: över natten, väntar ut sessionsgränsen
```
Avsluta med:
```text
/review-branch
/security-check        # om featuren rör inloggning, behörighet, betalning eller personuppgifter
```
Har featuren ändrat något som syns? Kör `/check-ui <sidor>`: Claude tar skärmdumpar i 360, 768 och 1280 px i ljust och mörkt läge, läser dem och rättar det som syns, och kör en axe-kontroll av tillgängligheten. Ser en vy generisk eller AI-genererad ut? Kör `/polish-ui <vy>` innan granskningen. Den föreslår en riktning och väntar på ditt OK innan den ändrar något. Fastnar något: `/root-cause`.

Har projektets `CLAUDE.md` ett avsnitt "Agenter"? De granskare som listas där som obligatoriska för den typen av ändring gäller före tumregeln ovan – rätta fynden eller skriv i PR:en varför de inte rättas.

Pusha och öppna en PR själv. CI kör samma `npm run check` som lokalt. Ska loopen jobba medan du är borta? Se [Natt-skift](#natt-skift).

## Natt-skift

`npm run natt-skift` är loopen för när du går iväg (standard 20 varv, eller `npm run natt-skift -- 40`). Det är samma sak som `./scripts/natt-skift.sh` och `./scripts/auto-pilot.sh --borta 20`, och i koden kallas läget borta-läget. Den jobbar igenom `plan/tasks.md` som vanligt, och dessutom:

- **Pushar och öppnar en utkast-PR.** Agenten kan fortfarande aldrig pusha. Det gör skriptet efter varje varv med nya commits, och bara om alla kontroller går igenom:
  - `npm run check` är grönt.
  - Branchen är inte huvudbranchen.
  - Inga hemligheter finns i diffen, varken i filer (`.env`, nycklar) eller i tillagda rader (tokens, lösenord).
  - Diffen rör inte standardens skyddsräcken, CI-flöden, `.husky`, `.npmrc` eller npm-skripten i `package.json`.
  - Pushen är högst 1 500 rader och 60 filer.

  Om en kontroll fallerar pushas inget, och skälet står i överlämningen. Första gången öppnas en utkast-PR med `gh`. Mergen gör du.
- **Installerar granskade paket utan att fråga.** npm-vakten kräver samma `GODKÄND` från `security`-agenten som vanligt, men paketet behöver inte stå på betrodda listan. I stället måste det ha minst 10 000 nedladdningar i veckan och ha funnits i minst 90 dagar. Alla vanliga krav gäller också: versionen ska vara minst 7 dagar gammal, ha inga installationsskript, ha samma utgivare som förra versionen och komma från det officiella registret. Annars stoppas paketet och loopen blockerar.
- **Pausar vid 90 % av användningsgränsen.** Före varje varv läser skriptet av sessions- och veckogränsen med `/usage`. Vid 90 % stannar det (avslutningskod 5) och skriver `plan/nasta-steg.md`: vad som gjorts, varför det stannade, branch och PR, och exakt vad du skriver för att fortsätta. Med `AUTOPILOT_RESUME=1` väntar det i stället tills användningen sjunkit och fortsätter av sig självt.

```bash
npm run natt-skift                                  # stannar vid 90 %
npm run natt-skift -- 40                            # fler varv
AUTOPILOT_RESUME=1 caffeinate -i npm run natt-skift # Mac: väntar ut gränsen och fortsätter
AUTOPILOT_PAUSE_AT=80 npm run natt-skift            # annan gräns
node scripts/usage-probe.mjs --debug                  # se vad skriptet läser av från /usage
```

`install.sh` lägger till `natt-skift` i projektets `package.json` om skriptet saknas. Pusha själv efter `install.sh`. Natt-skiftet pushar aldrig ändringar i standardens filer eller npm-skript, så en opushad uppdatering stoppar dess första push. Krav: en remote som heter `origin` och [GitHub CLI](https://cli.github.com) inloggad (`gh auth login`). Utan `gh` pushar loopen men öppnar ingen PR. Natt-skiftet vägrar köra på `main`/`master`.

Användningen kontrolleras mellan varven, så ett varv kan dra lite över 90 %. Om `/usage` inte går att tolka, till exempel efter att Claude Code ändrat formatet, varnar loopen och pausar bara när gränsen faktiskt nås. Kör `node scripts/usage-probe.mjs --debug` en gång innan du lämnar datorn första gången.

Skripten och kontrollerna (`scripts/auto-pilot.sh`, `scripts/natt-skift.sh`, `scripts/check-push.mjs`, `scripts/usage-probe.mjs`, `plan/prompt.md`) är skyddade mot ändringar från agenten. Se beslut 16 i `docs/decisions.md`.

## Loopen på Pro-planen

- Pro har en sessionsgräns (femtimmarsfönster) och en veckogräns, och de delas mellan Claude och Claude Code. Loopen äter av samma kvot som dina vanliga chattar.
- Vid sessionsgräns (`You've hit your session limit · resets …`) väntar skriptet 30 minuter åt gången och fortsätter sedan på samma uppgift.
- Vid veckogräns stoppar skriptet direkt.
- Det stoppar också om agenten säger `<BLOCKERAD>` eller om två varv i rad inte ger någon commit.
- Kör det i `tmux` eller med `caffeinate` (Mac) så att det överlever en stängd terminal eller viloläge.
- Alternativ för interaktivt arbete: desktop-appens Code-flik har **Auto-continue when limits reset** för sessionsgränsen.
- Kör `/usage` i Claude Code för att se hur mycket du har kvar.

## Veckovis uppdatering

Varje projekt har `.github/workflows/samma-skrot.yml`. Varje måndag hämtar den senaste samma-skrot, kör `install.sh --update` och `npm run check`, och öppnar en PR med resultatet av kontrollen, diffen, utdata och ändringsloggen sedan projektets version. Har inget i standarden ändrats händer ingenting, och finns redan en öppen uppdaterings-PR uppdateras den. Har projektet en nyare version än samma-skrots `main` (t.ex. installerat från en gren som inte mergats) uppdateras det aldrig bakåt. Kör den direkt under Actions → Uppdatera samma-skrot → Run workflow.

- **Kräver** att "Allow GitHub Actions to create and approve pull requests" är på under Settings → Actions → General. `nytt-repo` slår på den, i äldre repos gör du det själv en gång.
- **CI på PR:en:** GitHub låter inte ett flöde starta andra flöden med sin egen token, så projektets CI startar inte av sig själv. Lägg en secret `SAMMA_SKROT_TOKEN` (fine-grained token med Contents och Pull requests: write för repot) så gör den det, eller starta CI för hand.
- **Varifrån:** `.claude/.samma-skrot-source` (skrivs av `install.sh` från samma-skrots `origin`), eller variabeln `SAMMA_SKROT_REPO`.
- Mergen gör du. Uppdateringen skriver över hooks och behörigheter, så den ska granskas. Branchen `samma-skrot/uppdatering` skrivs om varje vecka, så committa inte på den.
- Logiken ligger i `scripts/ci-update.sh` här, så den kan ändras utan att flödesfilen i projekten ändras.

## Lägga till en skill eller agent

Innan en ny skill eller agent läggs till kontrolleras att den inte redan finns, under ett annat namn eller som en del av Claude Code:

- **Automatiskt:** när Claude skriver en `SKILL.md` eller en agentfil här kör en hook `scripts/check-skills.mjs`. Den stoppar namnkrockar (även med Claude Codes egna kommandon, som `/debug` och `/design`), formfel och beskrivningar som delar många ord, och påminner om nästa punkt.
- **Syftet:** `agent-granskare` jämför den nya med alla befintliga och med Claude Codes inbyggda skills, och föreslår att slå ihop, avgränsa, godkänna eller ta bort. Den hittar också överlapp som ordjämförelsen missar, till exempel mellan svenska och engelska.
- **I CI:** `node scripts/check-skills.mjs --strict` fäller en PR med krockar eller oförklarade överlapp. Ett avsiktligt par godkänns i `scripts/skills-overlap-ok.json` med ett skäl.
- **Dina personliga skills:** `node scripts/check-skills.mjs ~/.claude/skills` tar med dem i jämförelsen. Ett projekts egna: `node scripts/check-skills.mjs ~/kod/receptappen`. Skills på ditt claude.ai-konto syns inte för skriptet.

Claude Code får nya kommandon ibland. Be Claude uppdatera `scripts/claude-commands.json` från [kommandoreferensen](https://code.claude.com/docs/en/commands) när du uppdaterar Claude Code.

## Uppdatera standarden

1. Ändra här, uppdatera `VERSION` och `CHANGELOG.md`, och committa. CI (`.github/workflows/ci.yml`) kontrollerar varje PR: dolda Unicode-tecken, syntax i hooks och skript, JSON, bash och testerna i `tests/` (`node --test tests/`). Merga inte när den är röd, för då fallerar projektens egen CI efter `--update`.
2. Pusha samma-skrot. Kör sedan i varje projekt, i en vanlig terminal:
   ```bash
   npm run samma-skrot -- --dry-run   # se vad som händer
   npm run samma-skrot                # hämtar senaste samma-skrot och uppdaterar
   git diff                           # granska och committa
   ```
   Skriptet (`scripts/samma-skrot.sh`) hittar samma-skrot via `SAMMA_SKROT_DIR`, sökvägen som `install.sh` sparade i `.claude/.samma-skrot-dir`, eller `~/samma-skrot`. Det gör `git pull --ff-only` där (hoppas över med `-- --no-pull`, eller om klonen har egna ocommittade ändringar), vägrar om projektet har ocommittade ändringar (`-- --force` för att ändå köra) och visar versionen före och efter. Claude kan inte köra det: det står på deny-listan och vägrar när `CLAUDECODE` är satt, eftersom uppdateringen skriver över skyddsräckena. Se beslut 23.

   Projekt som installerades före 4.2.0 saknar skriptet. Kör `~/samma-skrot/install.sh <projekt> --update` en gång, så finns det sedan. Det kommandot fungerar fortfarande som förut.

Vid `--update` skrivs **bara** standardens filer över (listade i `.claude/.standard-manifest`). Filer som tagits bort ur standarden tas också bort. Projektets egna filer (`CLAUDE.md`, `plan/*`, `.github/*`, `docs/adr/*`) och egna skills, agenter och regler med andra namn rörs aldrig. Har du ändrat `settings.json` i projektet sparas din version som `settings.json.bak`. Lägg projektspecifika behörigheter i `.claude/settings.local.json`, eftersom listor slås ihop mellan filerna.

## Anpassa per projekt

**Projektets `CLAUDE.md` har alltid företräde** framför standarden, om struktur, verktyg, språk, arbetssätt och granskare. Standarden är grundnivån, inte ett tak.

### Välj bort delar av standarden

Lägg en fil `.claude/.standard-exclude` i projektet, **innan** du kör `install.sh`. Den innehåller en sökväg eller ett glob-mönster per rad:

```gitignore
# Projektet har egna, skräddarsydda granskare
.claude/agents/security.md
.claude/agents/ui-designer.md
.claude/skills/security-check/*
# Projektet har redan en beslutslogg i docs/beslut.md
.claude/skills/write-adr/*
docs/adr/*
```

Undantagna filer installeras inte. Har de installerats tidigare tas de bort vid nästa `--update`.

### Prettier

Har projektet en `.prettierignore` underhåller `install.sh` ett eget block där med standardens filer. Annars skulle `prettier --check` underkänna dem, eftersom de formateras av standarden och inte av projektets Prettier-inställningar.

| Vill du… | Gör så här |
|---------|-----------|
| Beskriva projektet, domänord, avvikelser | `CLAUDE.md` |
| Ange orubbliga regler eller vilka granskare som är obligatoriska | `CLAUDE.md`, avsnitten "Regler som aldrig bryts" och "Agenter" |
| Lägga till regler bara för det här projektet | `.claude/rules/<eget-namn>.md` (gärna med `paths:`) |
| Lägga till en egen skill eller agent | `.claude/skills/<eget-namn>/`, `.claude/agents/<eget-namn>.md` |
| Avvika från stacken | Skriv det i `CLAUDE.md` + `/write-adr` |
| Ändra något för alla projekt | Ändra här och kör `--update` |

**Regel:** gör agenten samma misstag två gånger? Lägg en rad under "Lärdomar" i `CLAUDE.md`. Gäller lärdomen alla projekt? Flytta den till `template/.claude/rules/standard/`.

## Säkerhet

Hooks och behörighetsregler är **skyddsräcken, inte en säkerhetsgräns**. En agent som kan redigera filer och köra tester kan i princip köra vilken kod som helst. Därför gäller:

- **Kör loopen i en kopia utan riktiga hemligheter**, till exempel en separat klon, en container eller en devcontainer. `auto-pilot.sh` vägrar starta om den hittar `.env`-filer, om du inte sätter `AUTOPILOT_ALLOW_SECRETS=1`.
- **Snäv allow-lista:** bara namngivna npm-skript (`check`, `typecheck`, `lint`, `test`, `dev` …), läsande git-kommandon (`status`, `diff`, `log`, `fetch`, `rev-parse` …), `git switch`/`git checkout -b` och läsande `gh pr`/`gh run` körs utan att fråga. Reglerna finns både som `Bash(…)` och `PowerShell(…)`. Andra skript, som `npm run worker`, frågar först, och i loopen nekas de.
- **Beroenden:** allt som laddas ner passerar npm-vakten (se nedan). `npm uninstall` kräver godkännande, `npm update` och `npm audit fix` är spärrade. `npx` och `npm exec` måste köras med `--no`, så att inget laddas ner.
- **Git:** `git push` kräver godkännande varje gång, och agenten i loopen kan aldrig pusha. I borta-läget pushar skriptet självt efter egna kontroller (se ovan). `--amend`, `--no-verify`, force-operationer, `reset --hard` och `clean` är spärrade.
- **Hemligheter:** `.env`-filer (utom `.env.example`) kan varken läsas, skrivas eller nämnas i Bash-kommandon. Det gäller alla skiftlägen, så `.ENV` på Windows och macOS stoppas också. `git diff --no-index` och `--output`, som kan gå runt skyddet, är spärrade.
- **Loopen** har ingen tillgång till webben (WebFetch, WebSearch) och får bara starta en underagent: `security`, för beroendegranskning. Uppgifter märkta `Säkerhetsgranskning: ja` görs aldrig i loopen. De blockeras och görs interaktivt med projektets säkerhetsgranskare.
- **Hooks stänger vid tvekan:** trasig input blockerar i stället för att släppa igenom. Prettier körs utan shell och med `--`, så att ett filnamn aldrig kan bli ett kommando eller en flagga.
- `scripts/check-hidden-unicode.mjs` stoppar osynliga och dubbelriktade Unicode-tecken ("Trojan Source"), som kan dölja kod eller instruktioner till en AI.
- Kör aldrig `--dangerously-skip-permissions` utanför en container. Granska alltid diffen innan merge.

### npm-vakten: vad som laddas ner

`.claude/hooks/guard-npm.mjs` granskar varje `npm install`, `npm ci`, `npm exec`, `npm create` och `npm update` innan det körs, i både Bash och PowerShell. `npm run`, `npm test` och andra kommandon som inte laddar ner något släpps förbi, även med omdirigeringar (`2>&1 | tail`) eller miljövariabler (`PORT=3001 npm run dev`) i kommandot:

| Fall | Vad händer |
|------|-----------|
| Nytt paket som security-agenten inte granskat i sessionen | **Nekas.** Claude får instruktionen att köra `security` först, med paketets syfte, var det ska användas och vilka alternativ som övervägts. Agenten ser inte konversationen och avvisar om syftet saknas. Agenten kör `node .claude/hooks/package-report.mjs <paket>@<version>`, som hämtar fakta från registret, kontrollerar checksumman och söker i paketets kod efter misstänkta mönster (utan att köra något). Den svarar `BEROENDEGRANSKNING: GODKÄND` eller `AVVISAD` per paket. |
| Granskat och godkänt, **och** på `.claude/trusted-packages.json`, minst 7 dagar gammal version, inga installationsskript, samma utgivare som förra versionen, officiella registret | **Körs utan fråga.** Claude får sammanfattningen och nämner vad som installerades. |
| Granskat och godkänt, men något av kraven ovan uppfylls inte | **Frågar dig**, med en sammanfattning: vad paketet är, licens, ålder, utgivare, nedladdningar, beroenden, installationsskript och varför det inte godkändes automatiskt. I loopen blir det ett nej, och loopen blockerar med sammanfattningen. |
| Avvisat av säkerhetsagenten | **Nekas.** |
| `npm ci` med committad `package.json` och `package-lock.json` | **Körs utan fråga** (inget nytt tillkommer). |
| Samma `namn@version`, eller samma `package.json`-filer och lockfil, som redan installerats i sessionen | **Körs utan fråga.** Det du godkänt en gång frågas inte om igen förrän i nästa session. `.claude/hooks/record-npm.mjs` sparar det efter att kommandot körts, i en fil i systemets temp-mapp. |
| `npm update`, `npm exec` utan `--no` | **Nekas.** Uppdatera ett paket i taget. |
| Git-URL:er, tarbollar, sökvägar, okända flaggor, annat register, `npm_config_*` före `npm`, `$(…)` i ett install-kommando | **Frågar dig.** |

Vakten stänger vid tvekan: kan den inte nå registret eller tolka kommandot frågar den dig i stället för att släppa igenom. Den läser bara säkerhetsagentens eget svar i sessionens transkript, aldrig text som Claude skrivit själv.

**100 % säkert finns inte.** Även välkända paket har kapats (t.ex. `chalk` och `debug` i september 2025). Kraven ovan minskar risken: åldersgränsen ger tid för att kapningar upptäcks och dras tillbaka, utgivarbytet är ett vanligt tecken på kapning, och installationsskript är det vanligaste sättet för skadlig kod att köras. Paketens egna beroenden granskas inte ett och ett. Kör `npm audit --omit=dev` efteråt, och låt Dependabot sköta uppdateringar.

Lägg till egna betrodda paket i projektets `.claude/trusted-packages.local.json` (samma format som standardens lista). Filen redigeras bara av dig, och agenten kan inte ändra den.

Hooks använder exec-formen (`command` + `args`), som kräver en aktuell Claude Code. Kör `claude update` om hooks inte verkar köras.

## Tillägg utanför mallen

Plugins och MCP-servrar uppdateras av sina utgivare utan att passera samma-skrot, så de ligger inte i mallen (beslut 13 och 22). Installera dem på användarnivå när de behövs:

| Tillägg | När | Installera |
|---------|-----|-----------|
| Context7 | aktuell dokumentation för Express 5, Mongoose, TanStack Query, Tailwind v4 m.fl. | `claude mcp add --scope user --transport http context7 https://mcp.context7.com/mcp` |
| MongoDB (officiellt) | schemadesign, queries och prestanda med MongoDB:s egna skills och MCP-server | `/plugin install mongodb@claude-plugins-official`. Låt MCP-servern bara nå en utvecklingsdatabas, aldrig produktion. |
| Stripe (officiellt) | projekt med betalning | `stripe-best-practices`, se [docs.stripe.com/skills](https://docs.stripe.com/skills) |
| Sentry (officiellt) | sätta upp felövervakning | se [getsentry/sentry-for-ai](https://github.com/getsentry/sentry-for-ai) |

Loopen har ingen webbåtkomst och använder dem inte.

## Personliga skills

- `nytt-repo`: skapar ett nytt GitHub-repo med samma-skrot. Lägg upp den på ditt Claude-konto och i `~/.claude/skills/`, så används den både i Claude och i Claude Code.
- `problemlosare`: från problem till enklare lösning och affärskoll.

`personal-skills/` är en plats att versionshantera allmänna skills som inte hör till kodprojekten, t.ex. `problemlosare`. `install.sh` kopierar bara `template/`, så de här hamnar aldrig i ett projekt.

Ändra en skill här och lägg sedan upp den på ditt Claude-konto (Inställningar → Skills), så finns den i alla chattar. Eller kopiera mappen till `~/.claude/skills/` för att använda den i Claude Code överallt.

## Krav

Node.js 26 (se `.nvmrc` i projekten), git, Claude Code. Loopen kräver bash. På Windows: Git Bash eller WSL. Hooks fungerar på alla plattformar.

## Felsökning

| Problem | Lösning |
|---------|---------|
| Skills eller agenter syns inte | Kör `claude` från projektets rot. Nya mappar i `.claude/` kan kräva omstart. |
| Behörigheter frågar ändå | Godkänn mappen (workspace trust). Kör `/status` för att se vilka inställningsfiler som laddats, och `claude doctor` för fel. |
| Kvalitetsgrinden fastnar | Den ger upp efter en fortsättning (`stop_hook_active`). Kör `npm run typecheck` själv för att se felen. |
| Natt-skiftet pushar inte | Läs "Obs" i `plan/nasta-steg.md`: kontrollen säger varför. Pusha själv efter granskning. |
| Loopen gör ingenting | Läs `plan/auto-pilot.log`. Vanligast: inga öppna uppgifter, du står på `main`, eller ocommittade ändringar. |
