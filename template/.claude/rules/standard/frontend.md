---
paths:
  - "apps/web/**"
  - "client/**"
  - "web/**"
  - "frontend/**"
---

# Frontendstandard (React + Vite + TypeScript)

## Struktur

```
apps/web/src/
  features/<feature>/
    api.ts              anrop mot backend, typade med shared-typer
    queries.ts          TanStack Query-hooks: useRecipes(), useCreateRecipe() …
    components/         presentationskomponenter för featuren
    <Feature>Page.tsx   kopplar ihop queries och komponenter (route-nivå)
  components/ui/        delade, generiska UI-komponenter (Button, Input, Dialog …)
  lib/                  api-klient, hjälpfunktioner
  styles/               designtokens (CSS custom properties) och globala stilar
  routes.tsx            routing
```

## Komponenter

- Funktionella komponenter och hooks. Props typas med en `interface <Namn>Props`.
- **Presentationskomponenter** tar data via props och är rena. **Sidkomponenter** hämtar data och hanterar tillstånd.
- En komponent per fil, namngiven som filen. Named exports.
- Undvik `useEffect` för att härleda data. Räkna ut det i render. `useEffect` är för synk mot externa system.
- Varje vy hanterar alla tillstånd: **laddar, tomt, fel, klart**.

## Data och tillstånd

- **Serverdata** hanteras med TanStack Query, inte `useEffect` + `useState`. Query keys samlas per feature (`recipeKeys.all`, `recipeKeys.detail(id)`).
- Mutationer invaliderar berörda queries. Optimistiska uppdateringar bara där det märkbart förbättrar upplevelsen.
- **UI-tillstånd** hålls lokalt (`useState`/`useReducer`). Lyft det bara så högt som behövs. Använd Context för få, sällan ändrade värden (tema, inloggad användare), inte som global store.
- **URL-tillstånd**: filter, sortering, paginering och valda flikar ligger i URL:en (search params) så att de går att länka och laddas om.
- Formulär: kontrollerade komponenter. Validera med samma zod-schema som backend. Visa fel vid fältet.

## Design och tillgänglighet

- Följ designtokens i `styles/tokens.css` (färg, typografi, spacing, radie, skugga). Inga hårdkodade färger eller pixelvärden utanför tokens.
- Semantisk HTML först: `button` för handlingar, `a` för navigering, rubriker i ordning, `label` kopplade till fält.
- Allt ska gå att använda med tangentbord, med synlig fokusmarkering. Dialoger fångar fokus och stängs med Esc.
- Kontrast minst WCAG 2.2 AA. Bilder har `alt`. Ikonknappar har `aria-label`.
- Mobil först. Testa vid 360 px, 768 px och 1280 px.
- Respektera `prefers-reduced-motion` och `prefers-color-scheme` om temat stöder det.

## Undvik generisk AI-design

Gränssnitt som ser maskingenererade ut har samma kännetecken. Undvik dem från början. `/polish-ui` städar en vy som redan har dem.

- **Färg:** en neutral skala och en accentfärg som används sparsamt (primär handling, markering, den siffra som spelar roll). Inga gradienter mellan kulörer på ytor, ingen gradienttext, inga färgade glöd- eller skuggeffekter och inga dekorativa färgfläckar bakom innehållet. Ramar är diskreta hårlinjer.
- **Spacing:** alla avstånd ligger på 4 px-rutnätet och tas från tokens. Lika saker har lika mått. Avståndet inom en grupp är mindre än mellan grupper. Inga engångsvärden som `mt-[13px]`.
- **Ikoner:** en ikonuppsättning (projektets, annars lucide) med en storlek och en linjebredd. Ikoner har textens färg. Inga emoji som ikoner eller som dekoration i etiketter.
- **Typografi:** några få steg ur typskalan och vikterna 400 och 500, med 600 sparsamt. Hierarki skapas med storlek och färg, inte med fetstil. Meningsversal, inte VERSALA etiketter med spärrning. Siffror har `tabular-nums` och ett enda format.
- **Text:** rubriker säger vad produkten gör och för vem. Inga utropstecken, inga hälsningsrubriker ("Välkommen tillbaka! 👋"), inga hypeord (sömlös, superladda, magisk, AI-driven) och inga påståenden som inte går att belägga. Etiketter och knappar är korta och utan punkt. En förändring säger vad den jämförs med ("+12 % mot förra månaden"). Exempeldata ser verklig ut.
- **Detaljer:** inre radie = yttre radie minus utfyllnaden emellan. Allt är inte pills. Inga "Nytt ✨"- eller "PRO"-märken som produkten inte behöver. Statistikkort har en etikett, en siffra och en förändring, utan dekorativa minidiagram. Ett diagram har en accentfärg, på det som spelar roll.
- **Rörelse:** inget som loopar utan anledning (`animate-pulse` på något som inte är live), ingen `transition-all` och ingen `hover:scale` på kort. Animera `transform`, `opacity` och färger, aldrig layoutegenskaper.
- **Bilder:** ingen dekorativ fyllnad som blanka klot, nebulosor, glödande rutnät eller robotar. Visa produkten i stället.

## Prestanda och säkerhet

- Koddela per route (`lazy()` + `Suspense`).
- Endast `VITE_`-variabler exponeras för klienten, och de är **publika**. Lägg aldrig hemligheter i frontend.
- Rendera aldrig användarinnehåll med `dangerouslySetInnerHTML` utan sanering (DOMPurify).
- Autentisering via httpOnly-cookies från backend. Spara inga tokens i localStorage.
