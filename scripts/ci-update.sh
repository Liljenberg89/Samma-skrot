#!/usr/bin/env bash
# Körs av projektens .github/workflows/samma-skrot.yml (den veckovisa uppdateringen), från en färsk klon av samma-skrot.
# Uppdaterar projektet med install.sh --update och skriver en PR-text. Ligger här, inte i projekten,
# så att logiken kan ändras utan att flödesfilen i varje projekt behöver ändras.
#
#   scripts/ci-update.sh <projektmapp> <utmapp>
#
# Skriver till $GITHUB_OUTPUT (eller <utmapp>/output om den inte är satt): changed=true|false, before, after.
# Skriver <utmapp>/body.md med versionerna, utdata från install.sh och ändringsloggen sedan den installerade versionen.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROJECT="${1:?projektmapp saknas}"
OUT="${2:?utmapp saknas}"
mkdir -p "$OUT"
OUTPUT="${GITHUB_OUTPUT:-$OUT/output}"

before="$(cut -d' ' -f1 "$PROJECT/.claude/.standard-version" 2>/dev/null || echo okänd)"
after="$(cat "$ROOT/VERSION")"
bash "$ROOT/install.sh" "$PROJECT" --update | tee "$OUT/install.log"

# Versionsfilerna ändras vid varje commit i samma-skrot. Bara de räcker inte för en PR.
changed="$(git -C "$PROJECT" status --porcelain | grep -vE ' \.claude/\.(standard-version|samma-skrot-source)$' || true)"
if [ -z "$changed" ]; then
  echo "Inget i standarden har ändrats ($before)."
  echo "changed=false" >> "$OUTPUT"
  exit 0
fi
{
  echo "changed=true"
  echo "before=$before"
  echo "after=$after"
} >> "$OUTPUT"

# Ändringsloggen för versionerna efter den installerade.
awk -v old="$before" 'index($0, "## " old " ") == 1 { exit } /^## / { p = 1 } p' "$ROOT/CHANGELOG.md" > "$OUT/notes.md"
{
  echo "Veckovis uppdatering av samma-skrot: **$before → $after**."
  echo
  echo "Granska diffen innan merge: uppdateringen skriver över standardens hooks, behörigheter och skript."
  echo "Står det manuella steg i ändringsloggen nedan, gör dem i samma PR eller efter merge."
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
