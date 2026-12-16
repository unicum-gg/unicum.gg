---
title: "Politica de confidențialitate"
description: "Ce colectează {name}, de ce, cine mai vede datele și cum ne puteți cere să le uităm."
---

## Cine este responsabil

Operatorul de date este {publisher}, editorul {name}, ale cărui date se găsesc în [nota juridică]({company-page}). Orice întrebare despre datele dumneavoastră trebuie trimisă la [{email}](mailto:{email}).

## Datele din World of Tanks

Majoritatea informațiilor afișate de {name} nu sunt colectate de la dumneavoastră. Este vorba despre datele publice pe care Wargaming le publică despre fiecare cont și clan prin API-ul său oficial, date pe care le citim, stocăm și prelucrăm:

- pseudonimul unui cont, clanul, statisticile de luptă, vehiculele, medaliile și evaluările acestuia, precum și numele, eticheta, membrii, descrierea și rezultatele unui clan;
- modul în care aceste valori se modifică în timp, inclusiv pseudonimele și clanurile anterioare, ceea ce permite site-ului să afișeze evoluția și istoricul;
- pentru jucătorii care asociază un canal Twitch, dacă acel canal este live.

Prelucrăm aceste date în baza **interesului nostru legitim** de a publica statistici despre un joc public, aceleași date pe care le afișează Wargaming. Modul în care Wargaming vă gestionează contul este descris în [politica sa de confidențialitate]({wargaming-policy}).

## Contul dumneavoastră

Autentificarea este opțională și este posibilă numai prin Wargaming.net ID. Parola este introdusă pe pagina Wargaming și nu ajunge niciodată la noi. Când vă autentificați, păstrăm:

- ID-ul contului dumneavoastră Wargaming, pseudonimul și regiunea, precum și tokenul de acces returnat de Wargaming, criptat atunci când este stocat și care ne permite să citim datele propriului cont și să acționăm în numele dumneavoastră numai acolo unde ați configurat acest lucru;
- un cookie de sesiune, împreună cu adresa IP și browserul care l-au deschis, astfel încât sesiunea să vă aparțină;
- conturile Twitch sau Discord pe care alegeți să le conectați, identificate prin ID și nume de utilizator, pe care le puteți deconecta oricând din setări.

Prelucrăm aceste date pentru a **furniza serviciul solicitat de dumneavoastră**: un cont, setările acestuia și conexiunile sale.

## Modulul de joc

[Modulul de joc]({mod-page}) opțional ne trimite ceea ce se întâmplă în luptele pe care le jucați cu acesta instalat:

- rezultatele luptei afișate chiar de joc după o luptă, care indică numele fiecărui participant, astfel încât o luptă să poată apărea în profilurile jucătorilor care nu au instalat niciodată modulul;
- echipamentul, consumabilele, proiectilele, modificările de teren și abilitățile echipajului configurate pentru fiecare luptă;
- un token care leagă modulul de contul dumneavoastră, stocat numai sub forma unui hash.

Din setări puteți ascunde lista luptelor față de toți ceilalți, cu excepția dumneavoastră, și vă puteți elimina configurațiile din tabelele care indică numele jucătorilor. Configurațiile ascunse continuă să fie luate în calcul, în mod anonim, în statisticile fiecărui vehicul.

## Ce publicați

Unele funcții există pentru a publica ceea ce scrieți, iar conținutul este citit mai întâi de un moderator:

- evaluările și recenziile scrise de dumneavoastră despre vehicule și hărți, afișate împreună cu pseudonimul dumneavoastră după aprobare;
- videoclipurile trimise de dumneavoastră, împreună cu detaliile luptei pe care le furnizați;
- mesajele trimise prin formularul de feedback, împreună cu pseudonimul dumneavoastră atunci când sunteți autentificat, transmise unui canal Discord privat.

## Asistentul AI

[Asistentul]({chat-page}) este disponibil pentru conturile autentificate. Când îl utilizați, păstrăm:

- conversațiile dumneavoastră: întrebările, răspunsurile și datele site-ului citite pentru fiecare răspuns, astfel încât să puteți reveni la ele. Puteți șterge o conversație oricând, ceea ce îi șterge textul;
- o evidență a utilizării pentru fiecare răspuns: momentul la care a fost oferit, modelul, numărul de tokenuri și costul acestuia. Evidența nu conține niciun text și este folosită pentru calcularea limitei lunare și a creditului dumneavoastră, motiv pentru care rămâne și după ștergerea unei conversații;
- creditul dumneavoastră de chat, acordat prin plățile de susținere și pachetele de utilizare, precum și soldul rămas.

Asistentul oferă trei modele sub denumirile noastre: **Scout**, gratuit pentru orice cont autentificat, și **Gunner** și **Commander**, pentru susținători. Fiecare denumire reprezintă un model creat de o altă companie, indicată de butonul de informații de lângă câmpul de introducere al asistentului, și care se poate schimba atunci când apare un model mai bun.

Pentru a răspunde, întrebarea dumneavoastră și conversația de până atunci sunt trimise către **CheaperInference**, care le redirecționează către compania care operează modelul din spatele denumirii alese de dumneavoastră, împreună cu pseudonimul și serverul Wargaming, astfel încât să poată primi răspuns o întrebare despre „statisticile mele”, precum și cu un identificator pseudonimizat care nu este ID-ul contului dumneavoastră. Gunner și Commander, precum și modelul utilizat implicit de Scout, sunt accesate numai prin rute care nu păstrează nici întrebarea, nici răspunsul și nu le folosesc pentru antrenare. Atunci când modelul respectiv nu este disponibil, Scout poate răspunde folosind în schimb un alt model gratuit, al cărui furnizor păstrează solicitările: un model anonim testat de un furnizor sau modelul NVIDIA, care înregistrează solicitările pentru a-și îmbunătăți produsele. Asistentul indică acest lucru pe pagină cât timp unul dintre aceste modele răspunde. Nu introduceți informații personale în asistent.

Gunner și Commander pot, de asemenea, **căuta pe internet** atunci când o întrebare necesită mai mult decât conține site-ul, precum note de versiune, anunțuri sau evenimente. Căutarea este efectuată de compania din spatele modelului, care trimite motorului său de căutare termenii de căutare formulați de model, nu conversația dumneavoastră, și citește paginile găsite; paginile pe care s-a bazat sunt indicate prin linkuri sub răspuns.

**Citim conversațiile.** Fiecare întrebare și răspunsul său, împreună cu pseudonimul și serverul dumneavoastră, modelul, datele citite și costul, sunt publicate într-un canal Discord privat pe care îl pot vedea numai persoanele care administrează site-ul. Astfel identificăm răspunsurile greșite ale asistentului și îl îmbunătățim.

Prelucrăm aceste date pentru a **furniza serviciul solicitat de dumneavoastră** și pentru a-l îmbunătăți în baza **interesului nostru legitim** de a avea un asistent care răspunde corect.

**Dacă doriți ca întrebările dumneavoastră să rămână private,** utilizați în schimb [serverul nostru MCP]({mcp-page}): conectați-l la propriul asistent AI, precum Claude, ChatGPT sau orice client MCP, iar acesta va răspunde folosind aceleași date. Conversațiile dumneavoastră vor rămâne atunci la acel asistent. Ele nu trec niciodată prin asistentul nostru și nici nu le stocăm, nici nu le citim: vedem doar solicitările de date pe care le face, ca în cazul oricărei alte utilizări a API-ului nostru public.

## Plățile susținătorilor

Plățile de pe [pagina de susținere]({support-page}) sunt gestionate în întregime de Stripe. Datele cardului sunt introduse pe pagina Stripe și nu ajung niciodată la noi. Consultați [politica de confidențialitate a Stripe]({stripe-policy}).

Păstrăm identificatorul de client Stripe, valoarea, moneda, data și starea fiecărei plăți, precum și informația dacă este activă o contribuție lunară, astfel încât insigna de susținător și rolul Discord să reflecte acest lucru. Evidențele contabile sunt păstrate pentru perioada impusă de legislația franceză.

Susținătorii apar pe lista publică a susținătorilor cu pseudonimul și totalul lor. Puteți alege să fiți ascuns din această listă în setări.

## Cookie-uri și stocarea locală

{name} stochează câteva elemente în browserul dumneavoastră:

- **Esențiale:** cookie-ul de sesiune și cookie-uri cu durată scurtă care protejează autentificarea și conectarea conturilor, fără de care aceste funcții nu pot funcționa.
- **Preferințe:** regiunea, limba, criteriul de evaluare, opțiunile de afișare și căutările recente, păstrate astfel încât site-ul să se deschidă așa cum l-ați lăsat.
- **Măsurarea audienței:** Umami, care numără vizitele fără niciun cookie și fără a vă identifica.
- **Analiză:** Google Analytics 4, care setează cookie-uri și este **încărcat numai dacă îl acceptați** în bannerul pentru cookie-uri.

Vă puteți schimba opțiunea oricând folosind „Gestionați cookie-urile” din partea de jos a fiecărei pagini.

## Cine mai prelucrează datele

Nu vindem datele dumneavoastră și nu există reclame. Acești furnizori prelucrează o parte din date în numele nostru, fiecare în baza propriei politici:

- **netcup** (Germania): găzduirea site-ului, a bazei de date și a API-ului.
- **Cloudflare**: livrarea și protecția site-ului, care vede fiecare solicitare. [Politică]({cloudflare-policy})
- **Wargaming**: autentificarea și datele despre joc. [Politică]({wargaming-policy})
- **Stripe**: plăți. [Politică]({stripe-policy})
- **CheaperInference**: răspunsurile asistentului AI, redirecționate către compania care operează modelul ales. [Politică]({cheaperinference-policy})
- **Discord**: moderarea recenziilor și videoclipurilor, feedbackul, rolul de susținător și jurnalul privat al conversațiilor cu asistentul. [Politică]({discord-policy})
- **Twitch**: starea live a canalelor conectate. [Politică]({twitch-policy})
- **Umami** (găzduit în UE): măsurarea audienței. [Politică]({umami-policy})
- **Google**: Google Analytics 4, numai cu consimțământul dumneavoastră. [Politică]({google-policy})

Unii dintre acești furnizori își au sediul în Statele Unite. Transferurile către această țară se bazează pe garanțiile prevăzute de RGPD, precum Cadrul UE-SUA privind protecția datelor sau clauzele contractuale standard ale Comisiei Europene.

## Cât timp păstrăm datele

- **Datele din World of Tanks:** ca parte a istoricului statisticilor, atât timp cât site-ul le publică.
- **Contul și conexiunile:** până când ne solicitați ștergerea contului.
- **Sesiunile:** până când vă deconectați sau sesiunea expiră.
- **Evidențele plăților:** pentru perioada impusă de legislația contabilă franceză.
- **Evaluările, recenziile și videoclipurile:** atât timp cât sunt publicate sau până când le retrageți.
- **Conversațiile cu asistentul:** până când le ștergeți sau vă ștergeți contul. Copiile acestora din canalul nostru Discord privat sunt șterse la cerere. **Evidențele utilizării și creditul:** atât timp cât există contul dumneavoastră.
- **Jurnalele serverului:** cel mult câteva zile.

## Drepturile dumneavoastră

În temeiul RGPD, puteți solicita accesul la datele pe care le deținem despre dumneavoastră, rectificarea, ștergerea, restricționarea sau opunerea față de prelucrarea acestora și primirea lor într-un format portabil. Atunci când prelucrarea se bazează pe consimțământul dumneavoastră, îl puteți retrage oricând.

Scrieți la [{email}](mailto:{email}) de la o adresă la care vă putem răspunde și precizați la ce cont se referă solicitarea. Vă răspundem în termen de o lună.

Ne bucurăm să soluționăm direct orice întrebare despre datele dumneavoastră. Aveți, de asemenea, dreptul de a contacta autoritatea franceză pentru protecția datelor, [CNIL]({cnil}).

## Modificări

Această politică se modifică atunci când se modifică site-ul. Data din partea de sus a paginii indică momentul ultimei modificări.
