# claude-standard

Min gemensamma standard för projekt som byggs med Claude Code: samma stack, struktur, arbetsflöde och kvalitetskrav i varje projekt, med skills, expertagenter och hooks som ser till att de följs.

**Stack:** React + Vite + TypeScript · Express 5 · MongoDB/Mongoose · zod · Vitest · npm workspaces · Node 26 LTS

---

## Innehåll

```
claude-standard/
├── install.sh                 installerar/uppdaterar i ett projekt
├── VERSION, CHANGELOG.md
├── docs/decisions.md          varför repot ser ut som det gör
└── template/                  det som hamnar i projektet
    ├── CLAUDE.md                          projektets egen fil (rörs aldrig vid uppdatering)
    ├── .claude/
    │   ├── settings.json                  behörigheter + hooks
    │   ├── rules/standard/                regler som laddas automatiskt
    │   │   ├── general.md                 stack, struktur, principer, arbetsflöde, git
    │   │   ├── backend.md                 (apps/api) lager, API, säkerhet, drift, Mongoose
    │   │   ├── frontend.md                (apps/web) komponenter, TanStack Query, a11y, design
    │   │   └── testing.md                 (testfiler) testnivåer och regler
    │   ├── skills/
    │   │   ├── grill-me/                  /grill-me – intervju tills idén är tydlig
    │   │   ├── write-prd/                 /write-prd – plan/prd.md
    │   │   ├── prd-to-tasks/              /prd-to-tasks – plan/tasks.md i vertikala skivor
    │   │   ├── implement-task/            /implement-task – test → kod → check → commit
    │   │   ├── review-branch/             /review-branch – granskning via reviewer-agenten
    │   │   ├── security-check/            /security-check – granskning via security-agenten
    │   │   ├── write-adr/                 /write-adr – dokumentera arkitekturbeslut
    │   │   └── scaffold-project/          /scaffold-project – projektskelett
    │   ├── agents/                        expertagenter (se nedan)
    │   └── hooks/                         Node-skript (se nedan)
    ├── plan/                              prd.md, tasks.md, progress.md, prompt.md
    ├── scripts/ralph.sh                   loopen
    ├── scripts/check-hidden-unicode.mjs   stoppar dolda Unicode-tecken
    ├── docs/adr/                          arkitekturbeslut
    └── .github/                           CI + Dependabot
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
| Före filändring | Blockerar ändringar i `.env*` (utom `.env.example`), `package-lock.json`, `.git/` och standardens egna filer. |
| Efter filändring | Formaterar filen med projektets Prettier (om det är installerat). |
| När Claude är klar | Har kod ändrats körs `typecheck` och `lint`. Fallerar de måste Claude fixa felen innan den får sluta. |

Stäng tillfälligt av kvalitetsgrinden: `CLAUDE_SKIP_QUALITY_GATE=1 claude`. Behöver du ändra standardens filer i ett projekt: `CLAUDE_STANDARD_EDIT=1 claude`. Gör det helst i det här repot i stället.

---

## Kom igång

1. **Lägg repot på GitHub** (privat räcker) och klona det en gång:
   ```bash
   git clone git@github.com:<du>/claude-standard.git ~/claude-standard
   ```
2. **Installera i ett projekt** (nytt eller befintligt):
   ```bash
   mkdir ~/kod/receptappen && ~/claude-standard/install.sh ~/kod/receptappen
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
./scripts/ralph.sh 1                    # ett varv, granska resultatet
./scripts/ralph.sh 5                    # fler varv
caffeinate -i ./scripts/ralph.sh 20     # Mac: över natten, väntar ut sessionsgränsen
```
Avsluta med:
```text
/review-branch
/security-check        # om featuren rör inloggning, behörighet, betalning eller personuppgifter
```
Pusha och öppna en PR själv. CI kör samma `npm run check` som lokalt.

## Loopen på Pro-planen

- Pro har en sessionsgräns (femtimmarsfönster) och en veckogräns, och de delas mellan Claude och Claude Code. Loopen äter av samma kvot som dina vanliga chattar.
- Vid sessionsgräns (`You've hit your session limit · resets …`) väntar skriptet 30 minuter åt gången och fortsätter sedan på samma uppgift.
- Vid veckogräns stoppar skriptet direkt.
- Det stoppar också om agenten säger `<BLOCKERAD>` eller om två varv i rad inte ger någon commit.
- Kör det i `tmux` eller med `caffeinate` (Mac) så att det överlever en stängd terminal eller viloläge.
- Alternativ för interaktivt arbete: desktop-appens Code-flik har **Auto-continue when limits reset** för sessionsgränsen.
- Kör `/usage` i Claude Code för att se hur mycket du har kvar.

## Uppdatera standarden

1. Ändra här, uppdatera `VERSION` och `CHANGELOG.md`, och committa.
2. I varje projekt:
   ```bash
   ~/claude-standard/install.sh ~/kod/receptappen --update --dry-run   # se vad som händer
   ~/claude-standard/install.sh ~/kod/receptappen --update
   cd ~/kod/receptappen && git diff                                    # granska och committa
   ```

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
| Lägga till regler bara för det här projektet | `.claude/rules/<eget-namn>.md` (gärna med `paths:`) |
| Lägga till en egen skill eller agent | `.claude/skills/<eget-namn>/`, `.claude/agents/<eget-namn>.md` |
| Avvika från stacken | Skriv det i `CLAUDE.md` + `/write-adr` |
| Ändra något för alla projekt | Ändra här och kör `--update` |

**Regel:** gör agenten samma misstag två gånger? Lägg en rad under "Lärdomar" i `CLAUDE.md`. Gäller lärdomen alla projekt? Flytta den till `template/.claude/rules/standard/`.

## Säkerhet

- Agenten kan inte läsa `.env` eller köra `git reset --hard`, `git clean` eller `rm -rf` (deny-regler), och kan inte skriva i hemlighetsfiler (hook).
- `git push` kräver ditt godkännande varje gång (ask-regel). I loopen finns ingen som kan godkänna, så där nekas push alltid.
- `scripts/check-hidden-unicode.mjs` stoppar osynliga och dubbelriktade Unicode-tecken ("Trojan Source"), som kan dölja kod eller instruktioner till en AI. Den körs i CI och kan läggas till i `npm run check`.
- Deny-regler och hooks är skyddsräcken, inte en säkerhetsgräns. Kör aldrig `--dangerously-skip-permissions` utanför en container eller sandlåda.
- Loopen kräver feature-branch och rent arbetsträd, och committar bara lokalt. Allt granskas av dig innan push.
- Granska alltid diffen innan merge, särskilt efter loopkörningar.

## Krav

Node.js 26 (se `.nvmrc` i projekten), git, Claude Code. Loopen kräver bash. På Windows: Git Bash eller WSL. Hooks fungerar på alla plattformar.

## Felsökning

| Problem | Lösning |
|---------|---------|
| Skills eller agenter syns inte | Kör `claude` från projektets rot. Nya mappar i `.claude/` kan kräva omstart. |
| Behörigheter frågar ändå | Godkänn mappen (workspace trust). Kör `/status` för att se vilka inställningsfiler som laddats, och `claude doctor` för fel. |
| Kvalitetsgrinden fastnar | Den ger upp efter en fortsättning (`stop_hook_active`). Kör `npm run typecheck` själv för att se felen. |
| Loopen gör ingenting | Läs `plan/ralph.log`. Vanligast: inga öppna uppgifter, du står på `main`, eller ocommittade ändringar. |
