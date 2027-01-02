---
title: "Politika privatnosti"
description: "Šta {name} prikuplja, zašto, ko još to vidi i kako tražiti da to zaboravimo."
---

## Ko je odgovoran

Voditelj obrade podataka je {publisher}, izdavač stranice {name}, čiji su podaci navedeni u [pravnom obavještenju]({company-page}). Sva pitanja o vašim podacima šaljite na [{email}](mailto:{email}).

## Podaci za World of Tanks

Većina onoga što {name} prikazuje ne prikuplja se od vas. To su javni podaci koje Wargaming objavljuje o svakom računu i klanu putem svog zvaničnog API-ja, a mi ih čitamo, pohranjujemo i obrađujemo:

- nadimak računa, klan, statistike bitaka, vozila, medalje i rejtinge, kao i naziv klana, njegovu oznaku, članove, opis i rezultate;
- kako se ti podaci mijenjaju tokom vremena, uključujući prethodne nadimke i prethodne klanove, što stranici omogućava prikaz napretka i istorije;
- za igrače koji povežu Twitch kanal, informaciju da li je taj kanal uživo.

Obrađujemo ih na osnovu našeg **legitimnog interesa** za objavljivanje statistika o javnoj igri, istih podataka koje i sam Wargaming prikazuje. Wargamingovo postupanje s vašim računom opisano je u [njegovoj politici privatnosti]({wargaming-policy}).

Kada se Wargaming račun izbriše, brišemo ga i ovdje. Svaki račun koji imamo neprekidno provjeravamo putem Wargamingovog API-ja i postupamo po zahtjevima za brisanje koje Wargaming prosljeđuje programerima svog API-ja. Brisanjem računa uklanjaju se njegove statistike, istorija, rangiranja i vozila, a račun se odvaja od bitaka, klanova i turnira u kojima je učestvovao, dok njihovi rezultati ostaju bez navođenja tog računa. Kopije u našim sigurnosnim kopijama nestaju kako se sigurnosne kopije rotiraju.

## Vaš račun

Prijava nije obavezna i moguća je samo putem Wargaming.net ID-a. Lozinku unosite na vlastitoj stranici Wargaminga i ona nikada ne dolazi do nas. Kada se prijavite, čuvamo:

- ID vašeg Wargaming računa, nadimak i regiju, kao i pristupni token koji Wargaming vraća, a koji je šifrovan u stanju mirovanja i omogućava nam da čitamo podatke o vašem računu i postupamo u vaše ime samo tamo gdje ste to podesili;
- kolačić sesije, s IP adresom i preglednikom koji su ga otvorili, kako bi sesija ostala vaša;
- Twitch ili Discord račune koje odaberete povezati, identificirane njihovim ID-om i korisničkim imenom, a koje možete u bilo kojem trenutku odspojiti u svojim postavkama.

Ovo obrađujemo kako bismo vam **pružili uslugu koju ste zatražili**: račun, njegove postavke i njegove veze.

## Modifikacija igre

Opcionalna [modifikacija igre]({mod-page}) šalje nam ono što se dešava u bitkama koje igrate dok je instalirana:

- rezultate bitke koje sama igra prikazuje nakon bitke i u kojima se navodi svaki učesnik, pa se bitka može pojaviti na profilima igrača koji nikada nisu instalirali modifikaciju;
- opremu, potrošne predmete, granate, terenske modifikacije i vještine posade postavljene za svaku bitku;
- token koji povezuje modifikaciju s vašim računom, pohranjen samo kao hash.

U svojim postavkama možete sakriti listu bitaka od svih osim od sebe i ukloniti svoje konfiguracije iz tabela u kojima se navode igrači. Skrivene konfiguracije se i dalje anonimno uračunavaju u podatke za svako vozilo.

## Ono što objavljujete

Neke funkcije služe za objavljivanje onoga što napišete, a moderator ih prvo pregleda:

- vaše ocjene i pisane recenzije vozila i mapa, koje se nakon odobrenja prikazuju uz vaš nadimak;
- videozapisi koje pošaljete, s detaljima bitke koje navedete;
- poruke poslane putem obrasca za povratne informacije, s vašim nadimkom kada ste prijavljeni, koje se dostavljaju na privatni Discord kanal.

## AI asistent

[Asistent]({chat-page}) je dostupan prijavljenim računima. Kada ga koristite, čuvamo:

- vaše razgovore: vaša pitanja, odgovore i podatke stranice koje je svaki odgovor pročitao, kako biste im se mogli vratiti. Razgovor možete izbrisati u bilo kojem trenutku, čime se briše njegov tekst;
- zapis o korištenju za svaki odgovor: kada je dat, model, broj tokena i njegova cijena. Ne sadrži tekst i na osnovu njega se obračunavaju vaš mjesečni limit i vaš kredit, zbog čega ostaje i nakon brisanja razgovora;
- vaš kredit za razgovore, dodijeljen na osnovu uplata za podršku i paketa korištenja, kao i preostali iznos.

Asistent nudi tri modela pod našim vlastitim nazivima: **Scout**, besplatan za svaki prijavljeni račun, te **Gunner** i **Commander** za podržavaoce. Svaki naziv predstavlja model koji je napravila druga kompanija, a koju navodi dugme za informacije pored polja za unos asistentu, i koja se može promijeniti kada bude dostupan bolji model.

Da bi odgovorio, vaše pitanje i dotadašnji razgovor šalju se kompaniji **CheaperInference**, koja ih prosljeđuje kompaniji koja pokreće model iza naziva koji ste odabrali, zajedno s vašim Wargaming nadimkom i serverom kako bi se moglo odgovoriti na pitanje o „mojim statistikama“, kao i pseudonimiziranim identifikatorom koji nije ID vašeg računa. Gunner i Commander, kao i model koji Scout koristi po zadanoj postavci, dostupni su samo putem ruta koje ne zadržavaju ni pitanje ni odgovor i ne koriste ih za obuku. Kada taj model nije dostupan, Scout umjesto toga može odgovoriti pomoću drugog besplatnog modela čiji pružalac zadržava zahtjeve: anonimnog modela koji pružalac testira ili modela kompanije NVIDIA, koja ih bilježi radi poboljšanja svojih proizvoda. Asistent to navodi na stranici dok jedan od njih odgovara. Ne pišite ništa lično u asistentu.

Gunner i Commander mogu i **pretraživati internet** kada je za pitanje potrebno više od onoga što stranica sadrži, kao što su bilješke o zakrpama, objave i događaji. Pretragu obavlja kompanija koja stoji iza modela, a ona u svoj pretraživač šalje pojmove za pretragu koje model napiše, ne vaš razgovor, i čita pronađene stranice. Stranice na koje se odgovor oslanja navedene su kao poveznice ispod odgovora.

**Čitamo razgovore.** Svako pitanje i njegov odgovor, zajedno s vašim nadimkom i serverom, modelom, podacima koje je pročitao i cijenom, objavljuju se na privatnom Discord kanalu koji mogu vidjeti samo osobe koje upravljaju stranicom. Tako otkrivamo u čemu asistent griješi i poboljšavamo ga.

Ovo obrađujemo kako bismo vam **pružili uslugu koju ste zatražili** i kako bismo je poboljšali na osnovu našeg **legitimnog interesa** za asistenta koji tačno odgovara.

**Ako želite da vaša pitanja ostanu privatna,** umjesto toga koristite naš [MCP server]({mcp-page}): povežite ga sa svojim AI asistentom, kao što su Claude, ChatGPT ili bilo koji MCP klijent, i on će odgovarati na osnovu istih podataka. Vaši razgovori tada ostaju kod tog asistenta. Nikada ne prolaze kroz našeg asistenta, a mi ih ne pohranjujemo niti čitamo. Vidimo samo zahtjeve za podacima koje on upućuje, kao i kod svakog drugog korištenja našeg javnog API-ja.

## Uplate podržavalaca

Uplatama na [stranici za podršku]({support-page}) u potpunosti upravlja Stripe. Podatke o kartici unosite na Stripeovoj stranici i oni nikada ne dolaze do nas. Pogledajte [Stripeovu politiku privatnosti]({stripe-policy}).

Čuvamo identifikator vašeg Stripe korisnika, iznos, valutu, datum i status svake uplate, kao i informaciju da li je mjesečna podrška aktivna, kako bi vaša oznaka podržavaoca i Discord uloga pratila te podatke. Računovodstvena evidencija čuva se tokom perioda koji zahtijeva francuski zakon.

Podržavaoci se na javnoj listi podržavalaca prikazuju s nadimkom i ukupnim iznosom. U svojim postavkama možete odabrati da budete skriveni s te liste.

## Kolačići i lokalna pohrana

{name} u vašem pregledniku pohranjuje nekoliko stvari:

- **Neophodno:** kolačić sesije i kratkotrajne kolačiće koji štite prijavu i veze s računom, bez kojih te funkcije ne mogu raditi.
- **Postavke:** vašu regiju, jezik, metriku ocjenjivanja, postavke prikaza i nedavne pretrage, kako bi se stranica otvorila onako kako ste je ostavili.
- **Mjerenje posjećenosti:** Umami, koji broji posjete bez kolačića i bez vaše identifikacije.
- **Analitika:** Google Analytics 4, koji postavlja kolačiće i **učitava se samo ako ga prihvatite** u obavijesti o kolačićima.

Svoj izbor možete promijeniti u bilo kojem trenutku putem opcije „Upravljanje kolačićima“ na dnu svake stranice.

## Ko još obrađuje podatke

Ne prodajemo vaše podatke i nema oglasa. Ovi pružaoci za nas obrađuju dio podataka, svaki prema vlastitoj politici:

- **netcup** (Njemačka): hosting stranice, baze podataka i API-ja.
- **Cloudflare**: isporuka i zaštita stranice, pri čemu vidi svaki zahtjev. [Politika]({cloudflare-policy})
- **Wargaming**: prijava i podaci o igri. [Politika]({wargaming-policy})
- **Stripe**: uplate. [Politika]({stripe-policy})
- **CheaperInference**: odgovori AI asistenta, proslijeđeni kompaniji koja pokreće odabrani model. [Politika]({cheaperinference-policy})
- **Discord**: moderiranje recenzija i videozapisa, povratne informacije, uloga podržavaoca i privatna evidencija razgovora s asistentom. [Politika]({discord-policy})
- **Twitch**: status uživo povezanih kanala. [Politika]({twitch-policy})
- **Umami** (hosting u EU): mjerenje posjećenosti. [Politika]({umami-policy})
- **Google**: Google Analytics 4, samo uz vašu saglasnost. [Politika]({google-policy})

Neki od ovih pružalaca imaju sjedište u Sjedinjenim Američkim Državama. Prenosi se oslanjaju na zaštitne mjere predviđene GDPR-om, kao što su Okvir za zaštitu podataka između EU-a i SAD-a ili standardne ugovorne klauzule Evropske komisije.

## Koliko dugo ih čuvamo

- **Podaci za World of Tanks:** kao dio istorije statistika, sve dok ih stranica objavljuje i dok se račun ne izbriše kod Wargaminga.
- **Račun i veze:** dok ne zatražite brisanje svog računa.
- **Sesije:** dok se ne odjavite ili dok sesija ne istekne.
- **Evidencija uplata:** tokom perioda koji zahtijeva francuski računovodstveni zakon.
- **Ocjene, recenzije i videozapisi:** sve dok su objavljeni ili dok ih ne povučete.
- **Razgovori s asistentom:** dok ih ne izbrišete ili dok ne izbrišete svoj račun. Njihove kopije na našem privatnom Discord kanalu brišu se na zahtjev. **Evidencija korištenja i kredit:** dok vaš račun postoji.
- **Dnevnici servera:** najviše nekoliko dana.

## Vaša prava

Prema GDPR-u možete zatražiti pristup podacima koje imamo o vama, njihov ispravak ili brisanje, ograničenje ili prigovor na njihovu obradu, kao i da ih primite u prenosivom formatu. Ako se obrada zasniva na vašoj saglasnosti, možete je povući u bilo kojem trenutku.

Da biste uklonili svoj profil sa stranice {name}, ne morate nam pisati: nakon prijave otvorite Settings, zatim Privacy i sami ga uklonite. Briše se odmah, vaš World of Tanks račun time nije pogođen, a profil možete ponovo prikazati u bilo kojem trenutku, pri čemu njegova istorija počinje iznova.

Pišite na [{email}](mailto:{email}) s adrese na koju vam možemo odgovoriti i navedite na koji se račun zahtjev odnosi. Odgovaramo u roku od mjesec dana.

Drago nam je da svako pitanje o vašim podacima riješimo neposredno. Imate i pravo obratiti se francuskom tijelu za zaštitu podataka, [CNIL-u]({cnil}).

## Izmjene

Ova politika se mijenja kada se mijenja stranica. Datum na vrhu stranice navodi kada je posljednji put izmijenjena.
