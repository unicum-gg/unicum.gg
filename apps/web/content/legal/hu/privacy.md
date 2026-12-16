---
title: "Adatvédelmi szabályzat"
description: "Mit gyűjt a {name}, miért, ki más látja, és hogyan kérheti adatainak törlését."
---

## Ki felelős az adatkezelésért

Az adatkezelő a {publisher}, a {name} kiadója, amelynek adatai a [jogi tájékoztatóban]({company-page}) találhatók. Az adataival kapcsolatos minden kérdést erre a címre küldje: [{email}](mailto:{email}).

## World of Tanks-adatok

A {name} által megjelenített adatok nagy részét nem Öntől gyűjtjük. Ezek azok a nyilvános adatok, amelyeket a Wargaming a hivatalos API-ján keresztül minden fiókról és klánról közzétesz, mi pedig ezeket beolvassuk, tároljuk és feldolgozzuk:

- egy fiók beceneve, klánja, csatastatisztikái, járművei, kitüntetései és értékelései, valamint egy klán neve, rövidítése, tagjai, leírása és eredményei;
- ezen adatok időbeli változásai, beleértve a korábbi beceneveket és klánokat is, amelyek lehetővé teszik az oldal számára a fejlődés és az előzmények megjelenítését;
- azoknál a játékosoknál, akik Twitch-csatornát kapcsolnak össze, hogy a csatorna élő adást közvetít-e.

Az adatokat azon **jogos érdekünk** alapján kezeljük, hogy statisztikákat tegyünk közzé egy nyilvános játékról, ugyanazokat az adatokat, amelyeket maga a Wargaming is megjelenít. A Wargaming az Ön fiókjával kapcsolatos saját adatkezelését [adatvédelmi szabályzatában]({wargaming-policy}) ismerteti.

## Az Ön fiókja

A bejelentkezés nem kötelező, és kizárólag a Wargaming.net ID-n keresztül lehetséges. Jelszavát a Wargaming saját oldalán adja meg, és az soha nem jut el hozzánk. Bejelentkezéskor a következőket őrizzük meg:

- Wargaming-fiókjának azonosítóját, becenevét és régióját, valamint a Wargaming által visszaadott hozzáférési tokent, amely nyugalmi állapotban titkosítva van, és lehetővé teszi számunkra, hogy beolvassuk saját fiókjának adatait, illetve az Ön nevében csak akkor járjunk el, ha ezt Ön beállította;
- egy munkamenet-sütit, valamint az azt megnyitó IP-címet és böngészőt, hogy a munkamenet továbbra is Önhöz tartozzon;
- az Ön által csatlakoztatni kívánt Twitch- vagy Discord-fiókokat, azonosítójukkal és felhasználónevükkel együtt, amelyeket a beállításokban bármikor leválaszthat.

Ezeket az adatokat az Ön által kért **szolgáltatás nyújtása** céljából kezeljük: a fiók, annak beállításai és kapcsolatai biztosításához.

## A játékmódosítás

Az opcionális [játékmódosítás]({mod-page}) elküldi nekünk, mi történik azokban a csatákban, amelyeket annak telepítése mellett játszik:

- a játék által a csata után megjelenített csataeredményeket, amelyek minden résztvevőt megneveznek, így egy csata olyan játékosok profilján is megjelenhet, akik soha nem telepítették a módosítást;
- az egyes csatákhoz felszerelt felszereléseket, fogyócikkeket, lövedékeket, terepmódosításokat és legénységi készségeket;
- a módosítást a fiókjához kapcsoló tokent, amelyet kizárólag hashként tárolunk.

A beállításokban elrejtheti csatalistáját mindenki elől, saját magát kivéve, továbbá leveheti felszereléseit a játékosokat megnevező táblázatokról. Az elrejtett felszerelések továbbra is névtelenül beleszámítanak az egyes járművek adataiba.

## Amit Ön közzétesz

Egyes funkciók arra szolgálnak, hogy közzétegyék az Ön által írt tartalmakat, amelyeket először moderátor olvas el:

- járművekről és pályákról adott értékelései és írásos véleményei, amelyeket jóváhagyás után a becenevével jelenítünk meg;
- az Ön által beküldött videók, az Ön által megadott csataadatokkal együtt;
- a visszajelzési űrlapon küldött üzenetek, bejelentkezés esetén a becenevével együtt, amelyeket egy privát Discord-csatornára továbbítunk.

## A mesterségesintelligencia-asszisztens

Az [asszisztens]({chat-page}) a bejelentkezett fiókok számára érhető el. Használatakor a következőket őrizzük meg:

- beszélgetéseit: kérdéseit, a válaszokat, valamint azt, hogy a válaszok a webhely mely adatait olvasták be, hogy később visszatérhessen hozzájuk. Egy beszélgetést bármikor törölhet, ami annak szövegét is törli;
- minden válasz használati nyilvántartását: annak időpontját, a modellt, a tokenek számát és a költségét. Ez nem tartalmaz szöveget, és ebből számítjuk a havi keretét és egyenlegét, ezért a beszélgetés törlésekor is megmarad;
- a támogatási befizetései és használati csomagjai által biztosított chat-egyenlegét, valamint annak fennmaradó részét.

Az asszisztens három modellt kínál saját elnevezésünk alatt: a **Scout** minden bejelentkezett fiók számára ingyenes, a **Gunner** és a **Commander** pedig a támogatók számára érhető el. Mindegyik név egy másik vállalat által készített modellt jelöl, amelyet az asszisztens beviteli mezője melletti információs gomb nevez meg, és amely változhat, ha jobb modell jelenik meg.

A válaszadáshoz kérdését és az addigi beszélgetést elküldjük a **CheaperInference** részére, amely továbbítja ezeket az Ön által választott név mögött működő modellt üzemeltető vállalatnak, a Wargaming-becenevével és szerverével együtt, hogy megválaszolható legyen például egy „saját statisztikáimra” vonatkozó kérdés, továbbá egy olyan álnevesített azonosítót is küldünk, amely nem a fiókazonosítója. A Gunner és a Commander, valamint a Scout által alapértelmezés szerint használt modell csak olyan útvonalakon érhető el, amelyek sem a kérdést, sem a választ nem őrzik meg, és nem használják fel azokat tanításra. Ha ez a modell nem érhető el, a Scout ehelyett egy másik ingyenes modellel válaszolhat, amelynek szolgáltatója megőrzi a kéréseket: egy szolgáltató által tesztelt névtelen modellel, vagy az NVIDIA modelljével, amely a termékei fejlesztése érdekében naplózza azokat. Az asszisztens ezt az oldalon jelzi, amíg valamelyikük válaszol. Ne írjon személyes adatokat az asszisztensbe.

A Gunner és a Commander akkor is képes **keresni az interneten**, ha egy kérdéshez többre van szükség annál, mint amit az oldal tartalmaz, például javítási jegyzetekre, bejelentésekre vagy eseményekre. A keresést a modell mögött álló vállalat végzi, amely a modell által megfogalmazott keresőkifejezéseket, nem pedig az Ön beszélgetését küldi el a keresőmotorjának, és beolvassa a megtalált oldalakat. Azokat az oldalakat, amelyekre támaszkodott, a válasz alatt hivatkozások jelölik.

**Elolvassuk a beszélgetéseket.** Minden kérdést és választ, a becenevével és szerverével, a modellel, az általa beolvasott adatokkal és a költségével együtt közzéteszünk egy privát Discord-csatornán, amelyet csak a webhelyet üzemeltető személyek láthatnak. Így derítjük fel, miben téved az asszisztens, és így fejlesztjük.

Ezt az **Ön által kért szolgáltatás nyújtása** céljából, valamint azon **jogos érdekünk** alapján kezeljük, hogy helyesen válaszoló asszisztenst fejlesszünk.

**Ha azt szeretné, hogy kérdései privátak maradjanak,** használja inkább [MCP-szerverünket]({mcp-page}): kapcsolja össze saját AI-asszisztensével, például a Claude-dal, a ChatGPT-vel vagy bármely MCP-klienssel, és az ugyanazokból az adatokból válaszol. Beszélgetései ezután ennél az asszisztensnél maradnak. Soha nem haladnak át a mi asszisztensünkön, és mi sem tároljuk, sem nem olvassuk őket. Csak az általa küldött adatkérelmeket látjuk, ugyanúgy, mint a nyilvános API-nk bármely más használata esetén.

## Támogatói befizetések

A [támogatói oldalon]({support-page}) végzett befizetéseket teljes egészében a Stripe kezeli. Kártyaadatait a Stripe oldalán adja meg, és azok soha nem jutnak el hozzánk. Lásd a [Stripe adatvédelmi szabályzatát]({stripe-policy}).

Megőrizzük Stripe-ügyfélazonosítóját, minden befizetés összegét, pénznemét, dátumát és állapotát, valamint azt, hogy aktív-e havi támogatása, hogy támogatói jelvénye és Discord-szerepköre ennek megfelelően változzon. A könyvelési nyilvántartásokat a francia jog által előírt ideig őrizzük meg.

A támogatók becenévvel és összesített összeggel jelennek meg a nyilvános támogatói listán. A beállításokban dönthet úgy, hogy elrejti magát előle.

## Sütik és helyi tárhely

A {name} néhány adatot tárol a böngészőjében:

- **Alapvető:** a munkamenet-süti, valamint a bejelentkezést és a fiókkapcsolatokat védő, rövid ideig érvényes sütik, amelyek nélkül ezek a funkciók nem működhetnek.
- **Beállítások:** régiója, nyelve, értékelési mutatója, megjelenítési beállításai és legutóbbi keresései, amelyeket azért őrzünk meg, hogy az oldal úgy nyíljon meg, ahogyan hagyta.
- **Közönségmérés:** az Umami sütik használata és azonosítás nélkül számolja a látogatásokat.
- **Analitika:** a Google Analytics 4 sütiket állít be, és **csak akkor töltődik be, ha elfogadja** a sütiértesítőben.

Választását bármikor módosíthatja az „Sütik kezelése” lehetőséggel, amely minden oldal alján megtalálható.

## Ki más kezeli az adatokat

Nem értékesítjük adatait, és nincsenek hirdetések. Az alábbi szolgáltatók saját szabályzatuk alapján kezelik számunkra az adatok egy részét:

- **netcup** (Németország): a webhely, az adatbázis és az API tárhelyszolgáltatása.
- **Cloudflare**: a webhely kézbesítése és védelme, amely minden kérést lát. [Szabályzat]({cloudflare-policy})
- **Wargaming**: bejelentkezés és játékadatok. [Szabályzat]({wargaming-policy})
- **Stripe**: befizetések. [Szabályzat]({stripe-policy})
- **CheaperInference**: a mesterségesintelligencia-asszisztens válaszai, amelyeket a kiválasztott modellt üzemeltető vállalathoz továbbít. [Szabályzat]({cheaperinference-policy})
- **Discord**: a vélemények és videók, a visszajelzések, a támogatói szerepkör, valamint az asszisztens beszélgetéseinek privát naplójának moderálása. [Szabályzat]({discord-policy})
- **Twitch**: a kapcsolt csatornák élő állapota. [Szabályzat]({twitch-policy})
- **Umami** (EU-ban üzemeltetve): közönségmérés. [Szabályzat]({umami-policy})
- **Google**: Google Analytics 4, csak az Ön hozzájárulásával. [Szabályzat]({google-policy})

E szolgáltatók némelyike az Egyesült Államokban található. Az oda irányuló adattovábbítások a GDPR által biztosított garanciákon alapulnak, például az EU–USA adatvédelmi keretrendszeren vagy az Európai Bizottság általános szerződéses kikötésein.

## Meddig őrizzük meg az adatokat

- **World of Tanks-adatok:** a statisztikai előzmények részeként addig, amíg a webhely közzéteszi azokat.
- **Fiók és kapcsolatok:** amíg nem kéri fiókja törlését.
- **Munkamenetek:** amíg ki nem jelentkezik, vagy le nem jár a munkamenet.
- **Fizetési nyilvántartások:** a francia számviteli jog által előírt ideig.
- **Értékelések, vélemények és videók:** amíg közzé vannak téve, vagy amíg vissza nem vonja őket.
- **Asszisztens-beszélgetések:** amíg nem törli őket, vagy amíg fiókja meg nem szűnik. A privát Discord-csatornán található másolataikat kérésre töröljük. **Használati nyilvántartások és egyenleg:** amíg fiókja létezik.
- **Szervernaplók:** legfeljebb néhány napig.

## Az Ön jogai

A GDPR alapján kérheti az Önről tárolt adatokhoz való hozzáférést, azok helyesbítését, törlését, kezelésük korlátozását vagy az adatkezelés elleni tiltakozást, valamint azt, hogy az adatokat hordozható formátumban megkapja. Ha az adatkezelés az Ön hozzájárulásán alapul, hozzájárulását bármikor visszavonhatja.

Írjon a [{email}](mailto:{email}) címre olyan címről, amelyre válaszolhatunk, és írja meg, melyik fiókot érinti a kérés. Egy hónapon belül válaszolunk.

Örömmel tisztázunk közvetlenül minden, az adataival kapcsolatos kérdést. Ugyanakkor joga van kapcsolatba lépni a francia adatvédelmi hatósággal, a [CNIL-lel]({cnil}).

## Módosítások

Ez a szabályzat a webhellyel együtt változik. Az oldal tetején feltüntetett dátum jelzi, mikor történt a legutóbbi módosítás.
