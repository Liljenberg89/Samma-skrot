# Designbeslut för samma-skrot

Kort motivering till de val som formar repot, så att du (och Claude) vet varför det ser ut som det gör innan något ändras.

## 1. Kopieras in i varje projekt, distribueras inte som plugin

**Beslut:** `install.sh` kopierar in `.claude/` och några projektfiler. Uppdatering sker med `--update`.

**Varför:** Filerna committas i varje projekt och fungerar därför överallt: i terminalen, i desktop-appen, i `claude -p` (loopen) och i molnsessioner på claude.ai/code. Plugins från lokala inställningar laddas inte i molnsessioner, och plugin-skills får prefix (`/standard:grill-me`). Regler (`.claude/rules/`) och `CLAUDE.md` kan inte heller levereras av ett plugin. Kopiering gör också varje projekts version av standarden synlig i git.

**Nackdel:** Uppdateringar måste köras per projekt. Det hanteras med manifest och versionsstämpel. Om du får många projekt eller ett team kan skills och agenter flyttas till ett plugin, medan regler och hooks ligger kvar som kopior.

## 2. Regler i `.claude/rules/standard/`, inte en stor CLAUDE.md

**Varför:** Claude Code laddar regelfiler automatiskt, och de med `paths` laddas bara när Claude läser filer i det området (backend- eller frontendregler). Det sparar kontext och användning, vilket spelar roll på Pro. `CLAUDE.md` förblir projektets egen, kort och säker att redigera.

## 3. Hooks i Node, exec-form

**Varför:** Node finns alltid i de här projekten, fungerar på Mac, Linux och Windows och behöver inte `jq`. Exec-form (`command` + `args`) undviker skal-quoting av sökvägar.

## 4. Kvalitetsgrind i Stop-hooken: typecheck + lint, inte tester

**Varför:** Stop körs efter varje svar. Typecheck och lint är snabba och fångar det mesta som agenter slarvar med. Tester körs i `/implement-task`, före varje commit och i CI. Grinden körs bara när kodfiler har ocommittade ändringar och respekterar `stop_hook_active` för att undvika oändliga loopar.

## 5. Läsande granskare, skrivande specialister

**Varför:** `architect`, `security` och `reviewer` har inga skrivverktyg. En granskare som också fixar tappar oberoendet och gör diffen svår att följa. Specialisterna (`backend`, `frontend`, `database`, `ui-designer`, `devops`, `test-writer`) får skriva inom sitt område.

`ui-designer` har två roller, eftersom `CLAUDE.md`-mallen pekar ut den som obligatorisk granskare för allt som syns. När den körs som granskare ändrar den inga filer och svarar i ett fast format.

**Begränsning:** de läsande agenterna har `Bash`, och `Bash` kan skriva filer. Det är alltså instruktionen "ändrar inga filer" som håller dem läsande, inte verktygslistan.

## 6. Namn som inte krockar med inbyggda kommandon

`/review-branch` och `/security-check` i stället för `/review` och `/security-review`, som finns inbyggt i Claude Code.

## 7. Loopen är konservativ som standard

Fem varv, kräver feature-branch och rent arbetsträd, stoppar efter två varv utan commit, stoppar direkt vid veckogräns, pushar aldrig. Borta-läget (beslut 16) är ett uttryckligt val, inte standard. Det är lättare att släppa på försiktigheten när du litar på flödet än att städa upp efter en loop som spårat ur.

## 8. Projektet har företräde, och delar kan väljas bort

**Beslut:** Projektets `CLAUDE.md` går före standarden. Delar som inte passar listas i `.claude/.standard-exclude`.

**Varför:** Första riktiga installationen (Skissboken) visade att ett moget projekt redan kan vara strängare än standarden, med egna granskare, en egen beslutslogg, en annan mappstruktur och ett annat commit-språk. En standard som kräver ombyggnad för att få plats skapar bara churn. Standarden ska lyfta grundnivån, inte platta till det som redan är bättre.

## 9. `git push` frågar i stället för att nekas

**Varför:** Med push nekad gick det inte att arbeta med grenar och PR:er från en Claude-session. En ask-regel ger ett godkännande per push i interaktiva sessioner, medan loopen (där ingen kan godkänna) aldrig kan pusha.

## 10. Djupförsvar, eftersom reglerna inte är en gräns

**Varför:** Säkerhetsgranskningen av första installationen visade att `npm run *` tillsammans med filredigering i praktiken betyder godtycklig kodkörning, och att `.env` gick att läsa via `git diff --no-index` trots deny-regeln. Behörighetsregler matchar bara på kommandots början.

**Beslut:** en snäv allow-lista med namngivna skript, ask för beroendeändringar, en Bash-vakt-hook (`guard-bash.mjs`) som matchar farliga mönster var som helst i kommandot, och hooks som stänger vid tvekan. Den viktigaste åtgärden är ändå organisatorisk: loopen körs i en kopia utan hemligheter, och `auto-pilot.sh` vägrar annars.

## 11. `CLAUDE.md` har fasta avsnitt för orubbliga regler och obligatoriska granskare, och de går före standardens allmänna delegering

**Beslut:** `template/CLAUDE.md` har två namngivna avsnitt: "Regler som aldrig bryts" (de få undantagslösa reglerna i projektet) och "Agenter" (vilka granskare som måste köras innan en PR öppnas, för vilka ändringar). Säger `CLAUDE.md`:s "Agenter"-avsnitt något, gäller det före `general.md`:s "delegera till rätt expert när uppgiften tydligt hör till ett område".

**Varför:** Erfarenheten från Skissboken (se beslut 8) visade att "delegera när det passar" är en tumregel, inte en garanti – en agent med tidspress kan rationalisera bort en granskning som bara "brukar" köras. Ett namngivet, läsbart avsnitt i projektets egen fil gör de obligatoriska granskningarna svåra att missa, och ger något konkret att peka på i en PR och vid kodgranskning.

**Nackdel:** `install.sh` uppdaterar aldrig en projekts `CLAUDE.md` (se beslut 1 och 8), så befintliga projekt får inte avsnitten automatiskt och måste lägga till dem för hand (se CHANGELOG 2.0.0).

## 12. Beroenden går genom en vakt, inte genom en ask-regel

**Upphävt av beslut 26 (4.6.0).**

**Beslut:** `guard-npm.mjs` avgör alla npm-kommandon som laddar ner kod. Nya paket kräver ett `GODKÄND` från `security`-agenten, som vakten läser i sessionens transkript. Betrodda paket som uppfyller vaktens krav installeras utan fråga. Övriga frågar användaren med en sammanfattning.

**Varför:** ask-regeln frågade utan att säga vad som skulle laddas ner, och den stoppade även självklara paket. En ask-regel i `settings.json` frågar alltid, även när en hook svarat "allow", så den måste bort för att vakten ska kunna godkänna något. Vakten stänger vid tvekan: fel, okända flaggor och nätverksproblem blir en fråga, aldrig ett tyst godkännande.

**Begränsningar:** utlåtandet är modellens bedömning, inte en garanti, och paketens egna beroenden granskas inte ett och ett. Åldersgränsen på 7 dagar, kravet på samma utgivare och förbudet mot installationsskript i den automatiska vägen finns för att kapade versioner av välkända paket är den realistiska risken. Vakten matchar transkriptets format (`tool_use`/`tool_result` med `subagent_type`). Ändras formatet hittar vakten inga utlåtanden och nekar, vilket är säkert men stoppar arbetet.

## 13. Designregler i `frontend.md`, designputs som skill, unslop inte som plugin

**Beslut:** reglerna mot generisk AI-design (gradienter, glöd, emoji-ikoner, hypetext och liknande) står i `frontend.md`. Processen för att putsa en befintlig vy är skillen `/polish-ui`, som bygger på unslop (CC BY 4.0) men är förkortad och anpassad. Unslop installeras inte som plugin.

**Varför:** regler som bara finns i en skill följs bara när skillen körs, men det här ska gälla varje gång frontendkod skrivs. Själva putsningen är ett arbetsflöde man startar när det behövs, och passar därför som skill. Unslop tar med egna tokens, typsnitt och färger som kan krocka med projektets `tokens.css`. Den drar också in Playwright, ffmpeg och betalda bildtjänster som de flesta projekt inte behöver. Som plugin skulle framtida versioner dessutom komma in utan granskning.

**Nackdel:** förbättringar i unslop kommer inte med automatiskt. Vill vi ha dem får de föras in för hand.

## 14. Tailwind v4 med tokens.css som enda källa

**Beslut:** frontend stylas med Tailwind CSS v4. Alla designvärden ligger som `--ds-`-variabler i `tokens.css`. `theme.css` har ett `@theme inline`-block som börjar med `--*: initial;` och där varje rad pekar på en token. `scripts/check-design-tokens.mjs` stoppar godtyckliga värden och `@theme`-rader som inte pekar på en token.

**Varför:** Tailwind ger snabb och konsekvent styling, men standardpaletten och godtyckliga värden (`p-[13px]`) gör det lätt att gå förbi tokens, och då slutar `tokens.css` vara sanningen. Det är också så generisk AI-design uppstår (se beslut 13). Med paletten avstängd finns bara projektets egna värden att välja bland, och kontrollen tar resten.

- `--ds-`-prefixet behövs eftersom en token med samma namn som Tailwinds variabel (`--color-bg`) ger självreferensen `--color-bg: var(--color-bg)`. Den fungerar bara av en slump, så länge `tokens.css` ligger utanför CSS-lager.
- `inline` behövs för att klasserna ska läsa token där de används. Utan `inline` löses värdet upp på `:root`, och mörkt läge som skriver över tokens längre ner i trädet slutar fungera.
- Brytpunkterna är det enda literala värdet i `theme.css`, eftersom media queries inte kan läsa CSS-variabler.
- Kontrollen är ett eget skript och inte ett ESLint-plugin. Den fungerar då med både ESLint och oxlint, täcker även CSS (`@apply`) och kostar inga beroenden.

**Nackdelar:** Tailwind genererar ingenting för en klass som saknas i temat, och säger inte till, så en felskriven klass syns först i webbläsaren. Kontrollen läser klassnamn med mönster, inte med Tailwinds parser, så den kan i sällsynta fall flagga kod som bara ser ut som en klass (till exempel en regex med `-[`). Då används `tokens-ok: <skäl>`. Inline-`style` och färger i andra CSS-filer kontrolleras inte automatiskt. Där gäller regeln i `frontend.md` och granskningen.

## 15. npm-vakten minns det som godkänts under sessionen, och beroendegranskningen kräver ett syfte

**Upphävt av beslut 26 (4.6.0).**

**Beslut:** det som redan körts i sessionen frågas inte om igen. Det gäller samma `namn@version`, eller samma `package.json`-filer och lockfil (ett fingeravtryck). `guard-npm.mjs` noterar vad ett anrop installerar, och `record-npm.mjs` (PostToolUse) bekräftar det när kommandot faktiskt körts. Minnet ligger i en fil per session i systemets temp-mapp. Uppdraget till `security` måste innehålla `SYFTE:`, `ANVÄNDS I:` och `ALTERNATIV:`, och agenten avvisar utan syfte. Vakterna lyssnar på både Bash och PowerShell.

**Varför:** VM-tipparen visade 34 frågor från vakten, och alla gällde kommandon som `npm run check 2>&1 | grep …` som inte laddar ner något. Vakten såg `>` och kunde inte tolka kommandot. När en hook svarar "ask" frågar Claude Code varje gång, även om du valt "fråga inte igen", så vakten måste själv komma ihåg vad du godkänt. Agenten startar utan konversationen och kunde därför inte svara på om paketet behövs, bara gissa. PowerShell-verktyget gick tidigare helt förbi vakterna.

**Nackdel:** en agent som verkligen vill kan skriva minnesfilen, trots spärren i `guard-bash.mjs`. För `npm install <paket>` ligger granskningskravet kvar, men ett förfalskat fingeravtryck kan släppa igenom `npm ci` på en ändrad lockfil utan att fråga. Det är samma nivå som resten av hooksen: ett skyddsräcke, ingen säkerhetsgräns (en agent som kan ändra `package.json` och köra `npm run check` kan redan köra vad som helst). Minnet gäller bara sessionen, så en ny session frågar en gång till.

## 16. Natt-skift (borta-läget): skriptet pushar, inte agenten

**Beslut:** `scripts/natt-skift.sh` (= `auto-pilot.sh --borta`) pushar efter varje varv med nya commits och öppnar en utkast-PR med `gh`. Agenten får fortfarande aldrig pusha (beslut 9 gäller). Pushen görs av skriptet och bara om tre saker går igenom: `npm run check`, `scripts/check-push.mjs` (inte huvudbranchen, inga hemligheter, inga ändringar i skyddsräcken, CI-flöden eller npm-skript, högst 1 500 rader och 60 filer per push) och GitHub (ingen force). Före varje varv läser skriptet av användningen med `claude -p /usage` och stannar vid 90 % med en överlämning i `plan/nasta-steg.md`.

**Varför:** loopen var gjord för att köras medan man tittar till den, och allt den gjort låg kvar lokalt tills någon pushade. Med push i ett deterministiskt skript i stället för hos agenten kan inget i en prompt eller en fil övertala något att pusha, och kontrollerna är kod som går att testa (`tests/borta.test.mjs`). Utkast-PR och ingen merge gör att resultatet alltid passerar dig. CI-flöden pushas aldrig automatiskt, eftersom de körs med repots hemligheter när de pushas. npm-skripten pushas inte heller, eftersom `npm run check` är själva kontrollen.

**Begränsningar:** `/usage` är text och inget API. Ändrar Claude Code formatet hittar `usage-probe.mjs` ingen siffra, och loopen pausar då bara vid den faktiska gränsen (den varnar och skriver det i överlämningen). Användningen kontrolleras mellan varven, så ett varv kan dra över gränsen. Hemlighetskontrollen letar efter kända mönster och hittar inte allt. Precis som tidigare kan en agent som kan köra `npm run check` köra godtycklig kod. Borta-läget ska därför köras i en kopia utan riktiga hemligheter, och `auto-pilot.sh` vägrar annars (beslut 10).

## 17. Anthropics `frontend-design` som skill i standarden, anpassad till tokens

**Beslut:** skillen `frontend-design` från [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design) ligger i `template/.claude/skills/frontend-design/` med sin LICENSE.txt (Apache-2.0). Texten är oförändrad utom ett tillagt avsnitt "I det här projektet": `CLAUDE.md` och `frontend.md` går före, designplanens värden blir tokens i `tokens.css`, och `/polish-ui` används för befintliga vyer.

**Varför:** standarden hade regler mot generisk design (`frontend.md`) och en process för att putsa (`/polish-ui`), men ingen process för att sätta en riktning när något nytt byggs. Skillen laddas automatiskt utifrån sin beskrivning, så den behöver inte startas för hand. Den föreslår hex-värden och typsnitt fritt, vilket skulle krocka med `check:tokens`, därav tillägget.

**Nackdel:** uppdateringar i Anthropics version kommer inte med automatiskt, som med unslop (beslut 13). Vill vi ha dem kopieras SKILL.md in på nytt och avsnittet läggs tillbaka.

## 18. CSRF med Origin och Fetch Metadata, sessioner i databasen

**Beslut:** varje muterande anrop avvisas om `Sec-Fetch-Site` är `cross-site` eller `Origin` ligger utanför `CORS_ORIGINS`, ovanpå `SameSite=Lax`. `csrf-csrf` används bara när API:t tar emot formulär från andra origins. Inloggning görs med sessioner i databasen (slumpmässigt id i en httpOnly-cookie, hashat i databasen), inte JWT. Lösenord hashas med `@node-rs/argon2`.

**Varför:** standarden krävde cookies men nämnde aldrig CSRF. Origin- och Fetch Metadata-kontrollen kräver inget paket och ingen ändring i klienten, och alla aktuella webbläsare skickar headers som den behöver. Sessioner i databasen går att ogiltigförklara direkt vid utloggning och lösenordsbyte, vilket JWT i cookie inte kan. `argon2` och `bcrypt` har installationsskript, men `@node-rs/argon2` levereras färdigbyggd.

**Nackdel:** klienter utan `Origin` och `Sec-Fetch-Site` som ändå skickar sessionscookien avvisas. Det gäller i praktiken bara mycket gamla webbläsare.

## 19. /check-ui och /root-cause

**Beslut:** `/check-ui` tar skärmdumpar med Playwright i 360, 768 och 1280 px i ljust och mörkt läge och kör axe. Skriptet (`check-ui.mjs`) ligger i skillen, är på allow-listan och skyddas därför av `protect-files` och `check-push`. `/root-cause` bygger på `systematic-debugging` i obra/superpowers (MIT), översatt och anpassad. Anthropics `webapp-testing` används inte.

**Varför:** agenterna slutade med "kontrollera manuellt", eftersom de inte kunde se vyn, och `frontend-design` förutsätter skärmdumpar. `webapp-testing` skriver Python-Playwright, men standarden är TypeScript och har redan `@playwright/test`. Loopen hade ingen process för fel som inte gick att förstå direkt och provade fixar tills varven tog slut.

**Begränsningar:** `/check-ui` kräver en körande server och en webbläsare, så loopen kör den inte. Tangentbordsnavigering och skärmläsare kräver fortfarande en människa.

## 20. Hemsidor med Astro i apps/site

**Beslut:** publika sidor som ska hittas av sökmotorer byggs med Astro i `apps/site`, med React-öar bara där något är interaktivt. `website.md` innehåller krav på metadata, sitemap, Open Graph, prestanda och samtycke. Projekt med både app och hemsida delar tokens via `packages/ui`.

**Varför:** standardens React-SPA visar en tom sida tills JavaScript körts, vilket sökmotorer och länkförhandsvisningar hanterar dåligt. Astro ger färdig HTML utan att byta språk eller designsystem, och React-komponenter går att återanvända. Alternativet, React Router i framework-läge med förrendering, hade krävt att appens routing byggdes om.

**Nackdel:** en ny teknik i stacken. För en eller två sidor i en befintlig app är det overkill, och då får sidorna ligga i `apps/web` som en dokumenterad avvikelse.

## 21. Designregler: Alltid och Standardval

**Beslut:** `frontend.md` delar designreglerna i "Alltid" (tillgänglighet, text, ikoner, ytor, rörelse) och "Standardval" (färg, typografi, detaljer). Designriktningen i projektets `CLAUDE.md` får bryta standardvalen om det står under "Avvikelser från standardvalen". Fälten i Designriktningen beskrivs bara i `frontend.md`.

**Varför:** reglerna mot generisk design stod på fem ställen och började säga emot varandra (till exempel om betoning i rubriker och inträdesrörelser). De var också så strikta att varje projekt fick samma lugna, neutrala utseende, vilket i sig blir en mall. `frontend-design` ber om avsiktliga, egna val, och de behöver ett godkänt utrymme.

## 22. agent-granskare i samma-skrot, tillägg på användarnivå

**Beslut:** `agent-granskare` ligger i samma-skrots egen `.claude/agents/` och installeras inte i projekten. Context7, MongoDB:s, Stripes och Sentrys plugins rekommenderas på användarnivå i README, inte i mallen.

**Varför:** agentfilerna ändras här, inte i projekten, och varje agents beskrivning kostar kontext i varje session i varje projekt. Plugins uppdateras av sina utgivare utan granskning, samma skäl som i beslut 13.

## 23. npm run samma-skrot uppdaterar, men bara från en vanlig terminal

**Beslut:** `scripts/samma-skrot.sh` (`npm run samma-skrot`) hittar samma-skrot, gör `git pull --ff-only` och kör `install.sh <projekt> --update`. Det vägrar när projektet har ocommittade ändringar, och när `CLAUDECODE` eller `CLAUDE_AUTOPILOT` är satt. Kommandot står på deny-listan, och skriptet skyddas av `protect-files` och `check-push`. Sökvägen till samma-skrot sparas i `.claude/.samma-skrot-dir`, som git ignorerar.

**Varför:** det är lättare att komma ihåg än `install.sh <projekt> --update`, och det glömmer inte att hämta senaste versionen. Men uppdateringen skriver över hooks, behörigheter och skript. Fick Claude köra den kunde en agent byta ut sina egna skyddsräcken mot det som råkar ligga i samma-skrot-klonen, och i loopen skulle det ske utan att någon såg det. Ett rent projekt gör uppdateringen till en egen commit som går att granska och backa. Sökvägen ligger utanför git eftersom den skiljer mellan datorer.

**Begränsningar:** `CLAUDECODE` är en miljövariabel, så kontrollen är ett skyddsräcke och ingen säkerhetsgräns (precis som hooks). Skriptet skriver över sig självt under körningen, och därför ligger allt i en funktion som bash läser in innan den körs. Kräver bash, så på Windows Git Bash eller WSL.

## 24. Kontroll av överlapp: skript för det säkra, agent för syftet

**Beslut:** `scripts/check-skills.mjs` kontrollerar det som går att avgöra säkert: namn som krockar med varandra eller med Claude Codes kommandon och inbyggda skills, formfel i frontmatter, och beskrivningar som delar många ovanliga ord (tf-idf, gräns 0,3). Det körs av en hook i samma-skrot och i CI. Om två skills eller agenter gör samma sak i praktiken avgörs av `agent-granskare`. Avsiktliga par står med skäl i `scripts/skills-overlap-ok.json`, och en skill som startar en agent (`agent:` i frontmatter) godkänns automatiskt mot den.

**Varför:** en skill som heter som en inbyggd i Claude Code krockar, vilket hände med `/debug`, som därför heter `/root-cause`. Två skills med liknande beskrivningar gör att Claude väljer fel eller att två versioner av samma regel glider isär (som designreglerna före beslut 21). En ordjämförelse är snabb och förutsägbar men förstår inte syfte, och den missar överlapp mellan svenska och engelska. Den hittade till exempel inte att `/check-ui` liknar Claude Codes `/verify`, eller att `frontend-design` liknar `/design`. Det kan en agent bedöma.

**Bedömda överlapp med Claude Code:** `/check-ui` och `/verify` behålls båda. `/verify` bygger och provar en ändring i allmänhet, och `/check-ui` gör standardens kontroll av bredder, scheman och axe. `frontend-design` och `/design` behålls båda. `/design` gör en Claude Design-artefakt, och `frontend-design` styr koden som byggs i projektet.

**Begränsningar:** listan över Claude Codes kommandon behöver uppdateras för hand. Skills på claude.ai-kontot syns inte för skriptet.

## 25. Veckovis uppdatering som PR, och nya repos via en skill

**Beslut:** varje projekt har ett GitHub Actions-flöde som varje måndag kör `install.sh --update` mot senaste samma-skrot och öppnar en PR. Det mergar aldrig själv. Logiken ligger i `scripts/ci-update.sh` i samma-skrot, och flödesfilen hanteras centralt. Nya repos skapas med skillen `nytt-repo`, som installerar samma-skrot och slår på Actions-inställningen innan första push.

**Varför:** projekten halkade efter när uppdateringen krävde att man kom ihåg `npm run samma-skrot` i varje repo. En PR i stället för en direkt push följer samma princip som beslut 23: uppdateringen skriver över skyddsräckena och ska granskas av en människa. PR:en innehåller ändringsloggen, så manuella steg syns där de ska göras. Logiken i samma-skrot gör att den kan rättas centralt, eftersom flödet alltid kör senaste versionen av skriptet. En skill i stället för en GitHub-mallrepo gör att varje nytt repo får den senaste standarden och inte en kopia som måste hållas i takt.

**Begränsningar:** PR:er som skapas med flödets egen token startar inte projektets CI (GitHubs spärr mot flöden som startar flöden). En secret med en egen token löser det. Sedan 4.5.0 kör flödet därför `npm run check` självt och skriver resultatet i PR:en, och det uppdaterar aldrig bakåt. Inställningen för att Actions får skapa PR:er måste slås på per repo. Skillen kan bara skapa repos där sessionen har behörighet, annars ber den användaren skapa ett tomt repo.

## 26. npm-vakten är borttagen

**Beslut:** `npm install` och `npm ci` står på allow-listan och körs utan att fråga, även i loopen. Vakten, sessionsminnet, paketrapporten, listan över betrodda paket och `security`-agentens beroendegranskning är borttagna. I stället har mallen en `.npmrc` med `min-release-age=7`, så att npm självt hoppar över versioner yngre än 7 dagar. Loopen får inte längre starta några underagenter, eftersom beroendegranskningen var det enda skälet. Ersätter beslut 12 och 15.

**Varför:** i praktiken stoppade vakten i onödan. Den visste inte vad kommandona skulle användas till, så den bad om tillåtelse i stället för att tillföra en bedömning. Reglerna behöver stå på allow-listan, annars frågar Claude Code själv vid varje installation.

**Nackdel:** ingen kontrollerar paketets utgivare eller installationsskript före installation, och ett kapat paket som inte upptäckts inom 7 dagar kan köra kod direkt. Åldersgränsen går att stänga av med en flagga, så den är ett skyddsräcke. `ignore-scripts` används inte, eftersom den också stänger av projektens egna `pre`- och `post`-skript. Det gäller även natt-skiftet, där ingen tittar på. Kvar finns att nya paket syns i diffen, `npm audit` och att loopen körs i en kopia utan riktiga hemligheter (beslut 10).

## 27. Affärskoll som en agent på användarnivå

**Beslut:** `affarskoll` är en enda agent som prövar kund, konkurrenter, pris, kalkyl och risker. Den ligger i `personal-agents/` och kopieras till `~/.claude/agents/`. Den installeras inte i projekten.

**Varför:** alla agenter i mallen handlar om att bygga, och varken `/grill-me` eller `/write-prd` frågar om någon vill betala. En agent startar utan samtalet och färgas därför mindre av entusiasmen i det. Frågan kommer ofta innan det finns ett repo, och varje agents beskrivning kostar kontext i varje projekt (beslut 22). Separata agenter för strategi, marknad och ekonomi skulle mest upprepa varandra.

**Avgränsning:** `problemlosare` utgår från ett problem, tar fram en lösning och gör en kort marknadskoll. `affarskoll` utgår från en idé och försöker fälla den.

**Begränsningar:** agenten kan inte ställa frågor under arbetet, så den redovisar antaganden i stället. Kalkylen bygger på uppskattningar och är ingen prognos. Kopian i `~/.claude/agents/` uppdateras för hand.
