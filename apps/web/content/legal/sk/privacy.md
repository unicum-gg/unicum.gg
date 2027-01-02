---
title: "Zásady ochrany osobných údajov"
description: "Čo {name} zhromažďuje, prečo, kto ďalší to vidí a ako nás požiadať, aby sme na to zabudli."
---

## Kto je prevádzkovateľom

Prevádzkovateľom osobných údajov je {publisher}, vydavateľ {name}, ktorého údaje nájdete v [právnom oznámení]({company-page}). Všetky otázky týkajúce sa vašich údajov smerujte na [{email}](mailto:{email}).

## Údaje zo hry World of Tanks

Väčšinu toho, čo {name} zobrazuje, od vás nezískavame. Ide o verejné údaje, ktoré Wargaming zverejňuje o každom účte a klane prostredníctvom svojho oficiálneho rozhrania API a ktoré čítame, uchovávame a spracúvame:

- prezývku účtu, klan, bojové štatistiky, vozidlá, medaily a hodnotenia, ako aj názov, značku, členov, opis a výsledky klanu;
- spôsob, akým sa tieto údaje v priebehu času menia, vrátane predchádzajúcich prezývok a klanov, vďaka čomu môže stránka zobrazovať vývoj a históriu;
- pri hráčoch, ktorí prepoja kanál Twitch, informáciu, či je tento kanál naživo.

Spracúvame ich na základe nášho **oprávneného záujmu** zverejňovať štatistiky o verejnej hre, teda tie isté údaje, ktoré zobrazuje aj samotný Wargaming. Spôsob, akým Wargaming spracúva váš účet, opisujú [jeho zásady ochrany osobných údajov]({wargaming-policy}).

Keď je účet vo Wargamingu vymazaný, vymažeme ho aj tu. Každý účet, ktorý uchovávame, priebežne kontrolujeme voči API Wargamingu a postupujeme podľa žiadostí o vymazanie, ktoré Wargaming odovzdá vývojárom svojho API. Vymazaním účtu sa odstránia jeho štatistiky, história, umiestnenia a vozidlá a účet sa odpojí od bitiek, klanov a turnajov, na ktorých sa zúčastnil, pričom ich výsledky zostanú bez jeho uvedenia. Kópie v našich zálohách zmiznú po vyradení príslušných záloh.

## Váš účet

Prihlásenie je nepovinné a možné iba prostredníctvom Wargaming.net ID. Heslo zadávate na vlastnej stránke Wargamingu a nikdy sa k nám nedostane. Po prihlásení uchovávame:

- ID vášho účtu vo Wargamingu, prezývku a región a prístupový token, ktorý Wargaming vráti a ktorý je pri uložení zašifrovaný a umožňuje nám čítať údaje o vašom účte a konať vo vašom mene iba tam, kde ste to nastavili;
- súbor cookie relácie s IP adresou a prehliadačom, ktorý ju otvoril, aby relácia zostala vaša;
- účty Twitch alebo Discord, ktoré sa rozhodnete prepojiť, identifikované ich ID a používateľským menom; odpojiť ich môžete kedykoľvek v nastaveniach.

Tieto údaje spracúvame s cieľom **poskytnúť službu, o ktorú ste požiadali**: účet, jeho nastavenia a prepojenia.

## Herný mod

Voliteľný [herný mod]({mod-page}) nám odosiela údaje o tom, čo sa deje v bitkách, ktoré hráte s jeho nainštalovaním:

- výsledky bitky, ktoré hra sama zobrazí po bitke a v ktorých sú uvedení všetci účastníci, takže bitka sa môže zobraziť na profiloch hráčov, ktorí si mod nikdy nenainštalovali;
- vybavenie, spotrebné predmety, granáty, úpravy v teréne a schopnosti posádky nastavené pre každú bitku;
- token prepájajúci mod s vaším účtom, uložený iba ako hash.

V nastaveniach môžete svoj zoznam bitiek skryť pred všetkými okrem seba a odstrániť svoje zostavy z tabuliek, v ktorých sú uvedení hráči. Skryté zostavy sa do štatistík jednotlivých vozidiel naďalej započítavajú anonymne.

## Čo zverejňujete

Niektoré funkcie slúžia na zverejňovanie toho, čo napíšete, pričom váš obsah najprv prečíta moderátor:

- vaše hodnotenia a písomné recenzie vozidiel a máp, ktoré sa po schválení zobrazia s vašou prezývkou;
- videá, ktoré odošlete, spolu s podrobnosťami o bitke, ktoré uvediete;
- správy odoslané prostredníctvom formulára spätnej väzby, s vašou prezývkou, keď ste prihlásení, doručené do súkromného kanála Discord.

## Asistent s umelou inteligenciou

[Asistent]({chat-page}) je dostupný pre prihlásené účty. Keď ho používate, uchovávame:

- vaše konverzácie: vaše otázky, odpovede a informáciu o tom, ktoré údaje stránky si každá odpoveď prečítala, aby ste sa k nim mohli vrátiť. Konverzáciu môžete kedykoľvek vymazať, čím sa vymaže jej text;
- záznam používania pre každú odpoveď: kedy bola poskytnutá, použitý model, počet tokenov a náklady. Neobsahuje žiadny text a práve z neho sa odpočítava váš mesačný limit a kredit, preto zostáva aj po vymazaní konverzácie;
- váš kredit na chat, pridelený na základe vašich podporných platieb a balíkov používania, a jeho zostávajúcu hodnotu.

Asistent ponúka tri modely pod našimi vlastnými názvami: **Scout**, bezplatný pre každý prihlásený účet, a **Gunner** a **Commander** pre podporovateľov. Každý názov označuje model vytvorený inou spoločnosťou, ktorej názov uvádza informačné tlačidlo vedľa vstupu asistenta, a ktorý sa môže zmeniť, keď bude dostupný lepší model.

Na zodpovedanie otázky sa vaša otázka a doterajšia konverzácia odošlú spoločnosti **CheaperInference**, ktorá ich spolu s vašou prezývkou vo Wargamingu a serverom, aby bolo možné odpovedať na otázku o „mojich štatistikách“, a s pseudonymným identifikátorom, ktorý nie je ID vášho účtu, prepošle spoločnosti prevádzkujúcej model za vami zvoleným názvom. K modelom Gunner a Commander a k modelu, ktorý Scout používa predvolene, sa pristupuje iba prostredníctvom trás, ktoré neuchovávajú otázku ani odpoveď a nepoužívajú ich na trénovanie. Keď tento model nie je dostupný, Scout môže namiesto neho odpovedať iným bezplatným modelom, ktorého poskytovateľ požiadavky uchováva: anonymným modelom, ktorý poskytovateľ testuje, alebo modelom spoločnosti NVIDIA, ktorá požiadavky zaznamenáva na zlepšovanie svojich produktov. Asistent to počas odpovedania jedného z nich uvedie na stránke. Do asistenta nepíšte nič osobné.

Gunner a Commander môžu tiež **vyhľadávať na webe**, keď otázka vyžaduje viac než údaje, ktoré obsahuje stránka (poznámky k aktualizáciám, oznámenia, udalosti). Vyhľadávanie spúšťa spoločnosť stojaca za modelom. Tá odošle do svojho vyhľadávača vyhľadávacie výrazy vytvorené modelom, nie vašu konverzáciu, a prečíta nájdené stránky. Stránky, o ktoré sa odpoveď opierala, sú pod ňou prepojené.

**Konverzácie čítame.** Každá otázka a jej odpoveď spolu s vašou prezývkou a serverom, modelom, údajmi, ktoré prečítal, a nákladmi sa uverejní v súkromnom kanáli Discord, ktorý môžu vidieť iba ľudia prevádzkujúci stránku. Tak zisťujeme, v čom sa asistent mýli, a zlepšujeme ho.

Tieto údaje spracúvame s cieľom **poskytnúť službu, o ktorú ste požiadali**, a zlepšovať ju na základe nášho **oprávneného záujmu** na asistentovi, ktorý odpovedá správne.

**Ak chcete, aby vaše otázky zostali súkromné,** použite namiesto toho náš [MCP server]({mcp-page}): pripojte ho k vlastnému asistentovi s umelou inteligenciou (Claude, ChatGPT alebo akémukoľvek klientovi MCP) a bude odpovedať z rovnakých údajov. Vaše konverzácie potom zostanú v tomto asistentovi. Nikdy neprechádzajú cez nášho asistenta a my ich ani neuchovávame, ani nečítame. Vidíme iba požiadavky na údaje, ktoré odosiela, rovnako ako pri akomkoľvek inom používaní nášho verejného API.

## Platby podporovateľov

Platby na [stránke podpory]({support-page}) spracúva výlučne Stripe. Údaje o karte zadávate na stránke Stripe a nikdy sa k nám nedostanú. Pozrite si [zásady ochrany osobných údajov Stripe]({stripe-policy}).

Uchovávame identifikátor vášho zákazníka v Stripe, sumu, menu, dátum a stav každej platby a informáciu, či je aktívny mesačný príspevok, aby sa podľa toho riadil váš odznak podporovateľa a rola v Discorde. Účtovné záznamy uchovávame počas obdobia, ktoré vyžaduje francúzske právo.

Podporovatelia sa na verejnej nástenke podporovateľov zobrazujú s prezývkou a celkovou sumou. V nastaveniach môžete zvoliť, aby ste na nej boli skrytí.

## Súbory cookie a lokálne úložisko

{name} ukladá vo vašom prehliadači niekoľko údajov:

- **Nevyhnutné:** súbor cookie relácie a krátkodobé súbory cookie, ktoré chránia prihlásenie a prepojenia účtov a bez ktorých tieto funkcie nemôžu fungovať.
- **Predvoľby:** váš región, jazyk, metrika hodnotenia, nastavenia zobrazenia a posledné vyhľadávania, aby sa stránka otvorila tak, ako ste ju opustili.
- **Meranie návštevnosti:** Umami, ktoré počíta návštevy bez akéhokoľvek súboru cookie a bez vašej identifikácie.
- **Analytika:** Google Analytics 4, ktorý nastavuje súbory cookie a **načíta sa iba vtedy, ak s tým súhlasíte** v banneri so súbormi cookie.

Svoj výber môžete kedykoľvek zmeniť prostredníctvom možnosti „Spravovať súbory cookie“ v dolnej časti každej stránky.

## Kto ďalší ich spracúva

Vaše údaje nepredávame a na stránke nie sú žiadne reklamy. Časť údajov pre nás spracúvajú títo poskytovatelia, pričom každý z nich sa riadi vlastnými zásadami:

- **netcup** (Nemecko): hosting stránky, databázy a API.
- **Cloudflare**: doručovanie a ochrana stránky, ktoré zahŕňajú spracovanie každej požiadavky. [Zásady]({cloudflare-policy})
- **Wargaming**: prihlásenie a údaje o hre. [Zásady]({wargaming-policy})
- **Stripe**: platby. [Zásady]({stripe-policy})
- **CheaperInference**: odpovede asistenta s umelou inteligenciou, smerované spoločnosti prevádzkujúcej zvolený model. [Zásady]({cheaperinference-policy})
- **Discord**: moderovanie recenzií a videí, spätná väzba, rola podporovateľa a súkromný záznam konverzácií s asistentom. [Zásady]({discord-policy})
- **Twitch**: stav prepojených kanálov naživo. [Zásady]({twitch-policy})
- **Umami** (hostované v EÚ): meranie návštevnosti. [Zásady]({umami-policy})
- **Google**: Google Analytics 4, iba s vaším súhlasom. [Zásady]({google-policy})

Niektorí z týchto poskytovateľov sídlia v Spojených štátoch. Prenosy tam sa opierajú o záruky, ktoré poskytuje GDPR, napríklad rámec EÚ a USA na ochranu osobných údajov alebo štandardné zmluvné doložky Európskej komisie.

## Ako dlho ich uchovávame

- **Údaje zo hry World of Tanks:** ako súčasť histórie štatistík tak dlho, ako ich stránka zverejňuje, a až do vymazania účtu vo Wargamingu.
- **Účet a prepojenia:** až do chvíle, keď nás požiadate o vymazanie účtu.
- **Relácie:** kým sa neodhlásite alebo kým relácia nevyprší.
- **Záznamy o platbách:** počas obdobia, ktoré vyžaduje francúzske účtovné právo.
- **Hodnotenia, recenzie a videá:** tak dlho, ako sú zverejnené, alebo kým ich nestiahnete.
- **Konverzácie s asistentom:** kým ich nevymažete vy alebo váš účet. Ich kópie v našom súkromnom kanáli Discord sa na požiadanie vymažú. **Záznamy používania a kredit:** počas existencie vášho účtu.
- **Protokoly servera:** najviac niekoľko dní.

## Vaše práva

Podľa GDPR môžete požiadať o prístup k údajom, ktoré o vás uchovávame, o ich opravu, vymazanie, obmedzenie alebo namietať proti ich spracúvaniu a môžete požiadať o ich prijatie v prenosnom formáte. Ak je spracúvanie založené na vašom súhlase, môžete ho kedykoľvek odvolať.

Ak chcete odstrániť svoj profil zo stránky {name}, nemusíte nám písať: po prihlásení otvorte Nastavenia, potom Súkromie a odstráňte ho sami. Vymaže sa okamžite, váš účet vo World of Tanks tým nebude ovplyvnený a kedykoľvek ho môžete znova zobraziť, pričom jeho história sa začne odznova.

Napíšte na [{email}](mailto:{email}) z adresy, na ktorú vám môžeme odpovedať, a uveďte, ktorého účtu sa to týka. Odpovieme do jedného mesiaca.

Radi s vami vyriešime akúkoľvek otázku týkajúcu sa vašich údajov priamo. Máte tiež právo obrátiť sa na francúzsky orgán na ochranu osobných údajov, [CNIL]({cnil}).

## Zmeny

Tieto zásady sa menia spolu so stránkou. Dátum v hornej časti stránky uvádza, kedy sa naposledy zmenili.
