# Ändringslogg

Versionering: MAJOR = ändrad struktur eller arbetsflöde som kräver manuella steg i projekten, MINOR = nya skills, agenter eller regler, PATCH = förtydliganden och buggfixar.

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
- **Rättat:** arbetsflödet i reglerna hänvisade till `/review` i stället för `/review-branch`.
- **Rättat:** formatexemplet i `plan/tasks.md` räknades som en öppen uppgift, så loopen kunde starta på en tom lista och lägesbilden visade fel. Kryssrutor i HTML-kommentarer ignoreras nu, och mallen har inget exempel.

## 1.0.0 – 2026-11-18

Första versionen.

- Regler i `.claude/rules/standard/`: allmänt, backend, frontend, test (sökvägsstyrda).
- Skills: `grill-me`, `write-prd`, `prd-to-tasks`, `implement-task`, `review-branch`, `security-check`, `write-adr`, `scaffold-project`.
- Expertagenter: `architect`, `backend`, `database`, `frontend`, `ui-designer`, `security`, `test-writer`, `devops`, `reviewer`.
- Hooks: skydd av hemligheter och centrala filer, Prettier efter ändring, kvalitetsgrind (typecheck + lint) innan Claude avslutar, lägesbild vid sessionsstart.
- `scripts/ralph.sh`: loop med väntan på sessionsgräns, stopp vid veckogräns, framdriftskontroll.
- CI (GitHub Actions), Dependabot, ADR-mall.
