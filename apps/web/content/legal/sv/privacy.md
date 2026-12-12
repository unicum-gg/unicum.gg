---
title: "Integritetspolicy"
description: "Vad {name} samlar in, varför, vem mer som ser det och hur du får oss att glömma det."
---

## Vem som ansvarar

Personuppgiftsansvarig är {publisher}, utgivare av {name}, vars uppgifter finns i [juridisk information]({company-page}). Alla frågor om dina uppgifter skickas till [{email}](mailto:{email}).

## World of Tanks-data

Det mesta som {name} visar samlas inte in från dig. Det är de offentliga uppgifter som Wargaming publicerar om varje konto och klan via sitt officiella API, och som vi läser, lagrar och bearbetar:

- en spelares smeknamn, klan, stridsstatistik, fordon, medaljer och betyg, samt en klans namn, tagg, medlemmar, beskrivning och resultat;
- hur dessa siffror förändras över tid, inklusive tidigare smeknamn och tidigare klaner, vilket gör att webbplatsen kan visa utveckling och historik;
- för spelare som länkar en Twitch-kanal, om kanalen är live.

Vi behandlar detta med stöd av vårt **berättigade intresse** av att publicera statistik om ett offentligt spel, samma siffror som Wargaming själv visar. Wargamings egen hantering av ditt konto beskrivs i [deras integritetspolicy]({wargaming-policy}).

## Ditt konto

Det är frivilligt att logga in, och det är endast möjligt via Wargaming.net ID. Ditt lösenord skrivs in på Wargamings egen sida och når aldrig oss. När du loggar in sparar vi:

- ditt Wargaming-kontos ID, smeknamn och region samt den åtkomsttoken som Wargaming returnerar, vilken är krypterad vid lagring och gör att vi kan läsa dina egna kontouppgifter och agera för din räkning endast där du har konfigurerat det;
- en sessionscookie, med IP-adressen och webbläsaren som öppnade den, så att sessionen förblir din;
- de Twitch- eller Discord-konton som du väljer att ansluta, identifierade med sitt ID och användarnamn, vilka du när som helst kan koppla från i dina inställningar.

Vi behandlar detta för att **tillhandahålla tjänsten du har bett om**: ett konto, dess inställningar och dess anslutningar.

## Spelmodulen

Den valfria [spelmodulen]({mod-page}) skickar oss det som händer i de strider du spelar med den installerad:

- de stridsresultat som spelet självt visar efter en strid, där varje deltagare namnges, så att en strid kan visas i profilerna för spelare som aldrig har installerat modulen;
- den utrustning, de förbrukningsartiklar, granater, fältmodifieringar och besättningsfärdigheter som är monterade för varje strid;
- en token som kopplar modulen till ditt konto och som endast lagras som en hash.

I dina inställningar kan du dölja din stridslista för alla utom dig själv och ta bort dina uppsättningar från tabellerna där spelare namnges. Dolda uppsättningar räknas fortfarande, anonymt, med i siffrorna för varje fordon.

## Det du publicerar

Vissa funktioner finns för att publicera det du skriver, och läses först av en moderator:

- dina betyg och skriftliga omdömen om fordon och kartor, som visas med ditt smeknamn när de har godkänts;
- de videor du skickar in, med de stridsuppgifter du anger;
- meddelanden som skickas via feedbackformuläret, med ditt smeknamn när du är inloggad, och som levereras till en privat Discord-kanal.

## AI-assistenten

[Assistenten]({chat-page}) är tillgänglig för inloggade konton. När du använder den sparar vi:

- dina konversationer: dina frågor, svaren och vilka av webbplatsens uppgifter varje svar läste, så att du kan återvända till dem. Du kan när som helst radera en konversation, vilket raderar dess text;
- en användningspost för varje svar: när det gavs, modellen, antalet tokens och vad det kostade. Den innehåller ingen text och är det som din månatliga tilldelning och dina krediter räknas från, vilket är anledningen till att den finns kvar när en konversation raderas;
- din chattkredit, som beviljats genom dina stödutbetalningar och användningspaket, samt hur mycket som återstår av den.

Assistenten erbjuder tre modeller under våra egna namn: **Scout**, gratis för alla inloggade konton, samt **Gunner** och **Commander** för supportrar. Varje namn står för en modell som tillverkas av ett annat företag, vilket informationsknappen bredvid assistentens inmatningsfält anger, och som kan ändras när en bättre modell kommer ut.

För att svara skickas din fråga och den dittillsvarande konversationen till **CheaperInference**, som vidarebefordrar dem till företaget som driver modellen bakom det namn du valt, tillsammans med ditt Wargaming-smeknamn och din server så att en fråga om ”min statistik” kan besvaras, samt en pseudonymiserad identifierare som inte är ditt konto-ID. Gunner och Commander, samt den modell Scout använder som standard, nås endast via rutter som varken behåller frågan eller svaret eller tränar på dem. När den modellen inte är tillgänglig kan Scout i stället svara med en gratis modell från NVIDIA: NVIDIA loggar dessa förfrågningar för att förbättra sina produkter, och assistenten anger det på sidan medan den modellen svarar. Skriv inte något personligt i assistenten.

Gunner och Commander kan också **söka på webben** när en fråga kräver mer än det som finns på webbplatsen (uppdateringsanteckningar, meddelanden, evenemang). Sökningen körs av företaget bakom modellen, som skickar de söktermer modellen skriver, inte din konversation, till sin sökmotor och läser de sidor som hittas; sidorna som den förlitade sig på länkas under svaret.

**Vi läser konversationerna.** Varje fråga och dess svar, med ditt smeknamn och din server, modellen, uppgifterna den läste och vad det kostade, publiceras i en privat Discord-kanal som endast de som driver webbplatsen kan se. Det är så vi upptäcker vad assistenten svarar fel på och förbättrar den.

Vi behandlar detta för att **tillhandahålla tjänsten du har bett om** och för att förbättra den med stöd av vårt **berättigade intresse** av en assistent som svarar korrekt.

**Om du vill att dina frågor ska förbli privata** kan du i stället använda vår [MCP-server]({mcp-page}): anslut den till din egen AI-assistent (Claude, ChatGPT eller någon MCP-klient), så svarar den utifrån samma uppgifter. Dina konversationer stannar då hos den assistenten. De passerar aldrig genom vår, och vi varken lagrar eller läser dem: allt vi ser är de dataförfrågningar den gör, precis som vid all annan användning av vårt offentliga API.

## Stödutbetalningar

Betalningar på [supportsidan]({support-page}) hanteras helt av Stripe. Dina kortuppgifter skrivs in på Stripes sida och når aldrig oss. Se [Stripes integritetspolicy]({stripe-policy}).

Vi sparar din Stripe-kundidentifierare samt belopp, valuta, datum och status för varje betalning, och om ett månatligt stöd är aktivt, så att din supportermärkning och Discord-roll följer detta. Bokföringsuppgifter sparas under den period som fransk lag kräver.

Supportrar visas på den offentliga supportertavlan med sitt smeknamn och totalsumma. Du kan välja att döljas från den i dina inställningar.

## Cookies och lokal lagring

{name} lagrar några saker i din webbläsare:

- **Nödvändiga:** sessionscookien och kortlivade cookies som skyddar inloggning och kontoanslutningar, utan vilka dessa funktioner inte kan fungera.
- **Inställningar:** din region, ditt språk, ditt betygsmått, dina visningsval och dina senaste sökningar, så att webbplatsen öppnas som du lämnade den.
- **Mätning av besökare:** Umami, som räknar besök utan någon cookie och utan att identifiera dig.
- **Analys:** Google Analytics 4, som ställer in cookies och **endast laddas om du godkänner det** i cookie-bannern.

Du kan när som helst ändra ditt val med ”Hantera cookies” längst ned på varje sida.

## Vem mer hanterar uppgifterna

Vi säljer inte dina uppgifter och det finns inga annonser. Dessa leverantörer hanterar en del av dem åt oss, var och en enligt sin egen policy:

- **netcup** (Tyskland): hosting av webbplatsen, databasen och API:t.
- **Cloudflare**: leverans och skydd av webbplatsen, som ser varje förfrågan. [Policy]({cloudflare-policy})
- **Wargaming**: inloggning och speldata. [Policy]({wargaming-policy})
- **Stripe**: betalningar. [Policy]({stripe-policy})
- **CheaperInference**: AI-assistentens svar, som dirigeras till företaget som driver den valda modellen. [Policy]({cheaperinference-policy})
- **Discord**: moderering av omdömen och videor, feedback, supporterrollen och den privata loggen över assistentens konversationer. [Policy]({discord-policy})
- **Twitch**: live-status för länkade kanaler. [Policy]({twitch-policy})
- **Umami** (hostat inom EU): mätning av besökare. [Policy]({umami-policy})
- **Google**: Google Analytics 4, endast med ditt samtycke. [Policy]({google-policy})

Vissa av dessa leverantörer är baserade i USA. Överföringar dit grundar sig på de skyddsåtgärder som RGPD tillhandahåller, såsom EU–USA:s ramverk för dataskydd eller Europeiska kommissionens standardavtalsklausuler.

## Hur länge vi sparar uppgifterna

- **World of Tanks-data:** som en del av statistikhistoriken, så länge webbplatsen publicerar den.
- **Konton och anslutningar:** tills du ber oss radera ditt konto.
- **Sessioner:** tills du loggar ut eller sessionen löper ut.
- **Betalningsuppgifter:** under den period som fransk bokföringslag kräver.
- **Betyg, omdömen och videor:** så länge de är publicerade eller tills du återkallar dem.
- **Assistentens konversationer:** tills du raderar dem eller ditt konto. Kopiorna i vår privata Discord-kanal raderas på begäran. **Användningsposter och krediter:** så länge ditt konto finns.
- **Serverloggar:** högst några dagar.

## Dina rättigheter

Enligt RGPD kan du begära att få tillgång till de uppgifter vi har om dig, att de rättas, raderas eller att behandlingen av dem begränsas eller invändas mot, samt att få dem i ett portabelt format. När behandlingen grundar sig på ditt samtycke kan du när som helst återkalla det.

Skriv till [{email}](mailto:{email}) från en adress som vi kan svara på och ange vilket konto det gäller. Vi svarar inom en månad.

Vi hjälper gärna till att lösa alla frågor om dina uppgifter direkt. Du har också rätt att kontakta den franska dataskyddsmyndigheten, [CNIL]({cnil}).

## Ändringar

Den här policyn ändras när webbplatsen gör det. Datumet högst upp på sidan anger när den senast ändrades.
