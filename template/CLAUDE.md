# <Projektnamn>

<!--
  Projektets egen fil. Skrivs aldrig över när standarden uppdateras.
  Den gemensamma standarden laddas automatiskt från .claude/rules/standard/.
  Håll filen kort (under ~100 rader). Den läses in i varje session.
-->

## Vad det är

_En till två meningar: vad projektet gör och för vem._

## Avvikelser från standarden

_T.ex. "ingen backend", "PostgreSQL i stället för MongoDB (se docs/adr/0002)". Skriv "Inga" om inga._

## Domänbegrepp

_Ord som betyder något speciellt i det här projektet, t.ex. "Recept = …, Samling = …"._

## Lokalt

```bash
docker compose up -d     # MongoDB
cp .env.example .env     # första gången
npm run dev
```

## Lärdomar

<!--
  Lägg till en rad när agenten gör samma misstag två gånger.
  Gäller lärdomen alla projekt? Flytta den till claude-standard i stället.
-->
