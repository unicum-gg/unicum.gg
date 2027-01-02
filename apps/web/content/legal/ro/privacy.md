---
title: "Politica de confidențialitate"
description: "Ce colectează {name}, de ce, cine mai vede aceste date și cum ne poți cere să le uităm."
---

## Cine este responsabil

Operatorul datelor este {publisher}, editorul {name}, ale cărui date se găsesc în [nota juridică]({company-page}). Orice întrebare despre datele tale trebuie trimisă la [{email}](mailto:{email}).

## Datele din World of Tanks

Majoritatea informațiilor afișate de {name} nu sunt colectate de la tine. Sunt datele publice pe care Wargaming le publică despre fiecare cont și clan prin API-ul său oficial, pe care le citim, stocăm și prelucrăm:

- porecla unui cont, clanul, statisticile de luptă, vehiculele, medaliile și ratingurile sale, precum și numele, eticheta, membrii, descrierea și rezultatele unui clan;
- modul în care aceste cifre se schimbă în timp, inclusiv poreclele și clanurile anterioare, ceea ce permite site-ului să afișeze progresul și istoricul;
- pentru jucătorii care conectează un canal Twitch, dacă acel canal este live.

Prelucrăm aceste date în baza **interesului nostru legitim** de a publica statistici despre un joc public, aceleași cifre pe care le afișează Wargaming. Modul în care Wargaming îți gestionează contul este descris în [politica sa de confidențialitate]({wargaming-policy}).

Când un cont Wargaming este șters, îl ștergem și aici. Verificăm continuu fiecare cont pe care îl deținem în raport cu API-ul Wargaming și acționăm în baza cererilor de ștergere pe care Wargaming le transmite dezvoltatorilor API-ului său. Ștergerea unui cont elimină statisticile, istoricul, clasamentele și vehiculele sale și îl detașează de luptele, clanurile și turneele la care a participat, care își păstrează rezultatele fără a-l nominaliza. Copiile din backup-uri dispar pe măsură ce backup-urile sunt înlocuite.

## Contul tău

Autentificarea este opțională și este posibilă numai prin Wargaming.net ID. Parola este introdusă pe pagina proprie a Wargaming și nu ajunge niciodată la noi. Când te autentifici, păstrăm:

- ID-ul contului tău Wargaming, porecla și regiunea, precum și tokenul de acces returnat de Wargaming, care este criptat atunci când este stocat și ne permite să citim datele propriului tău cont și să acționăm în numele tău numai acolo unde ai configurat acest lucru;
- un cookie de sesiune, împreună cu adresa IP și browserul care l-au deschis, astfel încât sesiunea să rămână a ta;
- conturile Twitch sau Discord pe care alegi să le conectezi, identificate prin ID și nume de utilizator, pe care le poți deconecta oricând din setările tale.

Prelucrăm aceste date pentru a **furniza serviciul solicitat de tine**: un cont, setările acestuia și conexiunile sale.

## Modul de joc

[Modul de joc]({mod-page}) opțional ne trimite ce se întâmplă în luptele pe care le joci cu acesta instalat:

- rezultatele luptei afișate de joc după o luptă, care nominalizează fiecare participant, astfel încât o luptă să poată apărea pe profilurile jucătorilor care nu au instalat niciodată modul;
- echipamentul, consumabilele, obuzele, modificările de teren și abilitățile echipajului configurate pentru fiecare luptă;
- un token care leagă modul de contul tău, stocat doar sub formă de hash.

Din setările tale îți poți ascunde lista de lupte de toată lumea, cu excepția ta, și îți poți elimina configurațiile din tabelele care nominalizează jucătorii. Configurațiile ascunse sunt în continuare incluse, în mod anonim, în cifrele fiecărui vehicul.

## Ce publici

Unele funcții există pentru a publica ceea ce scrii, iar conținutul este citit mai întâi de un moderator:

- ratingurile și recenziile tale scrise despre vehicule și hărți, afișate cu porecla ta după aprobare;
- videoclipurile pe care le trimiți, împreună cu detaliile luptei pe care le furnizezi;
- mesajele trimise prin formularul de feedback, cu porecla ta atunci când ești autentificat, transmise unui canal Discord privat.

## Asistentul AI

[Asistentul]({chat-page}) este disponibil conturilor autentificate. Când îl folosești, păstrăm:

- conversațiile tale: întrebările tale, răspunsurile și datele site-ului pe care le-a citit fiecare răspuns, astfel încât să poți reveni la ele. Poți șterge o conversație oricând, ceea ce îi șterge textul;
- o evidență a utilizării pentru fiecare răspuns: momentul în care a fost oferit, modelul, numărul de tokenuri și costul acestuia. Nu conține niciun text și pe baza sa sunt calculate limita ta lunară și creditul tău, motiv pentru care rămâne atunci când o conversație este ștearsă;
- creditul tău de chat, acordat prin plățile tale de susținere și pachetele de utilizare, precum și creditul rămas.

Asistentul oferă trei modele sub propriile noastre denumiri: **Scout**, gratuit pentru orice cont autentificat, și **Gunner** și **Commander** pentru susținători. Fiecare denumire reprezintă un model realizat de o altă companie, indicată de butonul de informații de lângă câmpul de introducere al asistentului, și care se poate schimba când apare unul mai bun.

Pentru a răspunde, întrebarea ta și conversația de până atunci sunt trimise către **CheaperInference**, care le transmite companiei ce operează modelul din spatele denumirii alese de tine, împreună cu porecla și serverul tău Wargaming, astfel încât să poată răspunde la o întrebare despre „statisticile mele”, precum și cu un identificator pseudonim care nu este ID-ul contului tău. Gunner și Commander, precum și modelul folosit implicit de Scout, sunt accesate numai prin rute care nu păstrează nici întrebarea, nici răspunsul și nu se antrenează pe baza acestora. Când acel model nu este disponibil, Scout poate răspunde în schimb cu un alt model gratuit, al cărui furnizor păstrează cererile: un model anonim pe care un furnizor îl testează sau modelul NVIDIA, care le înregistrează pentru a-și îmbunătăți produsele. Asistentul indică acest lucru pe pagină cât timp unul dintre ele răspunde. Nu scrie informații personale în asistent.

Gunner și Commander pot și **căuta pe web** atunci când o întrebare necesită mai mult decât conține site-ul, de exemplu note de actualizare, anunțuri sau evenimente. Căutarea este efectuată de compania din spatele modelului, care trimite motorului său de căutare termenii de căutare formulați de model, nu conversația ta, și citește paginile găsite; paginile pe care s-a bazat sunt indicate prin linkuri sub răspuns.

**Citim conversațiile.** Fiecare întrebare și răspunsul acesteia, împreună cu porecla și serverul tău, modelul, datele citite și costul acestora, sunt publicate într-un canal Discord privat pe care îl pot vedea numai persoanele care operează site-ul. Astfel identificăm ce răspunsuri greșește asistentul și îl îmbunătățim.

Prelucrăm aceste date pentru a **furniza serviciul solicitat de tine** și pentru a-l îmbunătăți în baza **interesului nostru legitim** de a oferi un asistent care răspunde corect.

**Dacă vrei ca întrebările tale să rămână private,** folosește în schimb [serverul nostru MCP]({mcp-page}): conectează-l la propriul asistent AI, precum Claude, ChatGPT sau orice client MCP, iar acesta va răspunde folosind aceleași date. Conversațiile tale rămân atunci la acel asistent. Ele nu trec niciodată prin asistentul nostru, iar noi nu le stocăm și nu le citim: vedem doar cererile de date pe care le face, ca în cazul oricărei alte utilizări a API-ului nostru public.

## Plățile susținătorilor

Plățile de pe [pagina de susținere]({support-page}) sunt gestionate în întregime de Stripe. Datele cardului sunt introduse pe pagina Stripe și nu ajung niciodată la noi. Consultă [politica de confidențialitate a Stripe]({stripe-policy}).

Păstrăm identificatorul clientului tău Stripe, suma, moneda, data și starea fiecărei plăți, precum și dacă este activă o contribuție lunară, astfel încât insigna de susținător și rolul Discord să reflecte acest lucru. Evidențele contabile sunt păstrate pentru perioada impusă de legislația franceză.

Susținătorii apar pe lista publică a susținătorilor cu porecla și totalul lor. Poți alege să fii ascuns de pe aceasta din setările tale.

## Cookie-uri și stocarea locală

{name} stochează câteva lucruri în browserul tău:

- **Esențiale:** cookie-ul de sesiune și cookie-uri cu durată scurtă care protejează autentificarea și conexiunile contului, fără de care aceste funcții nu pot funcționa.
- **Preferințe:** regiunea, limba, metrica de rating, opțiunile de afișare și căutările recente, păstrate pentru ca site-ul să se deschidă așa cum l-ai lăsat.
- **Măsurarea audienței:** Umami, care numără vizitele fără niciun cookie și fără să te identifice.
- **Analiză:** Google Analytics 4, care setează cookie-uri și este **încărcat numai dacă îl accepți** în bannerul pentru cookie-uri.

Îți poți schimba opțiunea oricând folosind „Gestionarea cookie-urilor” din partea de jos a fiecărei pagini.

## Cine mai prelucrează aceste date

Nu vindem datele tale și nu există reclame. Acești furnizori prelucrează o parte dintre date în numele nostru, fiecare conform propriei politici:

- **netcup** (Germania): găzduirea site-ului, a bazei de date și a API-ului.
- **Cloudflare**: livrarea și protecția site-ului, care vede fiecare cerere. [Politică]({cloudflare-policy})
- **Wargaming**: autentificarea și datele despre joc. [Politică]({wargaming-policy})
- **Stripe**: plățile. [Politică]({stripe-policy})
- **CheaperInference**: răspunsurile asistentului AI, direcționate către compania care operează modelul ales. [Politică]({cheaperinference-policy})
- **Discord**: moderarea recenziilor și videoclipurilor, feedbackul, rolul susținătorului și jurnalul privat al conversațiilor cu asistentul. [Politică]({discord-policy})
- **Twitch**: starea live a canalelor conectate. [Politică]({twitch-policy})
- **Umami** (găzduit în UE): măsurarea audienței. [Politică]({umami-policy})
- **Google**: Google Analytics 4, numai cu consimțământul tău. [Politică]({google-policy})

Unii dintre acești furnizori au sediul în Statele Unite. Transferurile acolo se bazează pe garanțiile prevăzute de RGPD, precum Cadrul UE-SUA privind confidențialitatea datelor sau clauzele contractuale standard ale Comisiei Europene.

## Cât timp păstrăm datele

- **Datele din World of Tanks:** ca parte a istoricului statisticilor, atât timp cât site-ul le publică și până când contul este șters la Wargaming.
- **Contul și conexiunile:** până când ne ceri să îți ștergem contul.
- **Sesiunile:** până când te deconectezi sau sesiunea expiră.
- **Evidențele plăților:** pentru perioada impusă de legislația contabilă franceză.
- **Ratingurile, recenziile și videoclipurile:** atât timp cât sunt publicate sau până când le retragi.
- **Conversațiile cu asistentul:** până când le ștergi sau îți ștergi contul. Copiile lor din canalul nostru Discord privat sunt șterse la cerere. **Evidențele utilizării și creditul:** atât timp cât există contul tău.
- **Jurnalele serverului:** cel mult câteva zile.

## Drepturile tale

În temeiul RGPD, poți solicita accesul la datele pe care le deținem despre tine, rectificarea, ștergerea sau restricționarea prelucrării acestora ori te poți opune prelucrării lor și poți primi datele într-un format portabil. Atunci când prelucrarea se bazează pe consimțământul tău, îl poți retrage oricând.

Pentru a-ți elimina profilul de pe {name}, nu trebuie să ne scrii: după autentificare, deschide Settings, apoi Privacy și elimină-l singur. Profilul este șters imediat, contul tău World of Tanks nu este afectat și îl poți afișa din nou oricând, cu un istoric care începe de la zero.

Scrie la [{email}](mailto:{email}) de la o adresă la care îți putem răspunde și spune-ne la ce cont se referă. Răspundem în termen de o lună.

Ne bucurăm să clarificăm direct orice întrebare despre datele tale. Ai și dreptul de a contacta autoritatea franceză pentru protecția datelor, [CNIL]({cnil}).

## Modificări

Această politică se modifică atunci când se modifică site-ul. Data din partea de sus a paginii indică momentul ultimei modificări.
