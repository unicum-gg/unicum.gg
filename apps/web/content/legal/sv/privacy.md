---
title: "Integritetspolicy"
description: "Vad {name} samlar in, varför, vem mer som ser det och hur du får oss att glömma det."
---

## Vem som är ansvarig

Personuppgiftsansvarig är {publisher}, utgivaren av {name}, vars uppgifter finns i det [juridiska meddelandet]({company-page}). Alla frågor om dina uppgifter skickas till [{email}](mailto:{email}).

## World of Tanks-data

Det mesta som {name} visar samlas inte in från dig. Det är de offentliga uppgifter som Wargaming publicerar om varje konto och klan via sitt officiella API, som vi läser, lagrar och bearbetar:

- en spelares smeknamn, klan, stridsstatistik, fordon, medaljer och betyg, samt en klans namn, tagg, medlemmar, beskrivning och resultat;
- hur dessa siffror förändras över tid, inklusive tidigare smeknamn och tidigare klaner, vilket gör att webbplatsen kan visa utveckling och historik;
- för spelare som länkar en Twitch-kanal, om kanalen är live.

Vi behandlar detta på grundval av vårt **berättigade intresse** av att publicera statistik om ett offentligt spel, samma uppgifter som Wargaming själv visar. Wargamings egen hantering av ditt konto beskrivs i [deras integritetspolicy]({wargaming-policy}).

## Ditt konto

Det är frivilligt att logga in, och det är endast möjligt via Wargaming.net ID. Ditt lösenord skrivs in på Wargamings egen sida och når oss aldrig. När du loggar in sparar vi:

- ditt Wargaming-kontos ID, smeknamn och region samt åtkomsttoken som Wargaming returnerar, vilken är krypterad när den lagras och låter oss läsa dina egna kontouppgifter och agera för din räkning endast där du har konfigurerat det;
- en sessionscookie, med IP-adressen och webbläsaren som öppnade den, så att sessionen förblir din;
- de Twitch- eller Discord-konton som du väljer att ansluta, identifierade genom deras ID och användarnamn, som du när som helst kan koppla från i dina inställningar.

Vi behandlar detta för att **tillhandahålla tjänsten du har bett om**: ett konto, dess inställningar och dess anslutningar.

## Spelmodden

Den valfria [spelmodden]({mod-page}) skickar oss det som händer i de strider du spelar med den installerad:

- stridsresultaten som spelet självt visar efter en strid, där varje deltagare namnges, så att en strid kan visas på profilerna för spelare som aldrig har installerat modden;
- den utrustning, de förbrukningsvaror, granater, fältmodifieringar och besättningsfärdigheter som används i varje strid;
- en token som länkar modden till ditt konto, lagrad endast som en hash.

I dina inställningar kan du dölja din stridslista för alla utom dig själv och ta bort dina utrustningar från tabellerna som namnger spelare. Dolda utrustningar räknas fortfarande, anonymt, i siffrorna för varje fordon.

## Det du publicerar

Vissa funktioner finns för att publicera det du skriver, och läses först av en moderator:

- dina betyg och skriftliga omdömen om fordon och kartor, som visas med ditt smeknamn när de har godkänts;
- videorna du skickar in, med de stridsdetaljer du anger;
- meddelanden som skickas via feedbackformuläret, med ditt smeknamn när du är inloggad, levererade till en privat Discord-kanal.

## AI-assistenten

[Assistenten]({chat-page}) är tillgänglig för inloggade konton. När du använder den sparar vi:

- dina konversationer: dina frågor, svaren och vilka av webbplatsens uppgifter varje svar läste, så att du kan återkomma till dem. Du kan radera en konversation när som helst, vilket raderar dess text;
- en användningspost för varje svar: när det gavs, modellen, antalet tokens och vad det kostade. Den innehåller ingen text och är det som din månatliga kvot och dina krediter räknas från, vilket är anledningen till att den finns kvar när en konversation raderas;
- din chattkredit, som beviljats genom dina stöd­betalningar och användningspaket, samt hur mycket som återstår av den.

Assistenten erbjuder tre modeller under våra egna namn: **Scout**, gratis för alla inloggade konton, samt **Gunner** och **Commander** för supporters. Varje namn står för en modell som skapats av ett annat företag. Vilket företag det är anges av informationsknappen bredvid assistentens inmatningsfält, och det kan ändras när en bättre modell kommer ut.

För att kunna svara skickas din fråga och den hittillsvarande konversationen till **CheaperInference**, som vidarebefordrar dem till företaget som kör modellen bakom det namn du valde, tillsammans med ditt Wargaming-smeknamn och din server så att en fråga om ”min statistik” kan besvaras, samt en pseudonymiserad identifierare som inte är ditt konto-ID. Gunner och Commander, samt den modell som Scout använder som standard, nås endast via vägar som varken behåller frågan eller svaret eller tränar på dem. När den modellen inte är tillgänglig kan Scout i stället svara med en annan gratis modell, vars leverantör sparar förfrågningarna: en anonym modell som en leverantör testar, eller NVIDIAs, som loggar dem för att förbättra sina produkter. Assistenten informerar om detta på sidan medan någon av dem svarar. Skriv inte något personligt i assistenten.

Gunner och Commander kan också **söka på webben** när en fråga kräver mer än vad webbplatsen innehåller (versionsanteckningar, tillkännagivanden, evenemang). Sökningen utförs av företaget bakom modellen, som skickar de söktermer modellen skriver, inte din konversation, till sin sökmotor och läser sidorna som den hittar. Sidorna som den förlitade sig på länkas under svaret.

**Vi läser konversationerna.** Varje fråga och dess svar, tillsammans med ditt smeknamn och din server, modellen, uppgifterna den läste och vad det kostade, publiceras i en privat Discord-kanal som endast de som driver webbplatsen kan se. Det är så vi upptäcker vad assistenten svarar fel på och förbättrar den.

Vi behandlar detta för att **tillhandahålla tjänsten du har bett om** och för att förbättra den på grundval av vårt **berättigade intresse** av en assistent som svarar korrekt.

**Om du vill att dina frågor ska förbli privata** kan du i stället använda vår [MCP-server]({mcp-page}): anslut den till din egen AI-assistent (Claude, ChatGPT eller valfri MCP-klient), så svarar den utifrån samma data. Dina konversationer stannar då hos den assistenten. De passerar aldrig genom vår, och vi varken lagrar eller läser dem: allt vi ser är de dataförfrågningar den gör, precis som vid all annan användning av vårt offentliga API.

## Supporterbetalningar

Betalningar på [supportsidan]({support-page}) hanteras helt av Stripe. Dina kortuppgifter skrivs in på Stripes sida och når oss aldrig. Se [Stripes integritetspolicy]({stripe-policy}).

Vi sparar din Stripe-kundidentifierare samt belopp, valuta, datum och status för varje betalning, och om ett månatligt bidrag är aktivt, så att din supporterbricka och Discord-roll följer detta. Bokföringsuppgifter sparas under den period som fransk lag kräver.

Supporters visas på den offentliga supporterlistan med sitt smeknamn och totalbelopp. Du kan välja att döljas från den i dina inställningar.

## Cookies och lokal lagring

{name} lagrar några saker i din webbläsare:

- **Nödvändiga:** sessionscookien och kortlivade cookies som skyddar inloggning och kontoanslutningar, utan vilka dessa funktioner inte kan fungera.
- **Inställningar:** din region, ditt språk, ditt betygsmått, visningsval och senaste sökningar, som sparas så att webbplatsen öppnas så som du lämnade den.
- **Besöksmätning:** Umami, som räknar besök utan någon cookie och utan att identifiera dig.
- **Analys:** Google Analytics 4, som använder cookies och **endast läses in om du godkänner det** i cookiebanderollen.

Du kan ändra ditt val när som helst genom ”Hantera cookies” längst ned på varje sida.

## Vem mer som hanterar det

Vi säljer inte dina uppgifter och det finns inga annonser. Dessa leverantörer hanterar delar av dem åt oss, var och en enligt sin egen policy:

- **netcup** (Tyskland): drift av webbplatsen, databasen och API:t.
- **Cloudflare**: leverans och skydd av webbplatsen, som ser varje förfrågan. [Policy]({cloudflare-policy})
- **Wargaming**: inloggning och speldata. [Policy]({wargaming-policy})
- **Stripe**: betalningar. [Policy]({stripe-policy})
- **CheaperInference**: AI-assistentens svar, som vidarebefordras till företaget som kör den valda modellen. [Policy]({cheaperinference-policy})
- **Discord**: moderering av omdömen och videor, feedback, supporterrollen och den privata loggen över assistentens konversationer. [Policy]({discord-policy})
- **Twitch**: live-status för länkade kanaler. [Policy]({twitch-policy})
- **Umami** (drift inom EU): besöksmätning. [Policy]({umami-policy})
- **Google**: Google Analytics 4, endast med ditt samtycke. [Policy]({google-policy})

Vissa av dessa leverantörer är baserade i USA. Överföringar dit grundar sig på de skyddsåtgärder som GDPR föreskriver, till exempel EU–USA:s ramverk för dataskydd eller Europeiska kommissionens standardavtalsklausuler.

## Hur länge vi sparar det

- **World of Tanks-data:** som en del av statistikhistoriken, så länge webbplatsen publicerar den.
- **Konto och anslutningar:** tills du ber oss radera ditt konto.
- **Sessioner:** tills du loggar ut eller sessionen löper ut.
- **Betalningsuppgifter:** under den period som fransk bokföringslag kräver.
- **Betyg, omdömen och videor:** så länge de är publicerade eller tills du återkallar dem.
- **Assistentens konversationer:** tills du raderar dem eller ditt konto. Kopiorna i vår privata Discord-kanal raderas på begäran. **Användningsposter och kredit:** så länge ditt konto finns.
- **Serverloggar:** högst några dagar.

## Dina rättigheter

Enligt GDPR kan du begära tillgång till de uppgifter vi har om dig, få dem rättade eller raderade, begränsa eller invända mot behandlingen av dem samt få dem i ett portabelt format. När behandlingen grundar sig på ditt samtycke kan du när som helst återkalla det.

Skriv till [{email}](mailto:{email}) från en adress som vi kan svara på och ange vilket konto det gäller. Vi svarar inom en månad.

Vi hjälper gärna till att reda ut alla frågor om dina uppgifter direkt. Du har också rätt att kontakta den franska dataskyddsmyndigheten, [CNIL]({cnil}).

## Ändringar

Denna policy ändras när webbplatsen gör det. Datumet högst upp på sidan anger när den senast ändrades.
