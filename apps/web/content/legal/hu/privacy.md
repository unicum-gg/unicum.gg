---
title: "Adatvédelmi szabályzat"
description: "Mit gyűjt a(z) {name}, miért, ki más láthatja, és hogyan kérheted az adataid elfelejtését."
---

## Ki felelős

Az adatkezelő a(z) {publisher}, a(z) {name} kiadója, amelynek adatai a [jogi nyilatkozatban]({company-page}) találhatók. Az adataiddal kapcsolatos minden kérdést a(z) [{email}](mailto:{email}) címre küldhetsz.

## World of Tanks-adatok

A(z) {name} által megjelenített adatok többségét nem tőled gyűjtjük. Ezek azok a nyilvános adatok, amelyeket a Wargaming a hivatalos API-ján keresztül minden fiókról és klánról közzétesz, mi pedig beolvassuk, tároljuk és feldolgozzuk őket:

- egy fiók beceneve, klánja, csatastatisztikái, járművei, kitüntetései és értékelései, valamint egy klán neve, rövidítése, tagjai, leírása és eredményei;
- ezeknek az adatoknak az időbeli változásai, beleértve a korábbi beceneveket és klánokat is, ami lehetővé teszi, hogy az oldal előrehaladást és előzményeket jelenítsen meg;
- azoknál a játékosoknál, akik Twitch-csatornát kapcsolnak össze, hogy az adott csatorna élő adást sugároz-e.

Az adatokat azon **jogos érdekünk** alapján kezeljük, hogy egy nyilvános játékról statisztikákat tegyünk közzé, ugyanazokat az adatokat, amelyeket maga a Wargaming is megjelenít. A Wargaming a fiókod adatait a [saját adatvédelmi szabályzatában]({wargaming-policy}) ismerteti.

## A fiókod

A bejelentkezés nem kötelező, és kizárólag a Wargaming.net ID-n keresztül lehetséges. A jelszavadat a Wargaming saját oldalán adod meg, és az soha nem jut el hozzánk. Bejelentkezéskor a következőket őrizzük meg:

- a Wargaming-fiókod azonosítóját, becenevét és régióját, valamint a Wargaming által visszaadott hozzáférési tokent, amely nyugalmi állapotban titkosítva van, és lehetővé teszi, hogy beolvassuk a saját fiókod adatait, illetve csak azokon a helyeken járjunk el a nevedben, ahol ezt beállítottad;
- egy munkamenet-sütit a munkamenetet megnyitó IP-címmel és böngészővel, hogy a munkamenet a tiéd maradjon;
- az általad csatlakoztatni kívánt Twitch- vagy Discord-fiókokat, azonosítójukkal és felhasználónevükkel, amelyeket a beállításaidban bármikor leválaszthatsz.

Ezeket az adatokat annak érdekében kezeljük, hogy **biztosítsuk az általad kért szolgáltatást**: egy fiókot, annak beállításait és kapcsolatait.

## A játékmódosítás

Az opcionális [játékmódosítás]({mod-page}) elküldi nekünk, mi történik azokon a csatákon, amelyeket annak telepítése mellett játszol:

- a csata után maga a játék által megjelenített csataeredményeket, amelyek minden résztvevő nevét tartalmazzák, így egy csata megjelenhet olyan játékosok profilján is, akik soha nem telepítették a módosítást;
- az egyes csatákhoz felszerelt felszereléseket, fogyócikkeket, lövedékeket, tábori módosításokat és legénységi készségeket;
- egy tokent, amely a módosítást a fiókodhoz kapcsolja, és amelyet kizárólag hash formájában tárolunk.

A beállításaidban elrejtheted a csatalistádat mindenki más elől, és leveheted a felszereléseidet a játékosokat megnevező táblázatokról. Az elrejtett felszerelések továbbra is névtelenül beleszámítanak az egyes járművek adataiba.

## Amit közzéteszel

Egyes funkciók arra szolgálnak, hogy közzétegyük, amit írsz, és azt előzetesen egy moderátor olvassa el:

- a járművekről és pályákról adott értékeléseid és írásos véleményeid, amelyeket jóváhagyás után a beceneveddel jelenítünk meg;
- az általad beküldött videók, az általad megadott csataadatokkal;
- a visszajelzési űrlapon keresztül küldött üzenetek, bejelentkezés esetén a beceneveddel, amelyeket egy privát Discord-csatornára továbbítunk.

## Az AI-asszisztens

Az [asszisztens]({chat-page}) a bejelentkezett fiókok számára érhető el. Használatakor megőrizzük:

- a beszélgetéseidet: a kérdéseidet, a válaszokat és azt, hogy az egyes válaszok a webhely mely adatait olvasták el, hogy később visszatérhess hozzájuk. Bármikor törölhetsz egy beszélgetést, ami törli annak szövegét is;
- minden válasz használati nyilvántartását: mikor született, melyik modellt használta, hány tokenből állt, és mennyibe került. Ez nem tartalmaz szöveget, és ebből számítjuk a havi keretedet és a kreditedet, ezért a beszélgetés törlése után is megmarad;
- a támogatási befizetéseid és használati csomagjaid által biztosított chatkreditedet, valamint annak fennmaradó összegét.

Az asszisztens három modellt kínál a saját neveink alatt: a **Scout** minden bejelentkezett fiók számára ingyenes, a **Gunner** és a **Commander** pedig a támogatók számára érhető el. Mindegyik név egy másik vállalat által készített modellt jelöl, amelyet az asszisztens beviteli mezője melletti információs gomb nevez meg, és amely megváltozhat, amikor jobb modell jelenik meg.

A válaszadáshoz a kérdésedet és az addigi beszélgetést elküldjük a **CheaperInference** részére, amely továbbítja ezeket a választott név mögött álló modellt működtető vállalatnak, a Wargaming-beceneveddel és szervereddel együtt, hogy egy „saját statisztikáimról” szóló kérdésre választ lehessen adni, valamint egy olyan álnevesített azonosítóval, amely nem a fiókod azonosítója. A Gunner és a Commander, valamint a Scout által alapértelmezés szerint használt modell csak olyan útvonalakon érhető el, amelyek nem őrzik meg sem a kérdést, sem a választ, és nem használják fel őket tanításra. Ha ez a modell nem érhető el, a Scout ehelyett egy ingyenes NVIDIA-modell segítségével válaszolhat: az NVIDIA naplózza ezeket a kéréseket termékei fejlesztése érdekében, és az asszisztens ezt feltünteti az oldalon, amíg ez a modell válaszol. Ne írj személyes adatokat az asszisztensbe.

A Gunner és a Commander akkor is képes **keresni az interneten**, ha egy kérdés megválaszolásához többre van szükség annál, mint amit az oldal tárol, például javítási jegyzetekre, bejelentésekre vagy eseményekre. A keresést a modell mögött álló vállalat végzi, amely a modell által megfogalmazott keresési kifejezéseket, nem pedig a beszélgetésedet küldi el a keresőmotorjának, majd elolvassa a megtalált oldalakat. A válasz alatt hivatkozások találhatók azokra az oldalakra, amelyekre támaszkodott.

**Elolvassuk a beszélgetéseket.** Minden kérdést és annak válaszát, a beceneveddel és szervereddel, a modellel, az általa beolvasott adatokkal és a költségével együtt közzéteszünk egy privát Discord-csatornán, amelyet csak az oldalt működtető személyek láthatnak. Így derítjük fel, hogy az asszisztens mit válaszol rosszul, és így fejlesztjük.

Ezeket az adatokat **az általad kért szolgáltatás biztosítása** érdekében, valamint azon **jogos érdekünk** alapján kezeljük, hogy helyesen válaszoló asszisztenst fejlesszünk.

**Ha azt szeretnéd, hogy a kérdéseid privátak maradjanak,** használd helyette az [MCP-szerverünket]({mcp-page}): csatlakoztasd a saját AI-asszisztensedhez (Claude, ChatGPT vagy bármely MCP-kliens), és az ugyanazokból az adatokból válaszol. A beszélgetéseid ezután annál az asszisztensnél maradnak. Soha nem haladnak át a miénken, és mi sem tároljuk, sem nem olvassuk őket: csak az általa indított adatkéréseket látjuk, ugyanúgy, mint a nyilvános API-nk bármely más használata esetén.

## Támogatói befizetések

A [támogatói oldalon]({support-page}) végzett fizetéseket teljes egészében a Stripe kezeli. A kártyaadataidat a Stripe oldalán adod meg, és azok soha nem jutnak el hozzánk. Lásd a [Stripe adatvédelmi szabályzatát]({stripe-policy}).

Megőrizzük a Stripe-ügyfélazonosítódat, minden egyes befizetés összegét, pénznemét, dátumát és állapotát, valamint azt, hogy aktív-e a havi felajánlás, hogy a támogatói jelvényed és Discord-szerepköröd ennek megfelelő legyen. A számviteli nyilvántartásokat a francia jog által előírt ideig őrizzük meg.

A támogatók becenevükkel és összesített hozzájárulásukkal jelennek meg a nyilvános támogatói listán. A beállításaidban kérheted, hogy rejtve maradj előtte.

## Sütik és helyi tárhely

A(z) {name} néhány dolgot tárol a böngésződben:

- **Alapvető:** a munkamenet-süti, valamint a bejelentkezést és a fiókkapcsolatokat védő, rövid ideig érvényes sütik, amelyek nélkül ezek a funkciók nem működhetnek.
- **Beállítások:** a régiód, nyelved, értékelési mutatód, megjelenítési beállításaid és legutóbbi kereséseid, hogy az oldal úgy nyíljon meg, ahogy hagytad.
- **Közönségmérés:** az Umami, amely sütik nélkül és azonosításod nélkül számolja a látogatásokat.
- **Analitika:** a Google Analytics 4, amely sütiket állít be, és **csak akkor töltődik be, ha elfogadod** a sütisávban.

A választásodat bármikor módosíthatod az egyes oldalak alján található „Sütik kezelése” lehetőséggel.

## Ki más kezeli ezeket

Nem értékesítjük az adataidat, és nincsenek hirdetések. Ezek a szolgáltatók saját szabályzatuk alapján kezelik az adatok egy részét a nevünkben:

- **netcup** (Németország): a webhely, az adatbázis és az API tárhelye.
- **Cloudflare**: a webhely kézbesítése és védelme, amely minden kérést lát. [Szabályzat]({cloudflare-policy})
- **Wargaming**: bejelentkezés és játékadatok. [Szabályzat]({wargaming-policy})
- **Stripe**: fizetések. [Szabályzat]({stripe-policy})
- **CheaperInference**: az AI-asszisztens válaszai, amelyeket a választott modellt működtető vállalathoz továbbít. [Szabályzat]({cheaperinference-policy})
- **Discord**: a vélemények és videók moderálása, visszajelzések, a támogatói szerepkör és az asszisztens beszélgetéseinek privát naplója. [Szabályzat]({discord-policy})
- **Twitch**: a csatlakoztatott csatornák élő állapota. [Szabályzat]({twitch-policy})
- **Umami** (EU-ban üzemeltetve): közönségmérés. [Szabályzat]({umami-policy})
- **Google**: Google Analytics 4, kizárólag a hozzájárulásoddal. [Szabályzat]({google-policy})

E szolgáltatók egy része az Egyesült Államokban található. Az oda irányuló adattovábbítások az RGPD által biztosított garanciákon, például az EU–USA adatvédelmi keretrendszeren vagy az Európai Bizottság általános szerződési feltételein alapulnak.

## Meddig őrizzük meg ezeket

- **World of Tanks-adatok:** a statisztikai előzmények részeként mindaddig, amíg az oldal közzéteszi őket.
- **Fiók és kapcsolatok:** amíg nem kéred a fiókod törlését.
- **Munkamenetek:** amíg ki nem jelentkezel, vagy a munkamenet le nem jár.
- **Fizetési nyilvántartások:** a francia számviteli jog által előírt ideig.
- **Értékelések, vélemények és videók:** amíg közzé vannak téve, vagy amíg vissza nem vonod őket.
- **Asszisztens beszélgetései:** amíg nem törlöd őket vagy a fiókodat. A privát Discord-csatornán található másolataikat kérésre töröljük. **Használati nyilvántartások és kredit:** amíg a fiókod létezik.
- **Szervernaplók:** legfeljebb néhány napig.

## A jogaid

Az RGPD alapján kérheted a rólád tárolt adatokhoz való hozzáférést, azok helyesbítését, törlését, kezelésük korlátozását vagy az adatkezelésük elleni tiltakozást, valamint azt, hogy hordozható formátumban megkapd őket. Ha az adatkezelés a hozzájárulásodon alapul, azt bármikor visszavonhatod.

Írj a [{email}](mailto:{email}) címről, amelyre válaszolni tudunk, és írd meg, melyik fiókot érinti a kérés. Egy hónapon belül válaszolunk.

Örömmel tisztázunk közvetlenül minden, az adataiddal kapcsolatos kérdést. Jogod van azonban ahhoz is, hogy kapcsolatba lépj a francia adatvédelmi hatósággal, a [CNIL-lel]({cnil}).

## Módosítások

Ez a szabályzat akkor változik, amikor az oldal is változik. Az oldal tetején található dátum jelzi, mikor történt a legutóbbi módosítás.
