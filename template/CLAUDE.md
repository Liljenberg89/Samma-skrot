# <Projektnamn>

<!--
  Projektets egen fil. Skrivs aldrig över när standarden uppdateras.
  Den gemensamma standarden laddas automatiskt från .claude/rules/standard/.
  Håll filen kort (under ~100 rader). Den läses in i varje session.
-->

## Vad det är

_En till två meningar: vad projektet gör och för vem._

## Regler som aldrig bryts

_De få regler som gäller utan undantag, t.ex. kring personuppgifter, betalning eller säkerhet. Skriv "Inga utöver standarden" om inga tillkommer._

- Exempel: "Lösenord lagras aldrig i klartext, inte heller i loggar eller felmeddelanden."

Vill du bryta mot en regel? Säg det och fråga först.

## Avvikelser från standarden

_T.ex. "ingen backend", "PostgreSQL i stället för MongoDB (se docs/adr/0002)". Skriv "Inga" om inga._

## Domänbegrepp

_Ord som betyder något speciellt i det här projektet, t.ex. "Recept = …, Samling = …"._

## Agenter

_Vilka agenter som används till vad, och vilka granskare som **måste** köras innan en PR öppnas, för vilka sorters ändringar. Rätta fynden, eller skriv i PR:en varför de inte rättas._

- `security` för allt som rör inloggning, betalning, personuppgifter eller beroenden.
- `ui-designer` för allt som syns på sidan.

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
