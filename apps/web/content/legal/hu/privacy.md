---
title: "Adatvédelmi szabályzat"
description: "Mit gyűjt a(z) {name}, miért, ki más láthatja, és hogyan kérheti, hogy elfelejtsük."
---

## Ki felelős

Az adatkezelő a(z) {publisher}, a(z) {name} kiadója, amelynek adatai a [jogi közleményben]({company-page}) találhatók. Az adataival kapcsolatos minden kérdést a(z) [{email}](mailto:{email}) címre küldjön.

## World of Tanks-adatok

A(z) {name} által megjelenített adatok nagy részét nem Öntől gyűjtjük. Ezek a Wargaming által a hivatalos API-n keresztül minden fiókról és klánról közzétett nyilvános adatok, amelyeket beolvasunk, tárolunk és feldolgozunk:

- egy fiók beceneve, klánja, csatastatisztikái, járművei, kitüntetései és értékelései, valamint egy klán neve, rövidítése, tagjai, leírása és eredményei;
- az adatok időbeli változása, beleértve a korábbi beceneveket és klánokat is, ami lehetővé teszi, hogy az oldal fejlődést és előzményeket jelenítsen meg;
- azoknál a játékosoknál, akik Twitch-csatornát kapcsolnak össze, hogy az adott csatorna élőben közvetít-e.

Az adatokat azon **jogos érdekünk** alapján kezeljük, hogy egy nyilvános játékról statisztikákat tegyünk közzé, ugyanazokat az adatokat, amelyeket maga a Wargaming is megjelenít. A Wargaming a fiókját érintő saját adatkezelését [adatvédelmi szabályzata]({wargaming-policy}) ismerteti.

Amikor egy Wargaming-fiókot törölnek, itt is töröljük. Folyamatosan ellenőrzünk minden nálunk tárolt fiókot a Wargaming API-ján keresztül, és végrehajtjuk azokat a törlési kérelmeket, amelyeket a Wargaming továbbít az API fejlesztőinek. Egy fiók törlése eltávolítja annak statisztikáit, előzményeit, rangsorait és járműveit, valamint leválasztja azt azokról a csatákról, klánokról és versenyekről, amelyekben részt vett, miközben azok eredményei név nélkül megmaradnak. A biztonsági másolatokban található példányok a másolatok rotációja során tűnnek el.

## Az Ön fiókja

A bejelentkezés nem kötelező, és csak a Wargaming.net ID-n keresztül lehetséges. A jelszavát a Wargaming saját oldalán adja meg, és az soha nem jut el hozzánk. Bejelentkezéskor a következőket tároljuk:

- Wargaming-fiókjának azonosítóját, becenevét és régióját, valamint a Wargaming által visszaadott hozzáférési tokent, amely nyugalmi állapotban titkosítva van, és lehetővé teszi, hogy beolvassuk a saját fiókjára vonatkozó adatokat, illetve csak ott járjunk el az Ön nevében, ahol ezt Ön beállította;
- egy munkamenet-sütit, az azt megnyitó IP-címmel és böngészővel együtt, hogy a munkamenet az Öné maradjon;
- az Ön által csatlakoztatni kívánt Twitch- vagy Discord-fiókokat, azok azonosítójával és felhasználónevével együtt, amelyeket beállításaiban bármikor leválaszthat.

Ezeket azért kezeljük, hogy **biztosítsuk az Ön által kért szolgáltatást**: a fiókot, annak beállításait és kapcsolatait.

## A játékmódosítás

Az opcionális [játékmódosítás]({mod-page}) elküldi nekünk, mi történik azokban a csatákban, amelyeket annak telepítése mellett játszik:

- a csata után a játék által megjelenített csataeredményeket, amelyek minden résztvevőt név szerint feltüntetnek, így a csata olyan játékosok profilján is megjelenhet, akik soha nem telepítették a módosítást;
- az egyes csatákhoz felszerelt eszközöket, fogyócikkeket, lövedékeket, tábori módosításokat és legénységi készségeket;
- egy, a módosítást a fiókjához kapcsoló tokent, amelyet csak hash formájában tárolunk.

A beállításaiban mindenki más elől elrejtheti a csatalistáját, és eltávolíthatja felszereléseit a játékosokat név szerint feltüntető táblázatokból. Az elrejtett felszerelések továbbra is anonim módon beleszámítanak az egyes járművek adataiba.

## Amit Ön közzétesz

Egyes funkciók lehetővé teszik az Ön által írt tartalmak közzétételét, amelyeket először moderátor olvas el:

- a járművekre és pályákra adott értékelései és írásos véleményei, amelyeket jóváhagyás után a becenevével jelenítünk meg;
- az Ön által beküldött videók, az Ön által megadott csataadatokkal együtt;
- a visszajelzési űrlapon küldött üzenetek, bejelentkezés esetén a becenevével együtt, amelyeket egy privát Discord-csatornára továbbítunk.

## A mesterségesintelligencia-asszisztens

Az [asszisztens]({chat-page}) a bejelentkezett fiókok számára érhető el. Használatakor a következőket tároljuk:

- beszélgetéseit: kérdéseit, a válaszokat, valamint azt, hogy az egyes válaszok az oldal mely adatait olvasták be, hogy később visszatérhessen hozzájuk. Egy beszélgetést bármikor törölhet, ami annak szövegét is törli;
- minden válasz használati rekordját: mikor adtuk, melyik modellel, hány token felhasználásával és milyen költséggel. Ez nem tartalmaz szöveget, és ebből számítjuk a havi keretét és egyenlegét, ezért a beszélgetés törlése után is megmarad;
- a támogatási befizetéseiből és használati csomagjaiból kapott csejét, valamint annak fennmaradó összegét.

Az asszisztens három modellt kínál saját nevünk alatt: a **Scout** minden bejelentkezett fiók számára ingyenes, a **Gunner** és a **Commander** pedig a támogatók számára érhető el. Mindegyik név egy másik vállalat által készített modellt jelöl, amelyet az asszisztens beviteli mezője melletti információs gomb nevez meg, és amely változhat, amikor egy jobb modell jelenik meg.

A válaszadáshoz kérdését és az addigi beszélgetést elküldjük a **CheaperInference** részére, amely továbbítja ezeket a kiválasztott név mögött álló modellt működtető vállalatnak, a Wargaming-becenevével és szerverével együtt, hogy a „saját statisztikáimra” vonatkozó kérdés megválaszolható legyen, továbbá egy álnevesített azonosítóval, amely nem a fiókazonosítója. A Gunner és a Commander, valamint az a modell, amelyet a Scout alapértelmezés szerint használ, csak olyan útvonalakon keresztül érhető el, amelyek nem őrzik meg sem a kérdést, sem a választ, és nem használják azokat tanításra. Ha ez a modell nem érhető el, a Scout egy másik ingyenes modellel is válaszolhat, amelynek szolgáltatója megőrzi a kéréseket: ez lehet egy szolgáltató által tesztelt anonim modell, vagy az NVIDIA modellje, amely naplózza a kéréseket termékei fejlesztése érdekében. Az asszisztens mindaddig jelzi ezt az oldalon, amíg valamelyik ilyen modell válaszol. Ne írjon személyes adatot az asszisztensbe.

A Gunner és a Commander **a weben is kereshet**, amikor egy kérdéshez többre van szükség annál, mint amit az oldal tartalmaz (javítási jegyzetek, bejelentések, események). A keresést a modell mögött álló vállalat végzi: a modell által megfogalmazott keresőkifejezéseket, nem pedig a beszélgetését, elküldi a keresőmotorjának, majd beolvassa a megtalált oldalakat; az általa felhasznált oldalakra a válasz alatt hivatkozunk.

**Elolvassuk a beszélgetéseket.** Minden kérdést és választ, a becenevével és szerverével, a modellel, a beolvasott adatokkal és a költségével együtt egy privát Discord-csatornára teszünk közzé, amelyet csak az oldalt működtető személyek láthatnak. Így derítjük ki, miben téved az asszisztens, és így fejlesztjük.

Ezt azért kezeljük, hogy **biztosítsuk az Ön által kért szolgáltatást**, és hogy **jogos érdekünk** alapján fejlesszük azt, hogy helyesen válaszoló asszisztens álljon rendelkezésre.

**Ha azt szeretné, hogy kérdései privátak maradjanak,** használja inkább [MCP-szerverünket]({mcp-page}): csatlakoztassa saját MI-asszisztenséhez (Claude, ChatGPT vagy bármely MCP-kliens), amely ugyanazokból az adatokból válaszol. Beszélgetései ekkor annál az asszisztensnél maradnak. Soha nem haladnak át a mi asszisztensünkön, és mi sem tároljuk, sem olvassuk őket: csak az általa küldött adatkéréseket látjuk, ugyanúgy, mint nyilvános API-nk bármely más használatakor.

## Támogatói befizetések

A [támogatói oldalon]({support-page}) végzett fizetéseket teljes egészében a Stripe kezeli. Kártyaadatait a Stripe oldalán adja meg, és azok soha nem jutnak el hozzánk. Lásd a [Stripe adatvédelmi szabályzatát]({stripe-policy}).

Megőrizzük Stripe-ügyfélazonosítóját, minden egyes befizetés összegét, pénznemét, dátumát és állapotát, valamint azt, hogy aktív-e a havi támogatási felajánlás, hogy támogatói jelvénye és Discord-szerepköre ennek megfelelően változzon. A számviteli nyilvántartásokat a francia jog által előírt ideig őrizzük meg.

A támogatók becenevükkel és összesített támogatásukkal megjelennek a nyilvános támogatói listán. Beállításaiban kérheti, hogy rejtve maradjon előle.

## Sütik és helyi tárhely

A(z) {name} néhány dolgot tárol a böngészőjében:

- **Szükséges:** a munkamenet-süti, valamint a bejelentkezést és a fiókkapcsolatokat védő, rövid élettartamú sütik, amelyek nélkül ezek a funkciók nem működhetnek.
- **Beállítások:** régiója, nyelve, értékelési mutatója, megjelenítési beállításai és legutóbbi keresései, hogy az oldal úgy nyíljon meg, ahogy legutóbb hagyta.
- **Látogatottság mérése:** Umami, amely sütik nélkül és az Ön azonosítása nélkül számolja a látogatásokat.
- **Elemzés:** Google Analytics 4, amely sütiket állít be, és **csak akkor töltődik be, ha Ön elfogadja** a sütiértesítőben.

Választását bármikor módosíthatja az egyes oldalak alján található „Sütik kezelése” lehetőséggel.

## Ki más kezeli ezeket

Nem értékesítjük adatait, és nincsenek hirdetések. Ezek a szolgáltatók saját szabályzatuk alapján kezelik az adatok egy részét a nevünkben:

- **netcup** (Németország): az oldal, az adatbázis és az API tárhelyszolgáltatása.
- **Cloudflare**: az oldal kiszolgálása és védelme, amely minden kérést lát. [Szabályzat]({cloudflare-policy})
- **Wargaming**: bejelentkezés és játékadatok. [Szabályzat]({wargaming-policy})
- **Stripe**: fizetések. [Szabályzat]({stripe-policy})
- **CheaperInference**: a MI-asszisztens válaszai, amelyeket a kiválasztott modellt működtető vállalathoz továbbít. [Szabályzat]({cheaperinference-policy})
- **Discord**: a vélemények és videók moderálása, visszajelzések, a támogatói szerepkör és az asszisztens beszélgetéseinek privát naplója. [Szabályzat]({discord-policy})
- **Twitch**: a kapcsolt csatornák élő állapota. [Szabályzat]({twitch-policy})
- **Umami** (EU-ban üzemeltetve): látogatottság mérése. [Szabályzat]({umami-policy})
- **Google**: Google Analytics 4, csak az Ön hozzájárulásával. [Szabályzat]({google-policy})

E szolgáltatók egy része az Egyesült Államokban található. Az oda irányuló adattovábbítások a GDPR által biztosított garanciákon alapulnak, például az EU–USA adatvédelmi keretrendszeren vagy az Európai Bizottság általános szerződési feltételein.

## Meddig őrizzük meg az adatokat

- **World of Tanks-adatok:** a statisztikai előzmények részeként addig, amíg az oldal közzéteszi őket, illetve amíg a fiókot nem törlik a Wargamingnél.
- **Fiók és kapcsolatok:** amíg nem kéri fiókja törlését.
- **Munkamenetek:** amíg ki nem jelentkezik, vagy a munkamenet le nem jár.
- **Fizetési nyilvántartások:** a francia számviteli jogszabályok által előírt ideig.
- **Értékelések, vélemények és videók:** amíg közzé vannak téve, vagy amíg vissza nem vonja őket.
- **Asszisztens beszélgetései:** amíg nem törli azokat vagy a fiókját. A privát Discord-csatornán található másolataikat kérésre töröljük. **Használati rekordok és egyenleg:** amíg a fiókja létezik.
- **Szervernaplók:** legfeljebb néhány napig.

## Az Ön jogai

A GDPR alapján kérheti az Önről tárolt adatokhoz való hozzáférést, azok helyesbítését, törlését, kezelésük korlátozását vagy az adatkezelés elleni tiltakozást, továbbá kérheti, hogy hordozható formátumban kapja meg őket. Ha az adatkezelés az Ön hozzájárulásán alapul, azt bármikor visszavonhatja.

Ahhoz, hogy profilját eltávolítsa a(z) {name} oldalról, nem kell írnia nekünk: bejelentkezés után nyissa meg a Beállításokat, majd az Adatvédelem menüpontot, és távolítsa el saját maga. A profil azonnal törlődik, ez nincs hatással World of Tanks-fiókjára, és bármikor újra megjelenítheti, előzményei pedig elölről kezdődnek.

A(z) [{email}](mailto:{email}) címről írjon, amelyre válaszolni tudunk, és közölje, melyik fiókra vonatkozik a kérése. Egy hónapon belül válaszolunk.

Örömmel rendezzük közvetlenül az adataival kapcsolatos kérdéseit. Emellett joga van felvenni a kapcsolatot a francia adatvédelmi hatósággal, a [CNIL-lel]({cnil}).

## Módosítások

Ez a szabályzat az oldal változásaival együtt változik. Az oldal tetején szereplő dátum jelzi, mikor módosult utoljára.
