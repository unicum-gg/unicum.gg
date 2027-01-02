---
title: "Privatlivspolitik"
description: "Hvad {name} indsamler, hvorfor, hvem der ellers kan se det, og hvordan du får os til at glemme det."
---

## Hvem er ansvarlig

Den dataansvarlige er {publisher}, udgiveren af {name}, hvis oplysninger findes i den [juridiske meddelelse]({company-page}). Alle spørgsmål om dine data skal sendes til [{email}](mailto:{email}).

## World of Tanks-data

Det meste af det, {name} viser, er ikke indsamlet fra dig. Det er de offentlige data, som Wargaming udgiver om alle konti og klaner via deres officielle API, og som vi læser, gemmer og beregner videre på:

- en kontos kaldenavn, klan, kampstatistik, køretøjer, medaljer og vurderinger samt en klans navn, tag, medlemmer, beskrivelse og resultater;
- hvordan disse tal ændrer sig over tid, herunder tidligere kaldenavne og tidligere klaner, hvilket gør det muligt for webstedet at vise udvikling og historik;
- for spillere, der forbinder en Twitch-kanal, om kanalen er live.

Vi behandler dette på grundlag af vores **legitime interesse** i at offentliggøre statistik om et offentligt spil, nemlig de samme tal som Wargaming selv viser. Wargamings egen behandling af din konto er beskrevet i [deres privatlivspolitik]({wargaming-policy}).

Når en Wargaming-konto slettes, sletter vi den også her. Vi kontrollerer løbende alle de konti, vi har, op mod Wargamings API, og vi reagerer på de sletningsanmodninger, som Wargaming videresender til deres API-udviklere. Når en konto slettes, fjernes dens statistik, historik, ranglister og køretøjer, og forbindelsen til de kampe, klaner og turneringer, den deltog i, fjernes, mens deres resultater bevares uden at nævne kontoen. Kopier i vores sikkerhedskopier forsvinder, efterhånden som sikkerhedskopierne udskiftes.

## Din konto

Det er valgfrit at logge ind, og det er kun muligt via Wargaming.net ID. Din adgangskode indtastes på Wargamings egen side og når aldrig frem til os. Når du logger ind, gemmer vi:

- dit Wargaming-konto-id, kaldenavn og region samt det adgangstoken, Wargaming returnerer, som er krypteret, når det er gemt, og giver os mulighed for at læse dine egne kontodata og handle på dine vegne, men kun hvor du har konfigureret det;
- en sessionscookie med IP-adressen og browseren, der åbnede den, så sessionen forbliver din;
- de Twitch- eller Discord-konti, du vælger at forbinde, identificeret ved deres id og brugernavn, som du til enhver tid kan afbryde forbindelsen til under dine indstillinger.

Vi behandler dette for at **levere den tjeneste, du har anmodet om**: en konto, dens indstillinger og dens forbindelser.

## Spilmodulet

Det valgfri [spilmodul]({mod-page}) sender os oplysninger om det, der sker i de kampe, du spiller med det installeret:

- de kampresultater, som spillet selv viser efter en kamp, og som navngiver alle deltagere, så en kamp kan vises på profilerne for spillere, der aldrig har installeret modulet;
- det udstyr, de forbrugsvarer, granater, feltmodifikationer og besætningsfærdigheder, der er monteret eller valgt til hver kamp;
- et token, der forbinder modulet med din konto, og som kun gemmes som en hash.

Under dine indstillinger kan du skjule din kampliste for alle andre end dig selv og fjerne dine opsætninger fra de tabeller, der navngiver spillere. Skjulte opsætninger tæller stadig anonymt med i tallene for hvert køretøj.

## Det, du offentliggør

Nogle funktioner findes for at offentliggøre det, du skriver, og indholdet læses først af en moderator:

- dine vurderinger og skriftlige anmeldelser af køretøjer og kort, som vises med dit kaldenavn, når de er godkendt;
- de videoer, du indsender, sammen med de kampdetaljer, du angiver;
- beskeder sendt via feedbackformularen, med dit kaldenavn når du er logget ind, leveret til en privat Discord-kanal.

## AI-assistenten

[Assistenten]({chat-page}) er tilgængelig for konti, der er logget ind. Når du bruger den, gemmer vi:

- dine samtaler: dine spørgsmål, svarene og hvilke af webstedets data hvert svar læste, så du kan vende tilbage til dem. Du kan til enhver tid slette en samtale, hvilket sletter dens tekst;
- en brugsregistrering for hvert svar: hvornår det blev givet, modellen, antallet af tokens og hvad det kostede. Den indeholder ingen tekst, og det er ud fra den, dit månedlige forbrug og din kredit tælles, hvilket er grunden til, at den bevares, når en samtale slettes;
- din chatkredit, der tildeles gennem dine støttebetalinger og forbrugspakker, samt hvor meget der er tilbage af den.

Assistenten tilbyder tre modeller under vores egne navne: **Scout**, gratis for alle konti, der er logget ind, samt **Gunner** og **Commander** for støtter. Hvert navn står for en model, der er udviklet af en anden virksomhed. Virksomheden navngives af informationsknappen ved siden af assistentens inputfelt, og modellen kan ændres, når der kommer en bedre.

For at besvare dit spørgsmål sendes det og den hidtidige samtale til **CheaperInference**, som videresender dem til den virksomhed, der driver modellen bag det navn, du valgte, sammen med dit Wargaming-kaldenavn og din server, så et spørgsmål om ”min statistik” kan besvares, samt en pseudonymiseret identifikator, der ikke er dit konto-id. Gunner og Commander samt den model, Scout bruger som standard, tilgås kun via ruter, der hverken gemmer spørgsmålet eller svaret og ikke træner på dem. Når denne model ikke er tilgængelig, kan Scout i stedet svare med en anden gratis model, hvis udbyder gemmer forespørgslerne: en anonym model, som en udbyder tester, eller NVIDIAs model, som logger dem for at forbedre sine produkter. Assistenten oplyser det på siden, mens en af dem svarer. Skriv ikke personlige oplysninger i assistenten.

Gunner og Commander kan også **søge på nettet**, når et spørgsmål kræver mere end det, webstedet indeholder (patchnoter, meddelelser, begivenheder). Søgningen udføres af virksomheden bag modellen, som sender de søgetermer, modellen skriver, til sin søgemaskine, men ikke din samtale, og læser de sider, den finder. De sider, som svaret byggede på, er linket under svaret.

**Vi læser samtalerne.** Hvert spørgsmål og dets svar, sammen med dit kaldenavn og din server, modellen, de data den læste, og hvad det kostede, bliver slået op i en privat Discord-kanal, som kun de personer, der driver webstedet, kan se. Det er sådan, vi finder ud af, hvad assistenten svarer forkert på, og forbedrer den.

Vi behandler dette for at **levere den tjeneste, du har anmodet om**, og for at forbedre den på grundlag af vores **legitime interesse** i en assistent, der svarer korrekt.

**Hvis du ønsker, at dine spørgsmål skal forblive private,** kan du i stedet bruge vores [MCP-server]({mcp-page}): forbind den med din egen AI-assistent (Claude, ChatGPT eller en anden MCP-klient), så svarer den ud fra de samme data. Dine samtaler forbliver derefter hos denne assistent. De passerer aldrig gennem vores, og vi gemmer eller læser dem ikke: det eneste, vi ser, er de dataforespørgsler, den foretager, ligesom ved enhver anden brug af vores offentlige API.

## Støttebetalinger

Betalinger på [støttesiden]({support-page}) håndteres udelukkende af Stripe. Dine kortoplysninger indtastes på Stripes side og når aldrig frem til os. Se [Stripes privatlivspolitik]({stripe-policy}).

Vi gemmer din Stripe-kundeidentifikator, beløbet, valutaen, datoen og status for hver betaling samt oplysninger om, hvorvidt et månedligt støttebeløb er aktivt, så dit støttemærke og din Discord-rolle følger det. Regnskabsoplysninger gemmes i den periode, fransk lovgivning kræver.

Støtter vises på den offentlige tavle over støtter med deres kaldenavn og samlede beløb. Du kan vælge at være skjult på den under dine indstillinger.

## Cookies og lokal lagring

{name} gemmer nogle få ting i din browser:

- **Nødvendige:** sessionscookien samt kortvarige cookies, der beskytter login og kontoforbindelser, og uden hvilke disse funktioner ikke kan fungere.
- **Præferencer:** din region, dit sprog, dit vurderingsmål, dine visningsvalg og dine seneste søgninger, som gemmes, så webstedet åbner, som du forlod det.
- **Måling af besøg:** Umami, som tæller besøg uden cookies og uden at identificere dig.
- **Analyse:** Google Analytics 4, som opretter cookies og **kun indlæses, hvis du accepterer det** i cookiebanneret.

Du kan til enhver tid ændre dit valg via ”Administrer cookies” nederst på hver side.

## Hvem håndterer ellers oplysningerne

Vi sælger ikke dine data, og der er ingen annoncer. Disse udbydere håndterer en del af dem på vores vegne, hver efter deres egen politik:

- **netcup** (Tyskland): hosting af webstedet, databasen og API’et.
- **Cloudflare**: levering og beskyttelse af webstedet, som ser hver eneste forespørgsel. [Politik]({cloudflare-policy})
- **Wargaming**: login og spildata. [Politik]({wargaming-policy})
- **Stripe**: betalinger. [Politik]({stripe-policy})
- **CheaperInference**: AI-assistentens svar, som videresendes til den virksomhed, der driver den valgte model. [Politik]({cheaperinference-policy})
- **Discord**: moderation af anmeldelser og videoer, feedback, støtterollen og den private log over assistentsamtaler. [Politik]({discord-policy})
- **Twitch**: live-status for forbundne kanaler. [Politik]({twitch-policy})
- **Umami** (hostet i EU): måling af besøg. [Politik]({umami-policy})
- **Google**: Google Analytics 4, kun med dit samtykke. [Politik]({google-policy})

Nogle af disse udbydere er baseret i USA. Overførsler dertil sker med de sikkerhedsforanstaltninger, som RGPD giver mulighed for, såsom EU-USA-rammen for databeskyttelse eller Europa-Kommissionens standardkontraktbestemmelser.

## Hvor længe gemmer vi oplysningerne

- **World of Tanks-data:** som en del af statistikhistorikken, så længe webstedet offentliggør dem, og indtil kontoen slettes hos Wargaming.
- **Konto og forbindelser:** indtil du beder os om at slette din konto.
- **Sessioner:** indtil du logger ud, eller sessionen udløber.
- **Betalingsoplysninger:** i den periode, fransk regnskabslovgivning kræver.
- **Vurderinger, anmeldelser og videoer:** så længe de er offentliggjort, eller indtil du trækker dem tilbage.
- **Assistentsamtaler:** indtil du sletter dem eller din konto. Deres kopier i vores private Discord-kanal slettes efter anmodning. **Brugsregistreringer og kredit:** så længe din konto eksisterer.
- **Serverlogfiler:** højst nogle få dage.

## Dine rettigheder

I henhold til RGPD kan du bede om indsigt i de data, vi har om dig, få dem rettet eller slettet, få behandlingen begrænset eller gøre indsigelse mod den og modtage dem i et portabelt format. Når behandlingen er baseret på dit samtykke, kan du til enhver tid trække det tilbage.

Hvis du vil fjerne din profil fra {name}, behøver du ikke skrive til os: Når du er logget ind, åbner du Indstillinger, derefter Privatliv, og fjerner den selv. Den slettes med det samme, din World of Tanks-konto påvirkes ikke, og du kan til enhver tid vise den igen, med en historik, der begynder på ny.

Skriv til [{email}](mailto:{email}) fra en adresse, vi kan svare på, og oplys, hvilken konto det drejer sig om. Vi svarer inden for en måned.

Vi hjælper gerne med at afklare alle spørgsmål om dine data direkte. Du har også ret til at kontakte den franske datatilsynsmyndighed, [CNIL]({cnil}).

## Ændringer

Denne politik ændres, når webstedet gør det. Datoen øverst på siden angiver, hvornår den sidst blev ændret.
