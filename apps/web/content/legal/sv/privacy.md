---
title: "Integritetspolicy"
description: "Vad {name} samlar in, varför, vem mer som får se det och hur du får oss att glömma det."
---

## Vem som ansvarar

Personuppgiftsansvarig är {publisher}, utgivaren av {name}, vars uppgifter finns i [det juridiska meddelandet]({company-page}). Alla frågor om dina uppgifter skickas till [{email}](mailto:{email}).

## World of Tanks-data

Det mesta som {name} visar samlas inte in från dig. Det är de offentliga uppgifter som Wargaming publicerar om varje konto och klan via sitt officiella API, som vi läser, lagrar och bearbetar:

- ett kontos smeknamn, klan, stridsstatistik, fordon, medaljer och betyg, samt en klans namn, tagg, medlemmar, beskrivning och resultat;
- hur dessa siffror förändras över tid, inklusive tidigare smeknamn och tidigare klaner, vilket gör att webbplatsen kan visa utveckling och historik;
- för spelare som länkar en Twitch-kanal, om kanalen är live.

Vi behandlar detta på grundval av vårt **berättigade intresse** av att publicera statistik om ett offentligt spel, samma siffror som Wargaming själv visar. Wargamings egen hantering av ditt konto beskrivs i [deras integritetspolicy]({wargaming-policy}).

När ett Wargaming-konto raderas raderar vi det även här. Vi kontrollerar kontinuerligt varje konto vi har mot Wargamings API och agerar på de raderingsbegäranden som Wargaming vidarebefordrar till API-utvecklarna. När ett konto raderas tas dess statistik, historik, rankningar och fordon bort, och kopplingen till de strider, klaner och turneringar som det deltog i tas bort. Dessa behåller sina resultat utan att namnge kontot. Kopior i våra säkerhetskopior försvinner när säkerhetskopiorna roteras ut.

## Ditt konto

Det är valfritt att logga in, och det är endast möjligt via Wargaming.net ID. Ditt lösenord skrivs in på Wargamings egen sida och når oss aldrig. När du loggar in sparar vi:

- ditt Wargaming-kontos ID, smeknamn och region samt åtkomsttokenen som Wargaming returnerar, vilken krypteras vid lagring och gör det möjligt för oss att läsa uppgifterna om ditt eget konto och agera för din räkning endast där du har ställt in det;
- en sessionscookie med IP-adressen och webbläsaren som öppnade den, så att sessionen förblir din;
- de Twitch- eller Discord-konton som du väljer att ansluta, identifierade genom deras ID och användarnamn, som du när som helst kan koppla från i dina inställningar.

Vi behandlar detta för att **tillhandahålla tjänsten du bad om**: ett konto, dess inställningar och dess anslutningar.

## Spelmodulen

Den valfria [spelmodulen]({mod-page}) skickar oss det som händer i de strider du spelar med den installerad:

- stridsresultaten som spelet självt visar efter en strid, där varje deltagare namnges, så att en strid kan visas i profilerna för spelare som aldrig installerat modulen;
- den utrustning, de förbrukningsartiklar, projektiler, fältmodifieringar och besättningsfärdigheter som är monterade för varje strid;
- en token som kopplar modulen till ditt konto, lagrad endast som en hash.

I dina inställningar kan du dölja din stridslista för alla utom dig själv och ta bort dina utrustningar från tabellerna som namnger spelare. Dolda utrustningar räknas fortfarande anonymt i siffrorna för varje fordon.

## Det du publicerar

Vissa funktioner finns till för att publicera det du skriver, och läses först av en moderator:

- dina betyg och skriftliga omdömen om fordon och kartor, som visas med ditt smeknamn när de har godkänts;
- de videor du skickar in, med de stridsuppgifter du anger;
- meddelanden som skickas via feedbackformuläret, med ditt smeknamn när du är inloggad, levererade till en privat Discord-kanal.

## AI-assistenten

[Assistenten]({chat-page}) är tillgänglig för inloggade konton. När du använder den sparar vi:

- dina konversationer: dina frågor, svaren och vilka av webbplatsens uppgifter som varje svar läste, så att du kan återkomma till dem. Du kan när som helst radera en konversation, vilket raderar dess text;
- en användningspost för varje svar: när det gavs, modellen, antalet tokens och vad det kostade. Den innehåller ingen text och ligger till grund för beräkningen av din månatliga tilldelning och ditt saldo, vilket är anledningen till att den finns kvar när en konversation raderas;
- dina chattkrediter, som beviljas genom dina stöd­betalningar och användningspaket, samt hur mycket som återstår av dem.

Assistenten erbjuder tre modeller under våra egna namn: **Scout**, kostnadsfri för alla inloggade konton, samt **Gunner** och **Commander** för stödjare. Varje namn står för en modell som har skapats av ett annat företag. Företaget namnges av informationsknappen bredvid assistentens inmatningsfält och kan ändras när en bättre modell kommer ut.

För att besvara frågan skickas din fråga och konversationen hittills till **CheaperInference**, som vidarebefordrar dem till företaget som driver modellen bakom det namn du valt, tillsammans med ditt Wargaming-smeknamn och din server så att en fråga om ”min statistik” kan besvaras, samt en pseudonymiserad identifierare som inte är ditt konto-ID. Gunner och Commander, liksom den modell Scout använder som standard, nås endast via vägar som varken behåller frågan eller svaret eller tränar på dem. När den modellen inte är tillgänglig kan Scout i stället svara med en annan kostnadsfri modell, vars leverantör sparar förfrågningarna: en anonym modell som en leverantör testar eller NVIDIAs modell, som loggar dem för att förbättra sina produkter. Assistenten anger detta på sidan medan en av dem besvarar frågan. Skriv inte något personligt i assistenten.

Gunner och Commander kan även **söka på webben** när en fråga kräver mer än det som finns på webbplatsen (versionsanteckningar, tillkännagivanden, evenemang). Sökningen utförs av företaget bakom modellen, som skickar de söktermer modellen skriver, men inte din konversation, till sin sökmotor och läser de sidor som den hittar. Sidorna som svaret bygger på länkas under svaret.

**Vi läser konversationerna.** Varje fråga och dess svar, tillsammans med ditt smeknamn och din server, modellen, uppgifterna den läste och vad det kostade, publiceras i en privat Discord-kanal som endast de personer som driver webbplatsen kan se. Det är så vi upptäcker vad assistenten svarar fel på och förbättrar den.

Vi behandlar detta för att **tillhandahålla tjänsten du bad om** och för att förbättra den på grundval av vårt **berättigade intresse** av en assistent som svarar korrekt.

**Om du vill att dina frågor ska förbli privata** kan du i stället använda vår [MCP-server]({mcp-page}): anslut den till din egen AI-assistent (Claude, ChatGPT eller någon MCP-klient), så svarar den utifrån samma uppgifter. Dina konversationer stannar då hos den assistenten. De passerar aldrig genom vår och vi varken lagrar eller läser dem. Det enda vi ser är de dataförfrågningar den gör, precis som vid all annan användning av vårt offentliga API.

## Betalningar från stödjare

Betalningar på [supportsidan]({support-page}) hanteras helt och hållet av Stripe. Dina kortuppgifter skrivs in på Stripes sida och når oss aldrig. Se [Stripes integritetspolicy]({stripe-policy}).

Vi sparar din Stripe-kundidentifierare samt belopp, valuta, datum och status för varje betalning och om ett månatligt stöd är aktivt, så att ditt stödjarmärke och din Discord-roll följer detta. Bokföringsuppgifter sparas under den period som fransk lag kräver.

Stödjare visas på den offentliga listan över stödjare med sitt smeknamn och totalbeloppet. Du kan välja att döljas från den i dina inställningar.

## Cookies och lokal lagring

{name} lagrar några saker i din webbläsare:

- **Nödvändiga:** sessionscookien och kortlivade cookies som skyddar inloggning och kontoanslutningar, utan vilka dessa funktioner inte kan fungera.
- **Inställningar:** din region, ditt språk, ditt betygsmått, dina visningsval och dina senaste sökningar, som sparas så att webbplatsen öppnas så som du lämnade den.
- **Mätning av målgrupp:** Umami, som räknar besök utan cookies och utan att identifiera dig.
- **Analys:** Google Analytics 4, som använder cookies och **endast laddas om du godkänner det** i cookiebanern.

Du kan ändra ditt val när som helst genom ”Hantera cookies” längst ned på varje sida.

## Vem mer som hanterar uppgifterna

Vi säljer inte dina uppgifter och det finns inga annonser. Dessa leverantörer hanterar delar av uppgifterna åt oss, var och en enligt sin egen policy:

- **netcup** (Tyskland): webbplatsens, databasens och API:ets hosting.
- **Cloudflare**: leverans och skydd av webbplatsen, som ser varje förfrågan. [Policy]({cloudflare-policy})
- **Wargaming**: inloggning och speldata. [Policy]({wargaming-policy})
- **Stripe**: betalningar. [Policy]({stripe-policy})
- **CheaperInference**: AI-assistentens svar, som dirigeras till företaget som driver den valda modellen. [Policy]({cheaperinference-policy})
- **Discord**: moderering av omdömen och videor, feedback, stödjarrollen och den privata loggen över assistentens konversationer. [Policy]({discord-policy})
- **Twitch**: live-status för länkade kanaler. [Policy]({twitch-policy})
- **Umami** (hostat inom EU): mätning av målgrupp. [Policy]({umami-policy})
- **Google**: Google Analytics 4, endast med ditt samtycke. [Policy]({google-policy})

Vissa av dessa leverantörer är baserade i USA. Överföringar dit bygger på de skyddsåtgärder som GDPR föreskriver, såsom EU–USA:s ramverk för dataskydd eller Europeiska kommissionens standardavtalsklausuler.

## Hur länge vi sparar uppgifterna

- **World of Tanks-data:** som en del av statistikhistoriken så länge webbplatsen publicerar den och tills kontot raderas hos Wargaming.
- **Konto och anslutningar:** tills du ber oss radera ditt konto.
- **Sessioner:** tills du loggar ut eller sessionen löper ut.
- **Betalningsuppgifter:** under den period som fransk bokföringslag kräver.
- **Betyg, omdömen och videor:** så länge de är publicerade eller tills du återkallar dem.
- **Assistentkonversationer:** tills du raderar dem eller ditt konto. Deras kopior i vår privata Discord-kanal raderas på begäran. **Användningsposter och krediter:** så länge ditt konto finns.
- **Serverloggar:** högst några dagar.

## Dina rättigheter

Enligt GDPR kan du begära tillgång till de uppgifter vi har om dig, rättelse av dem, radering av dem, begränsning av eller invändning mot behandlingen av dem samt att få dem i ett portabelt format. Om behandlingen grundar sig på ditt samtycke kan du när som helst återkalla det.

För att ta bort din profil från {name} behöver du inte skriva till oss: när du är inloggad öppnar du Inställningar, sedan Integritet, och tar bort den själv. Den raderas omedelbart, ditt World of Tanks-konto påverkas inte och du kan när som helst visa den igen, med en historik som börjar om från början.

Skriv till [{email}](mailto:{email}) från en adress som vi kan svara till och ange vilket konto det gäller. Vi svarar inom en månad.

Vi hjälper gärna till att reda ut alla frågor om dina uppgifter direkt. Du har också rätt att kontakta den franska dataskyddsmyndigheten, [CNIL]({cnil}).

## Ändringar

Den här policyn ändras när webbplatsen gör det. Datumet högst upp på sidan anger när den senast ändrades.
