#!/usr/bin/env bash
# Körs av projektens .github/workflows/samma-skrot.yml (den veckovisa uppdateringen), från en färsk klon av samma-skrot.
# Uppdaterar projektet med install.sh --update och skriver en PR-text. Ligger här, inte i projekten,
# så att logiken kan ändras utan att flödesfilen i varje projekt behöver ändras.
#
#   scripts/ci-update.sh <projektmapp> <utmapp>
#
# Skriver till $GITHUB_OUTPUT (eller <utmapp>/output om den inte är satt): changed=true|false, before, after, check.
# Skriver <utmapp>/body.md med versionerna, resultatet av npm run check, utdata från install.sh och ändringsloggen
# sedan den installerade versionen.
#
# Uppdaterar aldrig bakåt: har projektet en nyare version än samma-skrot (t.ex. installerat från en gren som inte
# mergats än) görs ingenting. Projektets CI startar inte på PR:er som flödet skapar med sin egen token, så
# npm run check körs här och resultatet skrivs i PR:en. SAMMA_SKROT_SKIP_CHECK=1 hoppar över det.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROJECT="${1:?projektmapp saknas}"
OUT="${2:?utmapp saknas}"
mkdir -p "$OUT"
OUTPUT="${GITHUB_OUTPUT:-$OUT/output}"

before="$(cut -d' ' -f1 "$PROJECT/.claude/.standard-version" 2>/dev/null || echo okänd)"
after="$(cat "$ROOT/VERSION")"

# Aldrig bakåt. sort -V jämför versionsnummer, och "okänd" sorteras före alla siffror.
if [ "$before" != "okänd" ] && [ "$before" != "$after" ] \
  && [ "$(printf '%s\n%s\n' "$before" "$after" | sort -V | tail -n 1)" = "$before" ]; then
  echo "Projektet har $before, som är nyare än samma-skrots $after. Uppdaterar inte bakåt."
  echo "changed=false" >> "$OUTPUT"
  exit 0
fi

bash "$ROOT/install.sh" "$PROJECT" --update | tee "$OUT/install.log"

# Versionsfilerna ändras vid varje commit i samma-skrot. Bara de räcker inte för en PR.
changed="$(git -C "$PROJECT" status --porcelain | grep -vE ' \.claude/\.(standard-version|samma-skrot-source)$' || true)"
if [ -z "$changed" ]; then
  echo "Inget i standarden har ändrats ($before)."
  echo "changed=false" >> "$OUTPUT"
  exit 0
fi
# npm run check, eftersom projektets CI inte startar av sig själv på PR:en.
check="skipped"
if [ "${SAMMA_SKROT_SKIP_CHECK:-}" = "1" ]; then
  echo "Hoppar över npm run check (SAMMA_SKROT_SKIP_CHECK=1)." > "$OUT/check.log"
elif [ ! -f "$PROJECT/package-lock.json" ] || ! (cd "$PROJECT" && npm pkg get scripts.check | grep -q '"'); then
  echo "Projektet är inte uppsatt än (package-lock.json eller npm run check saknas)." > "$OUT/check.log"
elif (cd "$PROJECT" && npm ci --no-audit --no-fund > "$OUT/npm-ci.log" 2>&1 && npm run check > "$OUT/check-full.log" 2>&1); then
  check="success"
  tail -n 15 "$OUT/check-full.log" > "$OUT/check.log"
else
  check="failure"
  if [ -s "$OUT/check-full.log" ]; then tail -n 60 "$OUT/check-full.log"; else tail -n 60 "$OUT/npm-ci.log"; fi > "$OUT/check.log"
fi

{
  echo "changed=true"
  echo "before=$before"
  echo "after=$after"
  echo "check=$check"
} >> "$OUTPUT"

# Ändringsloggen för versionerna efter den installerade.
awk -v old="$before" 'index($0, "## " old " ") == 1 { exit } /^## / { p = 1 } p' "$ROOT/CHANGELOG.md" > "$OUT/notes.md"
{
  echo "Veckovis uppdatering av samma-skrot: **$before → $after**."
  echo
  echo "Granska diffen innan merge: uppdateringen skriver över standardens hooks, behörigheter och skript."
  echo "Står det manuella steg i ändringsloggen nedan, gör dem i samma PR eller efter merge."
  echo
  case "$check" in
    success) echo "✅ \`npm run check\` gick igenom med uppdateringen." ;;
    failure) echo "❌ \`npm run check\` fallerade med uppdateringen. Sista raderna:" ;;
    *) echo "➖ \`npm run check\` kördes inte: $(cat "$OUT/check.log")" ;;
  esac
  if [ "$check" != "skipped" ]; then
    echo
    echo '```'
    cat "$OUT/check.log"
    echo '```'
  fi
  echo
  echo "Projektets CI startar inte av sig själv på PR:er från flödet, om inte secreten \`SAMMA_SKROT_TOKEN\` finns. Stäng och öppna PR:en igen för att köra den."
  echo
  echo '<details><summary>Utdata från install.sh</summary>'
  echo
  echo '```'
  cat "$OUT/install.log"
  echo '```'
  echo '</details>'
  echo
  echo "## Ändringslogg"
  echo
  if [ -s "$OUT/notes.md" ]; then
    # Rubrikerna blir underrubriker under "Ändringslogg".
    sed 's/^## /### /' "$OUT/notes.md"
  else
    echo "_Hittade inte $before i ändringsloggen. Läs den i samma-skrot._"
  fi
} > "$OUT/body.md"
