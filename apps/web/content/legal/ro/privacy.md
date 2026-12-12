---
title: "Politica de confidențialitate"
description: "Ce colectează {name}, de ce, cine altcineva vede aceste date și cum ne poți cere să le uităm."
---

## Cine este responsabil

Operatorul de date este {publisher}, editorul {name}, ale cărui date se găsesc în [avizul juridic]({company-page}). Orice întrebare despre datele tale poate fi trimisă la [{email}](mailto:{email}).

## Datele World of Tanks

Majoritatea informațiilor afișate de {name} nu sunt colectate de la tine. Sunt datele publice pe care Wargaming le publică despre fiecare cont și clan prin API-ul său oficial, pe care le citim, stocăm și prelucrăm:

- pseudonimul, clanul, statisticile de luptă, vehiculele, medaliile și ratingurile unui cont, precum și numele, eticheta, membrii, descrierea și rezultatele unui clan;
- modul în care aceste valori se schimbă în timp, inclusiv pseudonimele și clanurile anterioare, ceea ce permite site-ului să afișeze progresul și istoricul;
- pentru jucătorii care conectează un canal Twitch, dacă acel canal este live.

Prelucrăm aceste date în baza **interesului nostru legitim** de a publica statistici despre un joc public, aceleași valori pe care le afișează Wargaming. Modul în care Wargaming îți prelucrează contul este descris în [politica sa de confidențialitate]({wargaming-policy}).

## Contul tău

Autentificarea este opțională și este posibilă numai prin Wargaming.net ID. Parola este introdusă pe pagina proprie a Wargaming și nu ajunge niciodată la noi. Când te autentifici, păstrăm:

- ID-ul contului tău Wargaming, pseudonimul și regiunea, precum și tokenul de acces returnat de Wargaming, care este criptat în repaus și ne permite să citim datele propriului tău cont și să acționăm în numele tău numai acolo unde ai configurat acest lucru;
- un cookie de sesiune, împreună cu adresa IP și browserul care l-au deschis, pentru ca sesiunea să îți aparțină;
- conturile Twitch sau Discord pe care alegi să le conectezi, identificate prin ID și numele de utilizator, pe care le poți deconecta oricând din setările tale.

Prelucrăm aceste date pentru a **furniza serviciul solicitat de tine**: un cont, setările acestuia și conexiunile sale.

## Modificarea jocului

[Modul de joc]({mod-page}) opțional ne trimite ceea ce se întâmplă în luptele pe care le joci cu acesta instalat:

- rezultatele luptei afișate chiar de joc după o luptă, care menționează numele tuturor participanților, astfel încât o luptă să poată apărea în profilurile jucătorilor care nu au instalat niciodată modul;
- echipamentul, consumabilele, proiectilele, modificările de teren și abilitățile echipajului configurate pentru fiecare luptă;
- un token care leagă modul de contul tău, stocat numai sub formă de hash.

Din setările tale îți poți ascunde lista luptelor de toți ceilalți, cu excepția ta, și îți poți elimina configurațiile de pe tabelele care menționează jucători. Configurațiile ascunse continuă să fie incluse, în mod anonim, în valorile fiecărui vehicul.

## Ce publici

Unele funcții există pentru a publica ceea ce scrii, iar conținutul este citit mai întâi de un moderator:

- ratingurile și recenziile tale scrise despre vehicule și hărți, afișate cu pseudonimul tău după aprobare;
- videoclipurile pe care le trimiți, împreună cu detaliile luptei pe care le furnizezi;
- mesajele trimise prin formularul de feedback, cu pseudonimul tău atunci când ești autentificat, transmise către un canal Discord privat.

## Asistentul AI

[Asistentul]({chat-page}) este disponibil conturilor autentificate. Când îl folosești, păstrăm:

- conversațiile tale: întrebările, răspunsurile și datele site-ului citite pentru fiecare răspuns, ca să poți reveni la ele. Poți șterge o conversație oricând, iar textul acesteia va fi șters;
- o evidență a utilizării pentru fiecare răspuns: momentul acordării, modelul, numărul de tokenuri și costul. Aceasta nu conține text și este folosită pentru calcularea limitei tale lunare și a creditului tău, motiv pentru care rămâne chiar și atunci când o conversație este ștearsă;
- creditul tău de chat, acordat prin plățile de susținere și pachetele de utilizare, precum și creditul rămas.

Asistentul oferă trei modele sub propriile noastre denumiri: **Scout**, gratuit pentru orice cont autentificat, și **Gunner** și **Commander**, pentru susținători. Fiecare denumire reprezintă un model creat de o altă companie, indicată de butonul de informații de lângă câmpul de introducere al asistentului, iar modelul se poate schimba atunci când apare unul mai bun.

Pentru a răspunde, întrebarea ta și conversația de până atunci sunt trimise către **CheaperInference**, care le transmite companiei ce operează modelul din spatele denumirii alese de tine, împreună cu pseudonimul și serverul tău Wargaming, astfel încât să poată răspunde la o întrebare despre „statisticile mele”, precum și cu un identificator pseudonim care nu este ID-ul contului tău. Gunner și Commander, precum și modelul folosit implicit de Scout, sunt accesate numai prin rute care nu păstrează nici întrebarea, nici răspunsul și nu le folosesc pentru antrenare. Când modelul respectiv nu este disponibil, Scout poate răspunde folosind un model gratuit de la NVIDIA: NVIDIA înregistrează aceste solicitări pentru a-și îmbunătăți produsele, iar asistentul precizează acest lucru pe pagină cât timp răspunde modelul respectiv. Nu scrie informații personale în asistent.

Gunner și Commander pot, de asemenea, **căuta pe web** atunci când o întrebare necesită mai mult decât conține site-ul, de exemplu note de actualizare, anunțuri sau evenimente. Căutarea este efectuată de compania din spatele modelului, care trimite către motorul său de căutare termenii de căutare formulați de model, nu conversația ta, și citește paginile găsite; paginile pe care s-a bazat sunt indicate prin linkuri sub răspuns.

**Citim conversațiile.** Fiecare întrebare și răspunsul său, împreună cu pseudonimul și serverul tău, modelul, datele citite și costul, sunt publicate într-un canal Discord privat pe care îl pot vedea numai persoanele care administrează site-ul. Astfel aflăm unde greșește asistentul și îl îmbunătățim.

Prelucrăm aceste date pentru a **furniza serviciul solicitat de tine** și pentru a-l îmbunătăți în baza **interesului nostru legitim** de a oferi un asistent care răspunde corect.

**Dacă vrei ca întrebările tale să rămână private,** folosește în schimb [serverul nostru MCP]({mcp-page}): conectează-l la propriul tău asistent AI, precum Claude, ChatGPT sau orice client MCP, iar acesta va răspunde folosind aceleași date. Conversațiile tale rămân apoi la acel asistent. Nu trec niciodată prin al nostru și nici nu le stocăm sau citim: vedem doar solicitările de date pe care le face, ca în cazul oricărei alte utilizări a API-ului nostru public.

## Plățile susținătorilor

Plățile de pe [pagina de susținere]({support-page}) sunt procesate în întregime de Stripe. Datele cardului sunt introduse pe pagina Stripe și nu ajung niciodată la noi. Consultă [politica de confidențialitate a Stripe]({stripe-policy}).

Păstrăm identificatorul tău de client Stripe, suma, moneda, data și starea fiecărei plăți, precum și dacă este activă o contribuție lunară, astfel încât insigna de susținător și rolul Discord să reflecte acest lucru. Evidențele contabile sunt păstrate pentru perioada prevăzută de legislația franceză.

Susținătorii apar pe panoul public al susținătorilor cu pseudonimul și totalul lor. Poți alege să fii ascuns de pe acesta din setările tale.

## Cookie-uri și stocarea locală

{name} stochează câteva elemente în browserul tău:

- **Esențiale:** cookie-ul de sesiune și cookie-uri cu durată scurtă care protejează autentificarea și conexiunile contului, fără de care aceste funcții nu pot funcționa.
- **Preferințe:** regiunea, limba, metrica de rating, opțiunile de afișare și căutările recente, păstrate pentru ca site-ul să se deschidă așa cum l-ai lăsat.
- **Măsurarea audienței:** Umami, care numără vizitele fără niciun cookie și fără să te identifice.
- **Analiză:** Google Analytics 4, care setează cookie-uri și este **încărcat numai dacă îl accepți** în bannerul cookie-urilor.

Îți poți schimba opțiunea oricând folosind „Gestionează cookie-urile” în partea de jos a fiecărei pagini.

## Cine mai prelucrează aceste date

Nu vindem datele tale și nu există reclame. Acești furnizori prelucrează o parte din date în numele nostru, fiecare conform propriei politici:

- **netcup** (Germania): găzduirea site-ului, a bazei de date și a API-ului.
- **Cloudflare**: livrarea și protecția site-ului, care vede fiecare solicitare. [Politică]({cloudflare-policy})
- **Wargaming**: autentificarea și datele despre joc. [Politică]({wargaming-policy})
- **Stripe**: plățile. [Politică]({stripe-policy})
- **CheaperInference**: răspunsurile asistentului AI, direcționate către compania care operează modelul ales. [Politică]({cheaperinference-policy})
- **Discord**: moderarea recenziilor și videoclipurilor, feedbackul, rolul de susținător și jurnalul privat al conversațiilor cu asistentul. [Politică]({discord-policy})
- **Twitch**: starea live a canalelor conectate. [Politică]({twitch-policy})
- **Umami** (găzduit în UE): măsurarea audienței. [Politică]({umami-policy})
- **Google**: Google Analytics 4, numai cu consimțământul tău. [Politică]({google-policy})

Unii dintre acești furnizori au sediul în Statele Unite. Transferurile se bazează pe garanțiile prevăzute de RGPD, precum Cadrul UE-SUA privind confidențialitatea datelor sau clauzele contractuale standard ale Comisiei Europene.

## Cât timp păstrăm datele

- **Datele World of Tanks:** ca parte a istoricului statisticilor, atât timp cât site-ul le publică.
- **Contul și conexiunile:** până când ne ceri să îți ștergem contul.
- **Sesiunile:** până când te deconectezi sau sesiunea expiră.
- **Evidențele plăților:** pentru perioada prevăzută de legislația contabilă franceză.
- **Ratingurile, recenziile și videoclipurile:** atât timp cât sunt publicate sau până când le retragi.
- **Conversațiile cu asistentul:** până când le ștergi sau până la ștergerea contului. Copiile acestora din canalul nostru Discord privat sunt șterse la cerere. **Evidențele utilizării și creditul:** cât timp există contul tău.
- **Jurnalele serverului:** cel mult câteva zile.

## Drepturile tale

În temeiul RGPD, poți solicita accesul la datele pe care le deținem despre tine, rectificarea, ștergerea sau restricționarea acestora, te poți opune prelucrării lor și poți solicita să le primești într-un format portabil. Atunci când prelucrarea se bazează pe consimțământul tău, îl poți retrage oricând.

Scrie la [{email}](mailto:{email}) de la o adresă la care îți putem răspunde și spune-ne la ce cont se referă. Îți răspundem în termen de o lună.

Ne bucurăm să clarificăm direct orice întrebare despre datele tale. Ai, de asemenea, dreptul de a contacta autoritatea franceză pentru protecția datelor, [CNIL]({cnil}).

## Modificări

Această politică se modifică atunci când se modifică site-ul. Data din partea de sus a paginii indică momentul ultimei modificări.
