---
title: "Privatlivspolitik"
description: "Hvad {name} indsamler, hvorfor, hvem der ellers ser det, og hvordan du får os til at glemme det."
---

## Hvem er ansvarlig

Den dataansvarlige er {publisher}, udgiveren af {name}, hvis oplysninger findes i den [juridiske meddelelse]({company-page}). Alle spørgsmål om dine data skal sendes til [{email}](mailto:{email}).

## World of Tanks-data

Det meste af det, {name} viser, indsamles ikke fra dig. Det er de offentlige data, Wargaming offentliggør om alle konti og klaner gennem sin officielle API, som vi læser, gemmer og beregner ud fra:

- en kontos kaldenavn, klan, kampstatistik, køretøjer, medaljer og bedømmelser samt en klans navn, mærke, medlemmer, beskrivelse og resultater;
- hvordan disse tal ændrer sig over tid, herunder tidligere kaldenavne og tidligere klaner, hvilket gør det muligt for webstedet at vise udvikling og historik;
- for spillere, der forbinder en Twitch-kanal, om kanalen er live.

Vi behandler dette på grundlag af vores **legitime interesse** i at offentliggøre statistik om et offentligt spil, de samme tal som Wargaming selv viser. Wargamings egen behandling af din konto er beskrevet i [privatlivspolitikken]({wargaming-policy}).

## Din konto

Det er valgfrit at logge ind, og det er kun muligt gennem Wargaming.net ID. Din adgangskode indtastes på Wargamings egen side og når aldrig frem til os. Når du logger ind, gemmer vi:

- dit Wargaming-konto-ID, kaldenavn og region samt det adgangstoken, Wargaming returnerer, som er krypteret ved lagring og giver os mulighed for at læse dine egne kontodata og handle på dine vegne, men kun hvor du har konfigureret det;
- en sessionscookie med IP-adressen og den browser, der åbnede den, så sessionen forbliver din;
- de Twitch- eller Discord-konti, du vælger at forbinde, identificeret ved deres ID og brugernavn, som du når som helst kan afbryde forbindelsen til under dine indstillinger.

Vi behandler dette for at **levere den tjeneste, du har bedt om**: en konto, dens indstillinger og dens forbindelser.

## Spilmodulet

Det valgfri [spilmodul]({mod-page}) sender os oplysninger om det, der sker i de kampe, du spiller med det installeret:

- de kampresultater, som spillet selv viser efter en kamp, og som navngiver alle deltagere, så en kamp kan vises på profilerne for spillere, der aldrig har installeret modulet;
- det udstyr, de forbrugsvarer, granater, feltmodifikationer og besætningsfærdigheder, der er monteret til hver kamp;
- et token, der forbinder modulet med din konto, gemt udelukkende som en hash.

Under dine indstillinger kan du skjule din kampliste for alle andre end dig selv og fjerne dine opsætninger fra de tabeller, der navngiver spillere. Skjulte opsætninger tæller stadig anonymt med i tallene for hvert køretøj.

## Det, du offentliggør

Nogle funktioner er beregnet til at offentliggøre det, du skriver, og bliver først læst af en moderator:

- dine bedømmelser og skriftlige anmeldelser af køretøjer og kort, som vises med dit kaldenavn, når de er godkendt;
- de videoer, du indsender, med de kampdetaljer, du angiver;
- beskeder sendt gennem feedbackformularen, med dit kaldenavn, når du er logget ind, leveret til en privat Discord-kanal.

## AI-assistenten

[Assistenten]({chat-page}) er tilgængelig for konti, der er logget ind. Når du bruger den, gemmer vi:

- dine samtaler: dine spørgsmål, svarene og hvilke af webstedets data hvert svar læste, så du kan vende tilbage til dem. Du kan til enhver tid slette en samtale, hvilket sletter dens tekst;
- en brugsregistrering for hvert svar: hvornår det blev givet, modellen, antallet af tokens og hvad det kostede. Den indeholder ingen tekst, og det er ud fra den, dit månedlige forbrug og din kredit opgøres, hvilket er grunden til, at den bliver stående, når en samtale slettes;
- din chatkredit, der tildeles gennem dine støttebetalinger og brugspakker, samt hvor meget der er tilbage af den.

Assistenten tilbyder tre modeller under vores egne navne: **Scout**, gratis for alle konti, der er logget ind, samt **Gunner** og **Commander** for støtter. Hvert navn står for en model, der er fremstillet af en anden virksomhed, som informationsknappen ved siden af assistentens inputfelt navngiver, og som kan ændre sig, når der kommer en bedre model.

For at svare sendes dit spørgsmål og den hidtidige samtale til **CheaperInference**, som videresender dem til den virksomhed, der driver modellen bag det navn, du har valgt, sammen med dit Wargaming-kaldenavn og din server, så et spørgsmål om “mine statistikker” kan besvares, samt en pseudonymiseret identifikator, der ikke er dit konto-ID. Gunner og Commander samt den model, Scout bruger som standard, tilgås kun gennem ruter, der hverken gemmer spørgsmålet eller svaret og ikke træner på dem. Når denne model ikke er tilgængelig, kan Scout i stedet svare med en anden gratis model, hvis udbyder opbevarer forespørgslerne: en anonym model, som en udbyder tester, eller NVIDIAs model, som logger dem for at forbedre sine produkter. Assistenten oplyser dette på siden, mens en af dem svarer. Skriv ikke personlige oplysninger i assistenten.

Gunner og Commander kan også **søge på nettet**, når et spørgsmål kræver mere, end webstedet indeholder (patchnoter, meddelelser, begivenheder). Søgningen udføres af virksomheden bag modellen, som sender de søgetermer, modellen skriver, ikke din samtale, til sin søgemaskine og læser de sider, den finder. De sider, den baserede sig på, er linket under svaret.

**Vi læser samtalerne.** Hvert spørgsmål og dets svar, sammen med dit kaldenavn og din server, modellen, de data den læste, og hvad det kostede, offentliggøres i en privat Discord-kanal, som kun de personer, der driver webstedet, kan se. Det er sådan, vi finder ud af, hvad assistenten svarer forkert på, og forbedrer den.

Vi behandler dette for at **levere den tjeneste, du har bedt om**, og for at forbedre den på grundlag af vores **legitime interesse** i en assistent, der svarer korrekt.

**Hvis du ønsker, at dine spørgsmål forbliver private,** skal du i stedet bruge vores [MCP-server]({mcp-page}): forbind den til din egen AI-assistent (Claude, ChatGPT eller en anden MCP-klient), så svarer den ud fra de samme data. Dine samtaler forbliver derefter hos denne assistent. De passerer aldrig gennem vores assistent, og vi gemmer eller læser dem ikke: Alt, hvad vi ser, er de dataforespørgsler, den foretager, ligesom ved enhver anden brug af vores offentlige API.

## Støttebetalinger

Betalinger på [støttesiden]({support-page}) håndteres udelukkende af Stripe. Dine kortoplysninger indtastes på Stripes side og når aldrig frem til os. Se [Stripes privatlivspolitik]({stripe-policy}).

Vi gemmer din Stripe-kundeidentifikator, beløbet, valutaen, datoen og status for hver betaling samt om et månedligt støttebidrag er aktivt, så dit støttemærke og din Discord-rolle følger dette. Regnskabsoplysninger opbevares i den periode, fransk lov kræver.

Støtter vises på den offentlige støttetavle med deres kaldenavn og samlede beløb. Du kan vælge at være skjult for den i dine indstillinger.

## Cookies og lokal lagring

{name} gemmer nogle få ting i din browser:

- **Nødvendige:** sessionscookien samt kortvarige cookies, der beskytter login og kontoforbindelser, og uden hvilke disse funktioner ikke kan fungere.
- **Præferencer:** din region, dit sprog, dit bedømmelsesmål, dine visningsvalg og dine seneste søgninger, gemt så webstedet åbner, som du forlod det.
- **Publikums-måling:** Umami, som tæller besøg uden cookies og uden at identificere dig.
- **Analyse:** Google Analytics 4, som sætter cookies og **kun indlæses, hvis du accepterer det** i cookiebanneret.

Du kan til enhver tid ændre dit valg med “Administrer cookies” nederst på hver side.

## Hvem andre behandler oplysningerne

Vi sælger ikke dine data, og der er ingen annoncer. Disse udbydere håndterer en del af dem for os, hver efter sin egen politik:

- **netcup** (Tyskland): hosting af webstedet, databasen og API’en.
- **Cloudflare**: levering og beskyttelse af webstedet, som ser hver eneste forespørgsel. [Politik]({cloudflare-policy})
- **Wargaming**: login og spildata. [Politik]({wargaming-policy})
- **Stripe**: betalinger. [Politik]({stripe-policy})
- **CheaperInference**: AI-assistentens svar, videresendt til den virksomhed, der driver den valgte model. [Politik]({cheaperinference-policy})
- **Discord**: moderering af anmeldelser og videoer, feedback, støtterollen og den private log over assistentsamtaler. [Politik]({discord-policy})
- **Twitch**: live-status for forbundne kanaler. [Politik]({twitch-policy})
- **Umami** (hostet i EU): publikums-måling. [Politik]({umami-policy})
- **Google**: Google Analytics 4, kun med dit samtykke. [Politik]({google-policy})

Nogle af disse udbydere er baseret i USA. Overførsler dertil baseres på de garantier, som GDPR indeholder, såsom EU-US Data Privacy Framework eller Europa-Kommissionens standardkontraktbestemmelser.

## Hvor længe vi gemmer det

- **World of Tanks-data:** som en del af statistikhistorikken, så længe webstedet offentliggør dem.
- **Konto og forbindelser:** indtil du beder os om at slette din konto.
- **Sessioner:** indtil du logger ud, eller sessionen udløber.
- **Betalingsoplysninger:** i den periode, fransk regnskabslov kræver.
- **Bedømmelser, anmeldelser og videoer:** så længe de er offentliggjort, eller indtil du trækker dem tilbage.
- **Assistentsamtaler:** indtil du sletter dem eller din konto. Kopierne af dem i vores private Discord-kanal slettes efter anmodning. **Brugsregistreringer og kredit:** så længe din konto eksisterer.
- **Serverlogfiler:** højst nogle få dage.

## Dine rettigheder

I henhold til GDPR kan du bede om indsigt i de data, vi har om dig, om at få dem rettet, slettet eller behandlingen af dem begrænset eller gjort indsigelse mod, samt om at modtage dem i et portabelt format. Hvis behandlingen er baseret på dit samtykke, kan du til enhver tid trække det tilbage.

Skriv til [{email}](mailto:{email}) fra en adresse, vi kan svare på, og fortæl os, hvilken konto det drejer sig om. Vi svarer inden for en måned.

Vi vil gerne afklare alle spørgsmål om dine data direkte. Du har også ret til at kontakte den franske databeskyttelsesmyndighed, [CNIL]({cnil}).

## Ændringer

Denne politik ændres, når webstedet ændres. Datoen øverst på siden angiver, hvornår den sidst blev ændret.
