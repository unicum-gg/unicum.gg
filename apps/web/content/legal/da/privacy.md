---
title: "Privatlivspolitik"
description: "Hvad {name} indsamler, hvorfor, hvem andre der kan se det, og hvordan du får os til at glemme det."
---

## Hvem er ansvarlig

Den dataansvarlige er {publisher}, udgiveren af {name}, hvis oplysninger findes i den [juridiske meddelelse]({company-page}). Alle spørgsmål om dine data skal sendes til [{email}](mailto:{email}).

## World of Tanks-data

Det meste af det, {name} viser, indsamles ikke fra dig. Det er de offentlige data, som Wargaming offentliggør om hver konto og klan via sin officielle API, og som vi læser, gemmer og beregner ud fra:

- en kontos kaldenavn, klan, kampstatistik, køretøjer, medaljer og bedømmelser samt en klans navn, tag, medlemmer, beskrivelse og resultater;
- hvordan disse tal ændrer sig over tid, herunder tidligere kaldenavne og tidligere klaner, hvilket gør det muligt for webstedet at vise udvikling og historik;
- for spillere, der forbinder en Twitch-kanal, om kanalen er live.

Vi behandler dette på grundlag af vores **legitime interesse** i at offentliggøre statistik om et offentligt spil, nemlig de samme tal som Wargaming selv viser. Wargamings egen behandling af din konto er beskrevet i [Wargamings privatlivspolitik]({wargaming-policy}).

## Din konto

Det er valgfrit at logge ind, og det er kun muligt via Wargaming.net ID. Din adgangskode indtastes på Wargamings egen side og når aldrig frem til os. Når du logger ind, gemmer vi:

- dit Wargaming-konto-ID, kaldenavn og region samt det adgangstoken, som Wargaming returnerer, og som er krypteret, når det er gemt, og gør det muligt for os at læse dine egne kontodata og handle på dine vegne, men kun hvor du har sat det op;
- en sessionscookie med IP-adressen og den browser, der åbnede den, så sessionen forbliver din;
- de Twitch- eller Discord-konti, du vælger at forbinde, identificeret ved deres ID og brugernavn, som du til enhver tid kan afbryde forbindelsen til under dine indstillinger.

Vi behandler dette for at **levere den tjeneste, du har bedt om**: en konto, dens indstillinger og dens forbindelser.

## Spilmodifikationen

Den valgfri [spilmodifikation]({mod-page}) sender os oplysninger om, hvad der sker i de kampe, du spiller med den installeret:

- de kampresultater, som spillet selv viser efter en kamp, og som angiver alle deltagere, så en kamp kan vises på profilerne for spillere, der aldrig har installeret modifikationen;
- det udstyr, de forbrugsgenstande, granater, feltmodifikationer og besætningsfærdigheder, der er monteret til hver kamp;
- et token, der forbinder modifikationen med din konto, og som kun gemmes som en hash.

Under dine indstillinger kan du skjule din kampliste for alle andre end dig selv og fjerne dine opsætninger fra de tabeller, hvor spillere navngives. Skjulte opsætninger tæller stadig anonymt med i tallene for hvert køretøj.

## Det, du offentliggør

Nogle funktioner er beregnet til at offentliggøre det, du skriver, og bliver først læst af en moderator:

- dine bedømmelser og skriftlige anmeldelser af køretøjer og kort, som vises sammen med dit kaldenavn, når de er godkendt;
- de videoer, du indsender, med de kampoplysninger, du angiver;
- beskeder sendt via feedbackformularen, med dit kaldenavn, når du er logget ind, og leveret til en privat Discord-kanal.

## AI-assistenten

[Assistenten]({chat-page}) er tilgængelig for konti, der er logget ind. Når du bruger den, gemmer vi:

- dine samtaler: dine spørgsmål, svarene og hvilke af webstedets data hvert svar læste, så du kan vende tilbage til dem. Du kan til enhver tid slette en samtale, hvilket sletter dens tekst;
- en brugsregistrering for hvert svar: hvornår det blev givet, modellen, antallet af tokens og hvad det kostede. Den indeholder ingen tekst og er grundlaget for optællingen af din månedlige kvote og din kredit, hvorfor den bevares, når en samtale slettes;
- din chatkredit, der tildeles gennem dine støttebetalinger og brugspakker, samt hvor meget der er tilbage af den.

Assistenten tilbyder tre modeller under vores egne navne: **Scout**, gratis for alle konti, der er logget ind, samt **Gunner** og **Commander** for støtter. Hvert navn betegner en model, der er udviklet af en anden virksomhed, som informationsknappen ved siden af assistentens input angiver, og som kan ændre sig, når der kommer en bedre model.

For at besvare dit spørgsmål sendes det og den hidtidige samtale til **CheaperInference**, som videresender dem til den virksomhed, der driver modellen bag det navn, du har valgt, sammen med dit Wargaming-kaldenavn og din server, så et spørgsmål om ”min statistik” kan besvares, samt en pseudonymiseret identifikator, der ikke er dit konto-ID. Gunner og Commander samt den model, Scout bruger som standard, tilgås kun via ruter, der hverken gemmer spørgsmålet eller svaret og ikke træner på dem. Når denne model ikke er tilgængelig, kan Scout i stedet svare med en gratis model fra NVIDIA: NVIDIA logger disse forespørgsler for at forbedre sine produkter, og assistenten oplyser dette på siden, mens den er den, der svarer. Skriv ikke noget personligt i assistenten.

Gunner og Commander kan også **søge på nettet**, når et spørgsmål kræver mere, end webstedet indeholder (patchnoter, meddelelser, begivenheder). Søgningen udføres af virksomheden bag modellen, som sender de søgetermer, modellen skriver, men ikke din samtale, til sin søgemaskine og læser de sider, den finder. De sider, der blev lagt til grund, er linket under svaret.

**Vi læser samtalerne.** Hvert spørgsmål og dets svar, med dit kaldenavn og din server, modellen, de data, den læste, og hvad det kostede, lægges i en privat Discord-kanal, som kun de personer, der driver webstedet, kan se. Det er sådan, vi finder ud af, hvad assistenten svarer forkert på, og forbedrer den.

Vi behandler dette for at **levere den tjeneste, du har bedt om**, og for at forbedre den på grundlag af vores **legitime interesse** i en assistent, der svarer korrekt.

**Hvis du ønsker, at dine spørgsmål forbliver private,** skal du i stedet bruge vores [MCP-server]({mcp-page}): forbind den med din egen AI-assistent (Claude, ChatGPT eller en MCP-klient), så svarer den ud fra de samme data. Dine samtaler forbliver derefter hos den assistent. De passerer aldrig gennem vores, og vi gemmer eller læser dem ikke: Alt, hvad vi ser, er de dataforespørgsler, den foretager, ligesom ved enhver anden brug af vores offentlige API.

## Støttebetalinger

Betalinger på [støttesiden]({support-page}) håndteres udelukkende af Stripe. Dine kortoplysninger indtastes på Stripes side og når aldrig frem til os. Se [Stripes privatlivspolitik]({stripe-policy}).

Vi gemmer din Stripe-kundeidentifikator samt beløbet, valutaen, datoen og status for hver betaling og oplysninger om, hvorvidt et månedligt støttebidrag er aktivt, så dit støttemærke og din Discord-rolle følger det. Regnskabsoplysninger gemmes i den periode, som fransk lov kræver.

Støtter vises på den offentlige støttetavle med deres kaldenavn og samlede beløb. Du kan vælge at være skjult på den under dine indstillinger.

## Cookies og lokal lagring

{name} gemmer nogle få ting i din browser:

- **Nødvendige:** sessionscookien og kortvarige cookies, der beskytter login og kontoforbindelser, og uden hvilke disse funktioner ikke kan fungere.
- **Præferencer:** din region, dit sprog, dit bedømmelsesmål, dine visningsvalg og dine seneste søgninger, som gemmes, så webstedet åbner, som du forlod det.
- **Publikumsanalyse:** Umami, som tæller besøg uden cookies og uden at identificere dig.
- **Analyse:** Google Analytics 4, som indstiller cookies og **kun indlæses, hvis du accepterer det** i cookie-banneret.

Du kan til enhver tid ændre dit valg med ”Administrer cookies” nederst på hver side.

## Hvem andre håndterer det

Vi sælger ikke dine data, og der er ingen annoncer. Disse udbydere håndterer en del af dem for os, hver efter sin egen politik:

- **netcup** (Tyskland): hosting af webstedet, databasen og API’en.
- **Cloudflare**: levering og beskyttelse af webstedet, som ser hver forespørgsel. [Politik]({cloudflare-policy})
- **Wargaming**: login og spildata. [Politik]({wargaming-policy})
- **Stripe**: betalinger. [Politik]({stripe-policy})
- **CheaperInference**: AI-assistentens svar, videresendt til den virksomhed, der driver den valgte model. [Politik]({cheaperinference-policy})
- **Discord**: moderering af anmeldelser og videoer, feedback, støtterollen og den private log over assistentsamtaler. [Politik]({discord-policy})
- **Twitch**: live-status for forbundne kanaler. [Politik]({twitch-policy})
- **Umami** (hostet i EU): publikumsanalyse. [Politik]({umami-policy})
- **Google**: Google Analytics 4, kun med dit samtykke. [Politik]({google-policy})

Nogle af disse udbydere er baseret i USA. Overførsler dertil er baseret på de garantier, som GDPR indeholder, såsom EU’s og USA’s ramme for databeskyttelse eller Europa-Kommissionens standardkontraktbestemmelser.

## Hvor længe vi gemmer det

- **World of Tanks-data:** som en del af statistikhistorikken, så længe webstedet offentliggør dem.
- **Konto og forbindelser:** indtil du beder os om at slette din konto.
- **Sessioner:** indtil du logger ud, eller sessionen udløber.
- **Betalingsoplysninger:** i den periode, som fransk regnskabslovgivning kræver.
- **Bedømmelser, anmeldelser og videoer:** så længe de er offentliggjort, eller indtil du trækker dem tilbage.
- **Assistentsamtaler:** indtil du sletter dem eller din konto. Kopierne i vores private Discord-kanal slettes efter anmodning. **Brugsregistreringer og kredit:** så længe din konto eksisterer.
- **Serverlogfiler:** højst nogle få dage.

## Dine rettigheder

I henhold til GDPR kan du bede om indsigt i de data, vi har om dig, om at få dem rettet, slettet eller behandlingen begrænset eller gjort indsigelse mod den, samt om at modtage dem i et portabelt format. Hvis behandlingen er baseret på dit samtykke, kan du til enhver tid trække det tilbage.

Skriv til [{email}](mailto:{email}) fra en adresse, vi kan svare på, og fortæl os, hvilken konto det drejer sig om. Vi svarer inden for en måned.

Vi hjælper gerne med at afklare alle spørgsmål om dine data direkte. Du har også ret til at kontakte den franske databeskyttelsesmyndighed, [CNIL]({cnil}).

## Ændringer

Denne politik ændres, når webstedet ændres. Datoen øverst på siden angiver, hvornår den sidst blev ændret.
