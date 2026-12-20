#!/usr/bin/env bash
# Nattskift: låt loopen jobba medan du är borta. Samma sak som ./scripts/ralph.sh --borta.
# Hanteras centralt av claude-standard. Ändringar görs där.
#
#   ./scripts/nattskift.sh [MAX_VARV]          standard: 20 varv, stannar vid 90 % av användningsgränsen
#   RALPH_RESUME=1 ./scripts/nattskift.sh      väntar ut gränsen och fortsätter i stället för att stanna
#   caffeinate -i ./scripts/nattskift.sh       Mac: håll datorn vaken
#
# Pushar och öppnar en utkast-PR efter egna kontroller, och skriver plan/nasta-steg.md när den stannar.
# Alla inställningar och avslutningskoder: se scripts/ralph.sh och README ("Nattskift").
set -uo pipefail
export RALPH_LAUNCHER="./scripts/nattskift.sh"
exec "$(dirname "$0")/ralph.sh" --borta "${1:-20}"
