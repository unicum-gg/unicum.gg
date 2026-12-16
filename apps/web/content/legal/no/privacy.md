---
title: "Personvernerklæring"
description: "Hva {name} samler inn, hvorfor, hvem andre som ser det, og hvordan du får oss til å glemme det."
---

## Hvem som er ansvarlig

Den behandlingsansvarlige er {publisher}, utgiveren av {name}, og opplysningene om utgiveren finnes i [det juridiske varselet]({company-page}). Alle spørsmål om dataene dine kan sendes til [{email}](mailto:{email}).

## World of Tanks-data

Det meste av det {name} viser, samles ikke inn fra deg. Det er offentlige data som Wargaming publiserer om alle kontoer og klaner gjennom sitt offisielle API, og som vi leser, lagrer og beregner ut fra:

- en kontos kallenavn, klan, kampstatistikk, kjøretøy, medaljer og rangeringer, samt en klans navn, merke, medlemmer, beskrivelse og resultater;
- hvordan disse tallene endrer seg over tid, inkludert tidligere kallenavn og tidligere klaner, noe som gjør det mulig for nettstedet å vise utvikling og historikk;
- for spillere som kobler til en Twitch-kanal, om kanalen er direkte.

Vi behandler dette på grunnlag av vår **berettigede interesse** i å publisere statistikk om et offentlig spill, de samme tallene som Wargaming selv viser. Wargamings egen behandling av kontoen din er beskrevet i [personvernerklæringen deres]({wargaming-policy}).

## Kontoen din

Innlogging er valgfritt, og er bare mulig gjennom Wargaming.net ID. Passordet ditt skrives inn på Wargamings egen side og kommer aldri til oss. Når du logger inn, lagrer vi:

- Wargaming-konto-ID-en din, kallenavnet og regionen din, samt tilgangstokenet Wargaming returnerer, som er kryptert ved lagring og lar oss lese dine egne kontodata og handle på dine vegne bare der du har satt det opp;
- en øktinformasjonskapsel, med IP-adressen og nettleseren som åpnet den, slik at økten forblir din;
- Twitch- eller Discord-kontoene du velger å koble til, identifisert ved ID og brukernavn, som du når som helst kan koble fra i innstillingene dine.

Vi behandler dette for å **levere tjenesten du ba om**: en konto, innstillingene dens og tilkoblingene.

## Spillmodifikasjonen

Den valgfrie [spillmodifikasjonen]({mod-page}) sender oss det som skjer i kampene du spiller med den installert:

- kampresultatene spillet selv viser etter en kamp, som navngir alle deltakerne, slik at en kamp kan vises på profilene til spillere som aldri installerte modifikasjonen;
- utstyret, forbruksvarer, granater, feltmodifikasjoner og mannskapsferdigheter som er montert for hver kamp;
- et token som kobler modifikasjonen til kontoen din, lagret bare som en hash.

I innstillingene dine kan du skjule kamplisten din for alle andre enn deg selv og fjerne utrustningene dine fra tabellene som navngir spillere. Skjulte utrustninger teller fortsatt, anonymt, med i tallene for hvert kjøretøy.

## Det du publiserer

Noen funksjoner finnes for å publisere det du skriver, og innholdet leses først av en moderator:

- rangeringene og de skriftlige anmeldelsene dine av kjøretøy og kart, vist med kallenavnet ditt når de er godkjent;
- videoene du sender inn, med kampdetaljene du oppgir;
- meldinger sendt gjennom tilbakemeldingsskjemaet, med kallenavnet ditt når du er innlogget, levert til en privat Discord-kanal.

## AI-assistenten

[Assistenten]({chat-page}) er tilgjengelig for innloggede kontoer. Når du bruker den, lagrer vi:

- samtalene dine: spørsmålene dine, svarene og hvilke av nettstedets data hvert svar leste, slik at du kan gå tilbake til dem. Du kan slette en samtale når som helst, noe som sletter teksten;
- en bruksoppføring for hvert svar: når det ble gitt, modellen, antall tokens og hva det kostet. Den inneholder ingen tekst, og det er ut fra den den månedlige kvoten og kreditten din beregnes, og derfor blir den værende når en samtale slettes;
- chatkreditten din, som tildeles gjennom støttebetalinger og brukspakker, og hvor mye av den som gjenstår.

Assistenten tilbyr tre modeller under våre egne navn: **Scout**, gratis for alle innloggede kontoer, samt **Gunner** og **Commander** for støttespillere. Hvert navn står for en modell laget av et annet selskap, som informasjonsknappen ved siden av inndatafeltet til assistenten oppgir, og som kan endres når en bedre modell kommer.

For å svare sendes spørsmålet ditt og samtalen så langt til **CheaperInference**, som videresender dem til selskapet som driver modellen bak navnet du valgte, sammen med Wargaming-kallenavnet og serveren din slik at et spørsmål om «min statistikk» kan besvares, samt en pseudonymisert identifikator som ikke er konto-ID-en din. Gunner og Commander, og modellen Scout bruker som standard, nås bare gjennom ruter som verken beholder spørsmålet eller svaret eller trener på dem. Når denne modellen ikke er tilgjengelig, kan Scout svare med en annen gratis modell i stedet, hvis leverandør beholder forespørslene: en anonym modell som en leverandør tester, eller NVIDIAs modell, som logger dem for å forbedre produktene sine. Assistenten opplyser om dette på siden mens en av dem svarer. Ikke skriv noe personlig i assistenten.

Gunner og Commander kan også **søke på nettet** når et spørsmål krever mer enn det nettstedet inneholder (oppdateringsnotater, kunngjøringer, arrangementer). Søkingen utføres av selskapet bak modellen, som sender søkeordene modellen skriver, ikke samtalen din, til søkemotoren sin og leser sidene den finner. Sidene den bygget svaret på, lenkes under svaret.

**Vi leser samtalene.** Hvert spørsmål og svar, med kallenavnet og serveren din, modellen, dataene den leste og hva det kostet, legges ut i en privat Discord-kanal som bare personene som driver nettstedet kan se. Det er slik vi finner ut hva assistenten svarer feil på og forbedrer den.

Vi behandler dette for å **levere tjenesten du ba om**, og for å forbedre den på grunnlag av vår **berettigede interesse** i en assistent som svarer riktig.

**Hvis du vil at spørsmålene dine skal forbli private,** kan du i stedet bruke vår [MCP-server]({mcp-page}): koble den til din egen AI-assistent (Claude, ChatGPT eller en annen MCP-klient), så svarer den ut fra de samme dataene. Samtalene dine forblir da hos denne assistenten. De går aldri gjennom vår, og vi verken lagrer eller leser dem: alt vi ser, er dataforespørslene den gjør, på samme måte som ved annen bruk av vårt offentlige API.

## Støttebetalinger

Betalinger på [støttesiden]({support-page}) håndteres i sin helhet av Stripe. Kortopplysningene dine skrives inn på Stripes side og kommer aldri til oss. Se [Stripes personvernerklæring]({stripe-policy}).

Vi oppbevarer Stripe-kundeidentifikatoren din, beløpet, valutaen, datoen og statusen for hver betaling, samt om et månedlig bidrag er aktivt, slik at støttespillermerket og Discord-rollen din følger dette. Regnskapsopplysninger oppbevares så lenge fransk lov krever.

Støttespillere vises på den offentlige støttespillerlisten med kallenavnet sitt og totalsummen. Du kan velge å skjule deg fra den i innstillingene dine.

## Informasjonskapsler og lokal lagring

{name} lagrer noen få ting i nettleseren din:

- **Nødvendig:** øktinformasjonskapselen og kortvarige informasjonskapsler som beskytter innlogging og kontotilkoblinger, og som disse funksjonene ikke kan fungere uten.
- **Preferanser:** regionen, språket, rangeringsmålet, visningsvalgene og nylige søk, lagret slik at nettstedet åpnes slik du forlot det.
- **Publikumsmåling:** Umami, som teller besøk uten informasjonskapsler og uten å identifisere deg.
- **Analyse:** Google Analytics 4, som setter informasjonskapsler og **bare lastes inn hvis du godtar det** i informasjonskapselbanneret.

Du kan endre valget ditt når som helst med «Administrer informasjonskapsler» nederst på hver side.

## Hvem andre som behandler det

Vi selger ikke dataene dine, og det finnes ingen annonser. Disse leverandørene behandler deler av dem på våre vegne, hver etter sin egen policy:

- **netcup** (Tyskland): hosting av nettstedet, databasen og API-et.
- **Cloudflare**: levering og beskyttelse av nettstedet, som ser hver forespørsel. [Policy]({cloudflare-policy})
- **Wargaming**: innlogging og spilldata. [Policy]({wargaming-policy})
- **Stripe**: betalinger. [Policy]({stripe-policy})
- **CheaperInference**: AI-assistentens svar, videresendt til selskapet som driver den valgte modellen. [Policy]({cheaperinference-policy})
- **Discord**: moderering av anmeldelser og videoer, tilbakemeldinger, støttespillerrollen og den private loggen over assistentsamtaler. [Policy]({discord-policy})
- **Twitch**: direktestatus for tilkoblede kanaler. [Policy]({twitch-policy})
- **Umami** (hostet i EU): publikumsmåling. [Policy]({umami-policy})
- **Google**: Google Analytics 4, bare med samtykket ditt. [Policy]({google-policy})

Noen av disse leverandørene er basert i USA. Overføringer dit skjer med grunnlag i beskyttelsestiltakene GDPR gir adgang til, for eksempel EU-US Data Privacy Framework eller Europakommisjonens standard personvernbestemmelser.

## Hvor lenge vi oppbevarer det

- **World of Tanks-data:** som del av statistikkhistorikken, så lenge nettstedet publiserer det.
- **Konto og tilkoblinger:** til du ber oss slette kontoen din.
- **Økter:** til du logger ut eller økten utløper.
- **Betalingsopplysninger:** så lenge fransk regnskapslov krever.
- **Rangeringer, anmeldelser og videoer:** så lenge de er publisert, eller til du trekker dem tilbake.
- **Assistentsamtaler:** til du sletter dem eller kontoen din. Kopiene av dem i vår private Discord-kanal slettes på forespørsel. **Bruksoppføringer og kreditt:** så lenge kontoen din eksisterer.
- **Serverlogger:** høyst noen få dager.

## Dine rettigheter

Etter GDPR kan du be om innsyn i dataene vi har om deg, få dem rettet, slettet eller behandlingen begrenset eller protestere mot behandlingen, og motta dem i et portabelt format. Når behandlingen bygger på samtykket ditt, kan du trekke det tilbake når som helst.

Skriv til [{email}](mailto:{email}) fra en adresse vi kan svare til, og oppgi hvilken konto henvendelsen gjelder. Vi svarer innen én måned.

Vi hjelper deg gjerne med å avklare alle spørsmål om dataene dine direkte. Du har også rett til å kontakte det franske datatilsynet, [CNIL]({cnil}).

## Endringer

Denne erklæringen endres når nettstedet gjør det. Datoen øverst på siden viser når den sist ble endret.
