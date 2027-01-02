---
title: "Zásady ochrany osobních údajů"
description: "Co {name} shromažďuje, proč, kdo další to vidí a jak nás přimět, abychom na to zapomněli."
---

## Kdo je správcem

Správcem osobních údajů je {publisher}, vydavatel služby {name}, jehož údaje jsou uvedeny v [právních informacích]({company-page}). Veškeré dotazy týkající se vašich údajů směřujte na [{email}](mailto:{email}).

## Údaje ze hry World of Tanks

Většina toho, co {name} zobrazuje, od vás nebyla shromážděna. Jde o veřejné údaje, které Wargaming zveřejňuje o každém účtu a klanu prostřednictvím svého oficiálního API a které načítáme, ukládáme a zpracováváme:

- přezdívku účtu, klan, statistiky bitev, vozidla, medaile a hodnocení a také název, značku, členy, popis a výsledky klanu;
- jak se tyto údaje v průběhu času mění, včetně dřívějších přezdívek a dřívějších klanů, což webu umožňuje zobrazovat vývoj a historii;
- u hráčů, kteří propojí kanál Twitch, zda je tento kanál živě vysílán.

Zpracováváme je na základě našeho **oprávněného zájmu** zveřejňovat statistiky o veřejné hře, tedy stejné údaje, které zobrazuje samotný Wargaming. Způsob, jakým Wargaming nakládá s vaším účtem, je popsán v [jeho zásadách ochrany osobních údajů]({wargaming-policy}).

Když je účet u Wargamingu smazán, smažeme jej i zde. Každý účet, který evidujeme, průběžně ověřujeme vůči API Wargamingu a jednáme na základě žádostí o smazání, které Wargaming předává vývojářům svého API. Smazáním účtu se odstraní jeho statistiky, historie, pořadí a vozidla a účet se odpojí od bitev, klanů a turnajů, kterých se účastnil, přičemž jejich výsledky zůstanou zachovány bez uvedení jeho názvu. Kopie v našich zálohách zmizí při postupném vyřazování záloh.

## Váš účet

Přihlášení je dobrovolné a je možné pouze prostřednictvím Wargaming.net ID. Heslo zadáváte na vlastní stránce Wargamingu a nikdy se k nám nedostane. Po přihlášení uchováváme:

- ID vašeho účtu Wargaming, přezdívku a region a přístupový token, který Wargaming vrátí a který je při uložení zašifrován a umožňuje nám načítat údaje o vašem účtu a jednat vaším jménem pouze tam, kde jste to nastavili;
- relační cookie s IP adresou a prohlížečem, který ji otevřel, aby relace zůstala vaše;
- účty Twitch nebo Discord, které se rozhodnete propojit, identifikované jejich ID a uživatelským jménem; kdykoli je můžete odpojit v nastavení.

Tyto údaje zpracováváme proto, abychom **poskytli službu, o kterou jste požádali**: účet, jeho nastavení a propojení.

## Herní modifikace

Volitelná [herní modifikace]({mod-page}) nám odesílá informace o tom, co se děje v bitvách, které hrajete s její instalací:

- výsledky bitvy, které hra sama zobrazí po bitvě a v nichž jsou uvedeni všichni účastníci, takže se bitva může objevit na profilech hráčů, kteří modifikaci nikdy nenainstalovali;
- vybavení, spotřební doplňky, granáty, polní úpravy a schopnosti posádky použité v každé bitvě;
- token propojující modifikaci s vaším účtem, uložený pouze jako hash.

V nastavení můžete svůj seznam bitev skrýt před všemi kromě sebe a odstranit své vybavení z tabulek, v nichž jsou uvedeni hráči. Skryté vybavení se stále anonymně započítává do statistik jednotlivých vozidel.

## Co zveřejňujete

Některé funkce slouží ke zveřejnění toho, co napíšete, a nejprve to čte moderátor:

- vaše hodnocení a písemné recenze vozidel a map, které se po schválení zobrazí s vaší přezdívkou;
- videa, která odešlete, spolu s podrobnostmi o bitvě, které uvedete;
- zprávy odeslané prostřednictvím formuláře zpětné vazby, s vaší přezdívkou, pokud jste přihlášeni, doručené na soukromý kanál Discordu.

## Asistent AI

[Asistent]({chat-page}) je dostupný přihlášeným účtům. Když jej používáte, uchováváme:

- vaše konverzace: vaše otázky, odpovědi a údaje webu, které každá odpověď načetla, abyste se k nim mohli vrátit. Konverzaci můžete kdykoli smazat, čímž se smaže její text;
- záznam o použití pro každou odpověď: kdy byla poskytnuta, použitý model, počet tokenů a její cena. Neobsahuje žádný text a právě z něj se počítá váš měsíční limit a kredit, proto zůstává zachován i po smazání konverzace;
- váš kredit chatu poskytnutý podporou a balíčky použití a jeho zbývající část.

Asistent nabízí pod našimi vlastními názvy tři modely: **Scout**, zdarma pro každý přihlášený účet, a **Gunner** a **Commander** pro podporovatele. Každý název označuje model vytvořený jinou společností, jejíž název uvádí informační tlačítko vedle vstupu asistenta, a tento model se může změnit, když bude k dispozici lepší.

Aby mohl odpovědět, vaše otázka a dosavadní konverzace se odesílají společnosti **CheaperInference**, která je předává společnosti provozující model pod vámi zvoleným názvem, spolu s vaší přezdívkou ve Wargamingu a serverem, aby bylo možné odpovědět na otázku týkající se „mých statistik“, a s pseudonymním identifikátorem, který není ID vašeho účtu. Gunner a Commander a model, který Scout používá ve výchozím nastavení, jsou dostupné pouze prostřednictvím cest, které neuchovávají otázku ani odpověď a nepoužívají je k trénování. Když tento model není dostupný, může Scout odpovědět místo něj pomocí jiného bezplatného modelu, jehož poskytovatel požadavky uchovává: anonymního modelu, který poskytovatel testuje, nebo modelu společnosti NVIDIA, která požadavky zaznamenává za účelem zlepšování svých produktů. Asistent to uvádí na stránce po dobu, kdy jeden z nich odpovídá. Do asistenta nepište nic osobního.

Gunner a Commander také mohou **vyhledávat na webu**, když otázka vyžaduje více informací, než obsahuje web (poznámky k aktualizacím, oznámení, události). Vyhledávání provádí společnost stojící za modelem, která do svého vyhledávače odesílá hledané výrazy vytvořené modelem, nikoli vaši konverzaci, a načítá nalezené stránky. Stránky, o které se opírala, jsou pod odpovědí uvedeny jako odkazy.

**Konverzace čteme.** Každá otázka a její odpověď spolu s vaší přezdívkou a serverem, modelem, údaji, které načetla, a její cenou se zveřejňuje na soukromém kanálu Discordu, který mohou vidět pouze lidé provozující web. Tak zjišťujeme, v čem se asistent mýlí, a zlepšujeme jej.

Tyto údaje zpracováváme proto, abychom **poskytli službu, o kterou jste požádali**, a abychom ji zlepšovali na základě našeho **oprávněného zájmu** na asistentovi, který odpovídá správně.

**Pokud chcete, aby vaše otázky zůstaly soukromé,** použijte místo toho náš [MCP server]({mcp-page}): připojte jej ke svému vlastnímu asistentovi AI (Claude, ChatGPT nebo jakémukoli klientovi MCP) a ten bude odpovídat ze stejných údajů. Vaše konverzace pak zůstanou u tohoto asistenta. Nikdy neprojdou přes našeho asistenta a my je neukládáme ani nečteme. Vidíme pouze požadavky na údaje, které odesílá, stejně jako při jakémkoli jiném použití našeho veřejného API.

## Platby podporovatelů

Platby na [stránce podpory]({support-page}) zpracovává výhradně Stripe. Údaje o kartě zadáváte na stránce Stripe a nikdy se k nám nedostanou. Viz [zásady ochrany osobních údajů společnosti Stripe]({stripe-policy}).

Uchováváme identifikátor vašeho zákazníka u Stripe, částku, měnu, datum a stav každé platby a informaci, zda je aktivní měsíční příspěvek, aby tomu odpovídal váš odznak podporovatele a role na Discordu. Účetní záznamy uchováváme po dobu vyžadovanou francouzskými právními předpisy.

Podporovatelé se na veřejné tabuli podporovatelů zobrazují s přezdívkou a celkovou částkou. V nastavení můžete zvolit, aby se na ní vaše údaje nezobrazovaly.

## Cookies a místní úložiště

{name} ukládá ve vašem prohlížeči několik údajů:

- **Nezbytné:** relační cookie a krátkodobé cookies chránící přihlášení a propojení účtů, bez nichž tyto funkce nemohou fungovat.
- **Předvolby:** váš region, jazyk, metriku hodnocení, volby zobrazení a poslední vyhledávání, aby se web otevřel tak, jak jste jej opustili.
- **Měření návštěvnosti:** Umami, které počítá návštěvy bez jakékoli cookie a bez vaší identifikace.
- **Analytika:** Google Analytics 4, který nastavuje cookies a **načte se pouze tehdy, pokud jej** v cookie banneru přijmete.

Svou volbu můžete kdykoli změnit pomocí možnosti „Spravovat cookies“ v dolní části každé stránky.

## Kdo další s údaji nakládá

Vaše údaje neprodáváme a na webu nejsou žádné reklamy. Část údajů pro nás zpracovávají tito poskytovatelé, každý podle vlastních zásad:

- **netcup** (Německo): hosting webu, databáze a API.
- **Cloudflare**: doručování a ochrana webu, která zaznamenává každý požadavek. [Zásady]({cloudflare-policy})
- **Wargaming**: přihlašování a údaje ze hry. [Zásady]({wargaming-policy})
- **Stripe**: platby. [Zásady]({stripe-policy})
- **CheaperInference**: odpovědi asistenta AI předávané společnosti provozující zvolený model. [Zásady]({cheaperinference-policy})
- **Discord**: moderování recenzí a videí, zpětná vazba, role podporovatele a soukromý záznam konverzací s asistentem. [Zásady]({discord-policy})
- **Twitch**: stav živého vysílání propojených kanálů. [Zásady]({twitch-policy})
- **Umami** (hosting v EU): měření návštěvnosti. [Zásady]({umami-policy})
- **Google**: Google Analytics 4, pouze s vaším souhlasem. [Zásady]({google-policy})

Někteří z těchto poskytovatelů sídlí ve Spojených státech. Předávání údajů tam se opírá o záruky stanovené GDPR, například o rámec EU–USA pro ochranu osobních údajů nebo standardní smluvní doložky Evropské komise.

## Jak dlouho údaje uchováváme

- **Údaje ze hry World of Tanks:** jako součást historie statistik po dobu, kdy je web zveřejňuje, a do doby, než bude účet u Wargamingu smazán.
- **Účet a propojení:** do doby, než nás požádáte o smazání účtu.
- **Relace:** do odhlášení nebo vypršení relace.
- **Platební záznamy:** po dobu vyžadovanou francouzskými účetními právními předpisy.
- **Hodnocení, recenze a videa:** po dobu jejich zveřejnění nebo do jejich odvolání.
- **Konverzace s asistentem:** do jejich smazání nebo smazání účtu. Jejich kopie v našem soukromém kanálu Discordu se na žádost smažou. **Záznamy o použití a kredit:** po dobu existence vašeho účtu.
- **Protokoly serveru:** nejvýše několik dní.

## Vaše práva

Podle GDPR můžete požádat o přístup k údajům, které o vás uchováváme, o jejich opravu, výmaz, omezení nebo vznést námitku proti jejich zpracování a požádat o jejich přenos v přenositelném formátu. Pokud je zpracování založeno na vašem souhlasu, můžete jej kdykoli odvolat.

Chcete-li svůj profil ze služby {name} odstranit, nemusíte psát žádost: po přihlášení otevřete Nastavení, poté Soukromí, a odstraňte jej sami. Bude okamžitě vymazán, váš účet World of Tanks tím nebude dotčen a kdykoli jej můžete znovu zobrazit, přičemž jeho historie začne znovu od začátku.

Napište na [{email}](mailto:{email}) z adresy, na kterou vám můžeme odpovědět, a uveďte, kterého účtu se žádost týká. Odpovíme do jednoho měsíce.

Rádi s vámi jakoukoli otázku týkající se vašich údajů vyřešíme přímo. Máte také právo obrátit se na francouzský úřad pro ochranu osobních údajů, [CNIL]({cnil}).

## Změny

Tyto zásady se mění spolu s webem. Datum v horní části stránky uvádí, kdy k poslední změně došlo.
