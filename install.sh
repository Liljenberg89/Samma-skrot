#!/usr/bin/env bash
# Installerar eller uppdaterar samma-skrot i ett projekt.
#
#   ./install.sh <projektmapp>                 första installation
#   ./install.sh <projektmapp> --update        uppdatera standarden
#   ./install.sh <projektmapp> --update --dry-run   visa vad som skulle hända
#
# Två sorters filer:
#   CENTRALA  – ägs av standarden och skrivs över vid --update (listas i .claude/.standard-manifest):
#               .claude/rules/standard/**, .claude/hooks/**, standardens skills och agenter,
#               .claude/settings.json, .claude/trusted-packages.json, scripts/auto-pilot.sh, scripts/natt-skift.sh,
#               scripts/check-hidden-unicode.mjs, scripts/check-design-tokens.mjs, scripts/check-push.mjs,
#               scripts/usage-probe.mjs, scripts/samma-skrot.sh, plan/prompt.md, .github/workflows/samma-skrot.yml
#   PROJEKTETS – kopieras bara om de saknas och rörs sedan aldrig:
#               CLAUDE.md, plan/prd.md, plan/tasks.md, plan/progress.md, .github/**, docs/adr/README.md, docs/drift.md
#               (.claude/trusted-packages.local.json skapas av människan och rörs aldrig)
#
# Egna skills/agenter/regler med andra namn än standardens lämnas alltid orörda.
# Delar av standarden som projektet inte vill ha listas i .claude/.standard-exclude (se README).

set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SRC="$ROOT/template"
TARGET="${1:-}"
shift || true
UPDATE=0; DRY=0
for arg in "$@"; do
  case "$arg" in
    --update) UPDATE=1 ;;
    --dry-run) DRY=1 ;;
    *) echo "Okänt argument: $arg"; exit 1 ;;
  esac
done

[ -n "$TARGET" ] || { sed -n '2,16p' "$0"; exit 1; }
[ "$DRY" = 1 ] || mkdir -p "$TARGET"
TARGET="$(cd "$TARGET" 2>/dev/null && pwd || echo "$TARGET")"
[ "$TARGET" != "$ROOT" ] || { echo "Målmappen kan inte vara samma-skrot själv."; exit 1; }

# ---------- Förkontroller (varningar, stoppar inte) ----------
command -v node >/dev/null || echo "VARNING: node saknas. Hooks och projektet kräver Node.js (se .nvmrc)."
command -v git  >/dev/null || echo "VARNING: git saknas."
command -v claude >/dev/null || echo "VARNING: claude (Claude Code) saknas i PATH."

# ---------- Vilka filer är centrala? ----------
is_managed() {
  case "$1" in
    .claude/rules/standard/*|.claude/hooks/*|.claude/skills/*|.claude/agents/*) return 0 ;;
    .claude/settings.json|.claude/trusted-packages.json|.github/workflows/samma-skrot.yml|scripts/auto-pilot.sh|scripts/natt-skift.sh|scripts/samma-skrot.sh|scripts/check-hidden-unicode.mjs|scripts/check-design-tokens.mjs|scripts/check-push.mjs|scripts/usage-probe.mjs|plan/prompt.md) return 0 ;;
    *) return 1 ;;
  esac
}

# ---------- Projektets undantag (.claude/.standard-exclude) ----------
# En sökväg eller ett glob-mönster per rad, t.ex. ".claude/agents/security.md" eller "docs/adr/*".
# Undantagna filer installeras inte, och tas bort vid --update om standarden installerat dem tidigare.
EXCLUDE_FILE="$TARGET/.claude/.standard-exclude"
EXCLUDES=()
if [ -f "$EXCLUDE_FILE" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%%#*}"; line="$(echo "$line" | xargs)"
    [ -n "$line" ] && EXCLUDES+=("$line")
  done < "$EXCLUDE_FILE"
fi
is_excluded() {
  local pattern
  for pattern in ${EXCLUDES[@]+"${EXCLUDES[@]}"}; do
    # shellcheck disable=SC2053 # mönstret ska tolkas som glob
    [[ "$1" == $pattern ]] && return 0
  done
  return 1
}

ALL_FILES=()
SKIPPED=()
while IFS= read -r f; do
  if is_excluded "$f"; then SKIPPED+=("$f"); else ALL_FILES+=("$f"); fi
done < <(cd "$SRC" && find . -type f | sed 's|^\./||' | sort)

MANAGED=()
for f in "${ALL_FILES[@]}"; do is_managed "$f" && MANAGED+=("$f"); done

do_copy() { # src-relativ sökväg
  [ "$DRY" = 1 ] && return 0
  mkdir -p "$TARGET/$(dirname "$1")"
  cp "$SRC/$1" "$TARGET/$1"
}

added=0; updated=0; kept=0; removed=0

# ---------- 1. Ta bort centrala filer som inte längre finns i standarden ----------
MANIFEST="$TARGET/.claude/.standard-manifest"
if [ "$UPDATE" = 1 ] && [ -f "$MANIFEST" ]; then
  while IFS= read -r old; do
    [ -z "$old" ] && continue
    keep=0
    for f in "${MANAGED[@]}"; do [ "$f" == "$old" ] && keep=1 && break; done
    if [ "$keep" = 0 ] && [ -e "$TARGET/$old" ]; then
      if is_excluded "$old"; then echo "  - $old (undantagen i .standard-exclude)"
      else echo "  - $old (borttagen ur standarden)"; fi
      if [ "$DRY" = 0 ]; then
        rm -f "$TARGET/$old"
        # Ta bort mappar som blev tomma (t.ex. en borttagen skill), men aldrig själva projektmappen.
        dir="$(dirname "$TARGET/$old")"
        while [ "$dir" != "$TARGET" ] && rmdir "$dir" 2>/dev/null; do dir="$(dirname "$dir")"; done
      fi
      removed=$((removed + 1))
    fi
  done < "$MANIFEST"
fi

# ---------- 2. Kopiera ----------
for f in "${ALL_FILES[@]}"; do
  if [ ! -e "$TARGET/$f" ]; then
    echo "  + $f"; do_copy "$f"; added=$((added + 1))
  elif [ "$UPDATE" = 1 ] && is_managed "$f"; then
    if ! cmp -s "$SRC/$f" "$TARGET/$f"; then
      if [ "$f" == ".claude/settings.json" ]; then
        echo "  ~ $f (din tidigare version sparas som .claude/settings.json.bak – flytta egna regler till settings.local.json)"
        [ "$DRY" = 1 ] || cp "$TARGET/$f" "$TARGET/$f.bak"
      else
        echo "  ~ $f"
      fi
      do_copy "$f"; updated=$((updated + 1))
    fi
  else
    kept=$((kept + 1))
  fi
done

if [ "$DRY" = 1 ]; then
  echo; echo "Torrkörning: $added nya, $updated uppdaterade, $removed borttagna. Inget har ändrats."
  exit 0
fi

# ---------- 3. Efterarbete ----------
[ -f "$TARGET/scripts/auto-pilot.sh" ] && chmod +x "$TARGET/scripts/auto-pilot.sh"
[ -f "$TARGET/scripts/natt-skift.sh" ] && chmod +x "$TARGET/scripts/natt-skift.sh"
[ -f "$TARGET/scripts/samma-skrot.sh" ] && chmod +x "$TARGET/scripts/samma-skrot.sh"
printf '%s\n' "${MANAGED[@]}" > "$MANIFEST"

# Centrala filer formateras av standarden, inte av projektets Prettier-inställningar.
# Finns .prettierignore underhålls ett eget block där, så att `prettier --check` inte fallerar.
if [ -f "$TARGET/.prettierignore" ]; then
  start="# >>> samma-skrot (hanteras av install.sh)"
  end="# <<< samma-skrot"
  tmp="$(mktemp)"
  # Ta bort ett tidigare block och avslutande tomma rader innan blocket läggs till igen.
  # Block från tiden då repot hette claude-standard tas också bort.
  awk -v s="$start" -v e="$end" -v os="# >>> claude-standard (hanteras av install.sh)" -v oe="# <<< claude-standard" '
    $0==s || $0==os {skip=1} !skip {lines[++n]=$0} $0==e || $0==oe {skip=0}
    END { while (n>0 && lines[n] ~ /^[ \t]*$/) n--; for (i=1; i<=n; i++) print lines[i] }
  ' "$TARGET/.prettierignore" > "$tmp"
  cat "$tmp" > "$TARGET/.prettierignore"
  rm -f "$tmp"
  {
    echo; echo "$start"
    printf '%s\n' "${MANAGED[@]}"
    echo "$end"
  } >> "$TARGET/.prettierignore"
fi

version="$(cat "$ROOT/VERSION" 2>/dev/null || echo "okänd")"
sha="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo "ej-git")"
echo "$version ($sha)" > "$TARGET/.claude/.standard-version"
# Var samma-skrot ligger på den här datorn, för npm run samma-skrot. Ignoreras av git, eftersom sökvägen skiljer mellan datorer.
echo "$ROOT" > "$TARGET/.claude/.samma-skrot-dir"
# Varifrån samma-skrot hämtas på GitHub, för den veckovisa uppdateringen (.github/workflows/samma-skrot.yml). Committas.
remote="$(git -C "$ROOT" remote get-url origin 2>/dev/null || true)"
source_repo="$(printf '%s' "$remote" | sed -nE 's#^(https://github\.com/|git@github\.com:|ssh://git@github\.com/)([^/]+/[^/]+)$#\2#p' | sed -E 's#\.git$##')"
if [ -n "$source_repo" ]; then
  echo "$source_repo" > "$TARGET/.claude/.samma-skrot-source"
fi

# npm run natt-skift: läggs till i projektets package.json om det saknas. Ett befintligt skript med samma namn rörs inte.
if [ -f "$TARGET/package.json" ] && [ -f "$TARGET/scripts/natt-skift.sh" ] && command -v npm >/dev/null; then
  if [ "$(cd "$TARGET" && npm pkg get scripts.natt-skift 2>/dev/null)" = "{}" ]; then
    (cd "$TARGET" && npm pkg set "scripts.natt-skift=bash scripts/natt-skift.sh") && echo "  + package.json: scripts.natt-skift"
  fi
fi
# npm run samma-skrot: uppdaterar standarden. Samma villkor som ovan.
if [ -f "$TARGET/package.json" ] && [ -f "$TARGET/scripts/samma-skrot.sh" ] && command -v npm >/dev/null; then
  if [ "$(cd "$TARGET" && npm pkg get scripts.samma-skrot 2>/dev/null)" = "{}" ]; then
    (cd "$TARGET" && npm pkg set "scripts.samma-skrot=bash scripts/samma-skrot.sh") && echo "  + package.json: scripts.samma-skrot"
  fi
fi

touch "$TARGET/.gitignore"
for line in "plan/auto-pilot.log" "plan/nasta-steg.md" ".claude/settings.local.json" ".claude/settings.json.bak" ".claude/.samma-skrot-dir"; do
  grep -qxF "$line" "$TARGET/.gitignore" || echo "$line" >> "$TARGET/.gitignore"
done

echo
echo "samma-skrot $version ($sha): $added nya, $updated uppdaterade, $removed borttagna, $kept orörda, ${#SKIPPED[@]} undantagna."
if [ "$UPDATE" = 0 ]; then
  cat <<EOF

Nästa steg:
  cd "$TARGET"
  git init   # om det inte redan är ett repo
  claude     # starta Claude Code och godkänn mappen (workspace trust)
  /scaffold-project            # om projektet är tomt
  /grill-me <din första feature>
EOF
else
  echo "Granska ändringarna med 'git diff' i projektet och committa: chore: update samma-skrot to $version"
  echo "Nästa gång räcker det med 'npm run samma-skrot' i projektet."
fi
