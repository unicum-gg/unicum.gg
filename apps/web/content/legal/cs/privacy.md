---
title: "Zásady ochrany osobních údajů"
description: "Co {name} shromažďuje, proč, kdo další to vidí a jak nás požádat, abychom na to zapomněli."
---

## Kdo je odpovědný

Správcem osobních údajů je {publisher}, vydavatel webu {name}, jehož údaje najdete v [právních informacích]({company-page}). Všechny dotazy týkající se vašich údajů směřujte na [{email}](mailto:{email}).

## Údaje ze hry World of Tanks

Většina toho, co {name} zobrazuje, od vás není shromažďována. Jde o veřejné údaje, které Wargaming zveřejňuje o každém účtu a klanu prostřednictvím svého oficiálního API a které čteme, ukládáme a zpracováváme:

- přezdívku účtu, klan, bojové statistiky, vozidla, medaile a hodnocení a také název klanu, jeho značku, členy, popis a výsledky;
- jak se tyto údaje v průběhu času mění, včetně dřívějších přezdívek a klanů, což webu umožňuje zobrazovat vývoj a historii;
- u hráčů, kteří propojí kanál Twitch, zda je tento kanál živě vysílán.

Zpracováváme je na základě našeho **oprávněného zájmu** zveřejňovat statistiky o veřejné hře, tedy stejné údaje, které zobrazuje samotný Wargaming. Vlastní nakládání Wargamingu s vaším účtem je popsáno v [jeho zásadách ochrany osobních údajů]({wargaming-policy}).

## Váš účet

Přihlášení je nepovinné a možné pouze prostřednictvím Wargaming.net ID. Heslo zadáváte na vlastní stránce Wargamingu a nikdy se k nám nedostane. Když se přihlásíte, uchováváme:

- ID vašeho účtu Wargaming, přezdívku a region a přístupový token, který Wargaming vrací, který je při uložení zašifrován a umožňuje nám číst údaje o vašem vlastním účtu a jednat vaším jménem pouze tam, kde jste to nastavili;
- relační cookie s IP adresou a prohlížečem, který relaci otevřel, aby relace zůstala vaše;
- účty Twitch nebo Discord, které se rozhodnete propojit, identifikované jejich ID a uživatelským jménem, přičemž je můžete kdykoli odpojit v nastavení.

Tyto údaje zpracováváme za účelem **poskytnutí služby, o kterou jste požádali**: účtu, jeho nastavení a propojení.

## Herní modifikace

Volitelná [herní modifikace]({mod-page}) nám odesílá informace o tom, co se děje v bitvách, které hrajete s její instalací:

- výsledky bitvy, které hra sama zobrazí po bitvě a v nichž jsou uvedeni všichni účastníci, takže se bitva může objevit na profilech hráčů, kteří si modifikaci nikdy nenainstalovali;
- vybavení, spotřební doplňky, granáty, polní úpravy a schopnosti posádky použité v každé bitvě;
- token propojující modifikaci s vaším účtem, uložený pouze jako hash.

V nastavení můžete svůj seznam bitev skrýt před všemi kromě sebe a odstranit své sestavy z tabulek, které uvádějí hráče. Skryté sestavy se do statistik jednotlivých vozidel stále započítávají anonymně.

## Co zveřejňujete

Některé funkce slouží ke zveřejňování toho, co napíšete, a nejprve je čte moderátor:

- vaše hodnocení a písemné recenze vozidel a map, které se po schválení zobrazí s vaší přezdívkou;
- videa, která odešlete, spolu s údaji o bitvě, které uvedete;
- zprávy odeslané prostřednictvím formuláře zpětné vazby, s vaší přezdívkou, pokud jste přihlášeni, doručené do soukromého kanálu Discordu.

## Asistent AI

[Asistent]({chat-page}) je dostupný přihlášeným účtům. Když jej používáte, uchováváme:

- vaše konverzace: vaše otázky, odpovědi a údaje webu, které každá odpověď přečetla, abyste se k nim mohli vrátit. Konverzaci můžete kdykoli smazat, čímž se smaže její text;
- záznam o využití pro každou odpověď: kdy byla poskytnuta, model, počet tokenů a její cena. Neobsahuje žádný text a právě podle něj se počítá váš měsíční limit a kredit, proto zůstává i po smazání konverzace;
- váš chatový kredit přidělený na základě plateb podpory a balíčků využití a jeho zbývající část.

Asistent nabízí tři modely pod našimi vlastními názvy: **Scout**, zdarma pro každý přihlášený účet, a **Gunner** a **Commander** pro podporovatele. Každý název označuje model vytvořený jinou společností, kterou uvádí informační tlačítko vedle vstupu asistenta, a která se může změnit, jakmile vyjde lepší model.

Aby mohl odpovědět, vaše otázka a dosavadní konverzace se odesílají společnosti **CheaperInference**, která je předává společnosti provozující model pod názvem, který jste si vybrali, spolu s vaší přezdívkou ve Wargamingu a serverem, aby bylo možné odpovědět na otázku typu „moje statistiky“, a také s pseudonymním identifikátorem, který není ID vašeho účtu. Gunner a Commander a model, který Scout používá ve výchozím nastavení, jsou dostupné pouze prostřednictvím tras, které neuchovávají otázku ani odpověď a nepoužívají je k trénování. Když tento model není dostupný, může Scout odpovědět místo něj jiným bezplatným modelem, jehož poskytovatel požadavky uchovává: anonymním modelem, který poskytovatel testuje, nebo modelem společnosti NVIDIA, která požadavky zaznamenává za účelem zlepšování svých produktů. Asistent to na stránce uvádí po dobu, kdy jeden z nich odpovídá. Do asistenta nepište nic osobního.

Gunner a Commander mohou také **vyhledávat na webu**, pokud otázka vyžaduje více než údaje, které web obsahuje (poznámky k aktualizacím, oznámení, události). Vyhledávání provádí společnost stojící za daným modelem. Ta odesílá do svého vyhledávače vyhledávací výrazy vytvořené modelem, nikoli vaši konverzaci, a čte nalezené stránky. Stránky, o které se opírala, jsou odkazovány pod odpovědí.

**Konverzace čteme.** Každá otázka a její odpověď, spolu s vaší přezdívkou a serverem, modelem, údaji, které přečetl, a cenou, se zveřejňuje v soukromém kanálu Discordu, který mohou vidět pouze osoby provozující web. Tak zjišťujeme, v čem se asistent mýlí, a zlepšujeme jej.

Tyto údaje zpracováváme za účelem **poskytnutí služby, o kterou jste požádali**, a jejího zlepšování na základě našeho **oprávněného zájmu** na asistentovi, který odpovídá správně.

**Pokud chcete, aby vaše otázky zůstaly soukromé,** použijte místo toho náš [server MCP]({mcp-page}): připojte jej ke svému vlastnímu asistentovi AI (Claude, ChatGPT nebo libovolnému klientovi MCP) a ten bude odpovídat ze stejných údajů. Vaše konverzace pak zůstanou u tohoto asistenta. Nikdy neprocházejí přes našeho asistenta a my je ani neukládáme, ani nečteme. Vidíme pouze požadavky na údaje, které odesílá, stejně jako při jakémkoli jiném použití našeho veřejného API.

## Platby podporovatelů

Platby na [stránce podpory]({support-page}) zpracovává výhradně Stripe. Údaje o kartě zadáváte na stránce Stripe a nikdy se k nám nedostanou. Viz [zásady ochrany osobních údajů společnosti Stripe]({stripe-policy}).

Uchováváme identifikátor vašeho zákazníka ve Stripe, částku, měnu, datum a stav každé platby a informaci, zda je aktivní měsíční příspěvek, aby tomu odpovídal odznak podporovatele a role v Discordu. Účetní záznamy uchováváme po dobu vyžadovanou francouzskými právními předpisy.

Podporovatelé se na veřejné tabuli podporovatelů zobrazují s přezdívkou a celkovou částkou. V nastavení můžete zvolit, že na ní skryti nebudete.

## Cookies a místní úložiště

{name} ukládá ve vašem prohlížeči několik údajů:

- **Nezbytné:** relační cookie a krátkodobé cookies, které chrání přihlášení a propojení účtů a bez nichž tyto funkce nemohou fungovat.
- **Předvolby:** váš region, jazyk, metrika hodnocení, nastavení zobrazení a poslední vyhledávání, aby se web otevřel tak, jak jste jej opustili.
- **Měření návštěvnosti:** Umami, které počítá návštěvy bez jakékoli cookie a bez vaší identifikace.
- **Analytika:** Google Analytics 4, které nastavuje cookies a **načte se pouze tehdy, pokud s tím souhlasíte** v cookie banneru.

Svou volbu můžete kdykoli změnit pomocí možnosti „Spravovat cookies“ v dolní části každé stránky.

## Kdo další s údaji nakládá

Vaše údaje neprodáváme a na webu nejsou žádné reklamy. Část údajů pro nás zpracovávají tito poskytovatelé, každý podle vlastních zásad:

- **netcup** (Německo): hosting webu, databáze a API.
- **Cloudflare**: doručování a ochrana webu, které zaznamenává každý požadavek. [Zásady]({cloudflare-policy})
- **Wargaming**: přihlašování a herní údaje. [Zásady]({wargaming-policy})
- **Stripe**: platby. [Zásady]({stripe-policy})
- **CheaperInference**: odpovědi asistenta AI, směrované společnosti provozující vybraný model. [Zásady]({cheaperinference-policy})
- **Discord**: moderování recenzí a videí, zpětná vazba, role podporovatele a soukromý záznam konverzací s asistentem. [Zásady]({discord-policy})
- **Twitch**: stav živého vysílání propojených kanálů. [Zásady]({twitch-policy})
- **Umami** (hosting v EU): měření návštěvnosti. [Zásady]({umami-policy})
- **Google**: Google Analytics 4, pouze s vaším souhlasem. [Zásady]({google-policy})

Někteří z těchto poskytovatelů sídlí ve Spojených státech. Přenosy tam se opírají o záruky stanovené GDPR, například o rámec EU-USA pro ochranu osobních údajů nebo standardní smluvní doložky Evropské komise.

## Jak dlouho údaje uchováváme

- **Údaje ze hry World of Tanks:** jako součást historie statistik po dobu, po kterou je web zveřejňuje.
- **Účet a propojení:** dokud nás nepožádáte o smazání účtu.
- **Relace:** dokud se neodhlásíte nebo relace nevyprší.
- **Platební záznamy:** po dobu vyžadovanou francouzskými účetními právními předpisy.
- **Hodnocení, recenze a videa:** po dobu jejich zveřejnění nebo dokud je neodvoláte.
- **Konverzace s asistentem:** dokud je nesmažete vy nebo váš účet. Jejich kopie v našem soukromém kanálu Discordu se na vyžádání mažou. **Záznamy o využití a kredit:** po dobu existence vašeho účtu.
- **Protokoly serveru:** nejvýše několik dní.

## Vaše práva

Podle GDPR můžete požádat o přístup k údajům, které o vás uchováváme, o jejich opravu, výmaz, omezení nebo vznést námitku proti jejich zpracování a získat je v přenositelném formátu. Pokud je zpracování založeno na vašem souhlasu, můžete jej kdykoli odvolat.

Napište na [{email}](mailto:{email}) z adresy, na kterou vám můžeme odpovědět, a uveďte, kterého účtu se žádost týká. Odpovíme do jednoho měsíce.

Rádi s vámi jakoukoli otázku týkající se vašich údajů vyřešíme přímo. Máte také právo kontaktovat francouzský dozorový úřad pro ochranu osobních údajů, [CNIL]({cnil}).

## Změny

Tyto zásady se mění spolu se změnami webu. Datum v horní části stránky uvádí, kdy k poslední změně došlo.
