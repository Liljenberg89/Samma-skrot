# Ändringslogg

Versionering: MAJOR = ändrad struktur eller arbetsflöde som kräver manuella steg i projekten, MINOR = nya skills, agenter eller regler, PATCH = förtydliganden och buggfixar.

## 1.0.0 – 2026-11-18

Första versionen.

- Regler i `.claude/rules/standard/`: allmänt, backend, frontend, test (sökvägsstyrda).
- Skills: `grill-me`, `write-prd`, `prd-to-tasks`, `implement-task`, `review-branch`, `security-check`, `write-adr`, `scaffold-project`.
- Expertagenter: `architect`, `backend`, `database`, `frontend`, `ui-designer`, `security`, `test-writer`, `devops`, `reviewer`.
- Hooks: skydd av hemligheter och centrala filer, Prettier efter ändring, kvalitetsgrind (typecheck + lint) innan Claude avslutar, lägesbild vid sessionsstart.
- `scripts/ralph.sh`: loop med väntan på sessionsgräns, stopp vid veckogräns, framdriftskontroll.
- CI (GitHub Actions), Dependabot, ADR-mall.
