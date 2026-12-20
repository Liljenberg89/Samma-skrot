---
name: nytt-repo
description: Skapar ett nytt GitHub-repo med samma-skrot installerat från start, inklusive den veckovisa uppdateringen via GitHub Actions. Använd när användaren ber Claude skapa ett nytt repo, projekt, app eller hemsida som ska ligga på GitHub, även om samma-skrot inte nämns.
---

# Nytt repo med samma-skrot

Varje nytt kodprojekt ska starta med samma-skrot (Filips gemensamma standard: regler, skills, agenter, hooks, CI och veckovis uppdatering). Användaren ska inte behöva be om det.

Gäller inte när användaren uttryckligen vill ha ett repo utan samma-skrot, eller ett repo som inte är ett kodprojekt (anteckningar, dotfiles, data). Fråga om det är oklart.

## 1. Fråga det som behövs, inget mer

Fråga bara det som inte redan framgår, gärna i en fråga med förval:

- **Namn** (kebab-case, t.ex. `receptappen`).
- **Privat eller publikt.** Förval: privat. Skapa aldrig ett publikt repo utan att användaren sagt det.
- **En mening om vad det är**, till repots beskrivning och `CLAUDE.md`.
- **Ägare:** användarens eget konto, om inget annat sägs.

## 2. Hämta senaste samma-skrot

Leta i den här ordningen och använd den första som finns:

1. `$SAMMA_SKROT_DIR`
2. `~/samma-skrot`
3. Klona `https://github.com/Liljenberg89/samma-skrot` till en arbetsmapp (i en molnsession eller om den saknas lokalt).

Finns en lokal klon: kör `git -C <samma-skrot> pull --ff-only` först, om den inte har ocommittade ändringar (då används den som den är, och du säger det). Läs `VERSION`.

## 3. Skapa repot

- Med GitHub CLI: `gh repo create <ägare>/<namn> --private --description "<mening>" --clone`, i mappen där användaren har sina projekt (fråga om du inte vet, lokalt ofta `~/kod`). Byt `--private` mot `--public` bara om användaren bett om det.
- Har sessionen ett eget GitHub-verktyg för att skapa repos, använd det i stället och klona sedan repot.
- Går det inte att skapa repot härifrån: be användaren skapa ett tomt repo på github.com (utan README, licens eller .gitignore), och fortsätt med det namn hen ger.

Standardbranchen ska heta `main`.

## 4. Installera samma-skrot

```bash
cd <repo>
npm init -y && npm pkg set private=true --json && npm pkg set type=module && npm pkg delete main scripts.test
bash <samma-skrot>/install.sh .
```

`package.json` skapas först så att `install.sh` kan lägga in `npm run samma-skrot` och `npm run natt-skift`. `/scaffold-project` fyller på den senare.

Kontrollera att följande finns: `.claude/`, `CLAUDE.md`, `.github/workflows/ci.yml`, `.github/workflows/samma-skrot.yml`, `.github/dependabot.yml`, `.claude/.samma-skrot-source` och skripten `samma-skrot` och `natt-skift` i `package.json`.

Fyll i `CLAUDE.md`: rubriken med projektnamnet och "Vad det är" med användarens mening. Resten fylls av `/grill-me`, `/write-prd` och `/scaffold-project`.

## 5. Commit och push

```bash
git add -A
git commit -m "chore: install samma-skrot <version>"
git push -u origin main
```

Det här är repots första commit och görs därför på `main`. Allt arbete därefter sker på feature-brancher enligt standarden.

## 6. Slå på det som Actions behöver

Den veckovisa uppdateringen öppnar en PR, och det kräver en inställning i repot:

```bash
gh api -X PUT repos/<ägare>/<namn>/actions/permissions/workflow \
  -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true
```

Går det inte (saknad behörighet, eller inget `gh`): be användaren slå på **Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests"**.

Nämn att en secret `SAMMA_SKROT_TOKEN` (fine-grained token med Contents och Pull requests: write för repot) gör att projektets CI startar av sig själv på uppdaterings-PR:erna. Det är valfritt.

## 7. Rapportera

- Länk till repot, privat eller publikt, och samma-skrot-versionen.
- Att uppdateringen körs varje måndag och öppnar en PR när samma-skrot har ändrats, och om inställningen i steg 6 är på eller behöver göras.
- Nästa steg: öppna projektet i Claude Code (`claude` i mappen, godkänn mappen), kör `/scaffold-project`, och sedan `/grill-me <första featuren>`. Erbjud att köra `/scaffold-project` direkt om sessionen kan arbeta i repot.
