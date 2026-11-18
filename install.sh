#!/usr/bin/env bash
# Installerar eller uppdaterar claude-standard i ett projekt.
#
#   ./install.sh <projektmapp>                 första installation
#   ./install.sh <projektmapp> --update        uppdatera standarden
#   ./install.sh <projektmapp> --update --dry-run   visa vad som skulle hända
#
# Två sorters filer:
#   CENTRALA  – ägs av standarden och skrivs över vid --update (listas i .claude/.standard-manifest):
#               .claude/rules/standard/**, .claude/hooks/**, standardens skills och agenter,
#               .claude/settings.json, scripts/ralph.sh, plan/prompt.md
#   PROJEKTETS – kopieras bara om de saknas och rörs sedan aldrig:
#               CLAUDE.md, plan/prd.md, plan/tasks.md, plan/progress.md, .github/**, docs/adr/README.md
#
# Egna skills/agenter/regler med andra namn än standardens lämnas alltid orörda.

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

[ -n "$TARGET" ] || { sed -n '2,15p' "$0"; exit 1; }
[ "$DRY" = 1 ] || mkdir -p "$TARGET"
TARGET="$(cd "$TARGET" 2>/dev/null && pwd || echo "$TARGET")"
[ "$TARGET" != "$ROOT" ] || { echo "Målmappen kan inte vara claude-standard själv."; exit 1; }

# ---------- Förkontroller (varningar, stoppar inte) ----------
command -v node >/dev/null || echo "VARNING: node saknas. Hooks och projektet kräver Node.js (se .nvmrc)."
command -v git  >/dev/null || echo "VARNING: git saknas."
command -v claude >/dev/null || echo "VARNING: claude (Claude Code) saknas i PATH."

# ---------- Vilka filer är centrala? ----------
is_managed() {
  case "$1" in
    .claude/rules/standard/*|.claude/hooks/*|.claude/skills/*|.claude/agents/*) return 0 ;;
    .claude/settings.json|scripts/ralph.sh|plan/prompt.md) return 0 ;;
    *) return 1 ;;
  esac
}

ALL_FILES=()
while IFS= read -r f; do ALL_FILES+=("$f"); done < <(cd "$SRC" && find . -type f | sed 's|^\./||' | sort)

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
      echo "  - $old (borttagen ur standarden)"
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
chmod +x "$TARGET/scripts/ralph.sh"
printf '%s\n' "${MANAGED[@]}" > "$MANIFEST"

version="$(cat "$ROOT/VERSION" 2>/dev/null || echo "okänd")"
sha="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo "ej-git")"
echo "$version ($sha)" > "$TARGET/.claude/.standard-version"

touch "$TARGET/.gitignore"
for line in "plan/ralph.log" ".claude/settings.local.json" ".claude/settings.json.bak"; do
  grep -qxF "$line" "$TARGET/.gitignore" || echo "$line" >> "$TARGET/.gitignore"
done

echo
echo "claude-standard $version ($sha): $added nya, $updated uppdaterade, $removed borttagna, $kept orörda."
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
  echo "Granska ändringarna med 'git diff' i projektet och committa: chore: update claude-standard to $version"
fi
