# 🧭 Phrasal Hero: seguiment del projecte

> Quadern de bitàcola de l'Oscar i de Claude: on som, què s'ha decidit i què ve ara.
> Opencode escriu el seu propi informe tècnic a `docs/ESTAT.md`. Aquest document és la visió general.
> **Última actualització: 30/11/2026**

---

## 👥 Com treballem

- **Oscar:** decideix i passa els encàrrecs a opencode.
- **Claude Code:** fa el pla (`docs/PLA.md`), les dades (`contingut/*.json`, generades amb
  `tools/*.py`) i revisa cada fase d'opencode.
- **Opencode** (model gratuït): programa una fase o subfase cada vegada, seguint
  `AGENTS.md` i `docs/PLA.md`.
- **Cicle:** Claude prepara el text → l'Oscar l'enganxa a opencode (en una **conversa nova**
  a cada fase) → opencode programa i actualitza `docs/ESTAT.md` → l'Oscar enganxa el resum
  d'opencode a Claude → Claude revisa el codi i prepara el text següent.
- Opencode s'executa a `/mnt/disco/Iespai`, com Claude.

## ✅ Decisions preses

| Tema | Decisió |
|---|---|
| Nom | **Phrasal Hero** 🦸 |
| URL | `iespai.com/phrasalverbs/` (carpeta `www/phrasalverbs/`) |
| Públic | 2n de Batxillerat, preparació de la PAU d'anglès. Primer el mòbil |
| Idioma | Interfície en **català** |
| Estil | Arcade neó dels 80, **emojis a tope** |
| Rànquing | **Compartit** (PHP + SQLite), anònim, estil recreativa: inicials A-Z, màx. 5 lletres. Sense registre ni IP |
| Progrés | `localStorage` (clau `phrasalhero:v1`) |
| Tecnologia | HTML/CSS/JS vanilla (mòduls ES), sense frameworks ni build |
| Fonts | Allotjades a `fonts/` (no Google Fonts, per privacitat dels menors i per l'ús offline) |
| Analítica | GA4 `G-KJNSZ0HZ9C` **sense galetes**, només a producció (`js/analitica.js`, decidit el 2026-11-25) |
| Partida a mitges | No es desa (arcade). La sessió de repàs a mitges sí |
| Mons (30/11) | L'app té 3 mons: 🦸 Phrasals · 🔁 Irregulars · 🔗 Connectors, triats amb un selector a l'Inici. Cada món: targetes, joc, diccionari i rànquing propi |
| Irregulars | ~120 verbs, 3 formes (infinitiu, passat, participi). Minijocs: tria, escriu, completa i parelles |
| Fases petites (30/11) | Cada fase: 1 objectiu, 1–3 fitxers, tests propis. opencode fa les senzilles; Claude les 🔒 (estat, arquitectura, API, dades) |

## 📦 Dades (fetes per Claude, NO les toca opencode)

- `contingut/phrasals.json`: **161 phrasal verbs**. Camps afegits durant les revisions:
  - `exempleMarcat`: el phrasal marcat amb `**` (també quan està separat: *drop me off*).
  - `similars`: phrasals amb un significat gairebé igual, que no poden sortir com a distractors.
  - `particulesProhibides`: partícules prohibides com a distractor del minijoc B, incloent-hi
    phrasals reals de l'anglès que no són a les dades (*get off*, *come away*...).
- `contingut/connectors.json`: **74 connectors** amb funció, estructura, registre, nota,
  equivalents i distractors revisats a mà.
- Es regeneren amb `python3 -I tools/gen_phrasals.py contingut/phrasals.json` (i igual amb
  `gen_connectors.py`). **Mai no s'editen els JSON a mà.**
- ⚠️ Cada vegada que es regenera un JSON, cal pujar `VERSIO_DADES` a `js/dades.js` (per la
  memòria cau d'Aruba).

## 🗺️ Fases

| Fase | Contingut | Estat |
|---|---|---|
| 1 | Esquelet + Repassar (targetes, Leitner, filtres, progrés) | ✅ Feta i revisada |
| 2A | Motor de la partida + minijoc A (Què vol dir?) | ✅ Feta, corregida i revisada |
| 2B | Minijoc B (Completa la frase) | ✅ Feta i revisada (amb `particulesProhibides`) |
| 2C | Minijoc C (Substitueix) + barreja + dificultat + 30 % caixa 1 | ✅ Feta, revisada i provada al mòbil (commit `9cc360e`) |
| 2D | Game Over complet, progrés, so i vibració | ✅ Feta, revisada i provada al mòbil (commit `020c826`) |
| 3A | API del rànquing (`api/ranking.php` + SQLite) i filtre de paraulotes | ✅ Feta i revisada, provada a Apache del Pi (commit `c4aa469`) |
| 3B | Pantalles Inicials i Rànquing, token a cada partida, mode sense connexió | ✅ Feta, corregida, revisada i provada al mòbil (commit `5adca30`) |
| 4A | Ronda bonus ⚡ Parelles (minijoc D) | ✅ Feta, corregida, revisada i provada al mòbil (commit `b285e87`) |
| **4B** | Poliment: frases i emojis aleatoris al joc, "+N" volant, confeti en pujar multiplicador | ✅ Feta, revisada i provada al mòbil (commit `103eed4`) |
| **5** | PWA (manifest, service worker, icones) | ✅ Feta, revisada i provada al mòbil (commit `e12e6ff`) |
| **6** | Script `deploy-phrasalverbs.sh` (el desplegament el fa l'Oscar) | ✅ Feta i **desplegada** el 2026-11-25 (26 fitxers, 6/6 comprovacions HTTP OK); provada al mòbil a producció |
| **7** | Diccionari 📖: cerca ca/en, filtres, fitxa, ⭐, 🔊 pronunciació, 🔗 semblants, "Repassa aquests" | ✅ Feta, revisada, provada al mòbil i desplegada (2026-11-25) |
| 8.1 🔒 | Progrés per món (`MONS`, `vistaMon`, `canviaMon`) a `js/progres.js` + `tests/fase8.test.mjs` | ✅ Feta per Claude (2026-11-30), 195 tests OK |
| 8.3 | `js/mons.js`: descriptor del món phrasals | ✅ Feta per opencode (`opencode run`, deepseek-v4.1-flash-free), revisada per Claude, 204 tests OK |
| 8.4 | `repas.js` + `filtres.js` reben el món (`targeta-pregunta` a index.html) | ✅ opencode, revisada (209 tests) |
| 8.5 | `diccionari.js` rep el món (`cercaEntrades`, `semblantsDe`) | ✅ opencode, revisada (213 tests) |
| 8.6 | `joc.js` rep generadors, etiquetes, parelles i títol del món | ✅ opencode, revisada (216 tests) |
| 8.7 | `api/ranking.php`: columna `mon` (migració sense perdre puntuacions), token lligat al món, `top` per món | ✅ opencode, revisada + retoc de Claude (migració simultània), 221 tests |
| 8.8 | `ranking.js` (inici/top amb `mon`) i analítica (`fixaMon`, paràmetre `mon`) | ✅ opencode, revisada (224 tests) |
| 8.9 | Selector de mons a l'Inici; l'app arrenca amb el món desat (canviar = desar + `location.reload()`) | ✅ opencode, revisada (229 tests) |
| 8.10 | `?v=19`, memòria cau `phrasalhero-v19`, `js/mons.js` al SW, `paraulotes.js?v=12` corregit | ✅ opencode, revisada; Claude arregla un test intermitent de 3A (229 tests) |
| 9.1 🔒 | Dades: `tools/gen_irregulars.py` → `contingut/irregulars.json` (120 verbs: 59/50/11) | ✅ Claude (`6af6788`) |
| 9.2 | Descriptor del món irregulars (targeta, filtres per patró, cerca) | ✅ opencode (`a48ebb5`) |
| 9.3 | Diccionari: comptador, exemple del participi, consells (`pintaNota`) | ✅ Claude (`6e36b1e`): quota d'opencode esgotada |
| 9.4–9.8 | Minijocs: 🎯 Tria, 🧩 Completa, ✍️ Escriu-la (5 s de marge), ⚡ Parelles | ✅ Claude (`48565b9`) |
| 9.9 | Món obert, textos per món (diccionari, Progrés per patró), `?v=20`, SW, README | ✅ Claude (`5949c31`), desplegat 2026-11-30 20:40 |
| 10.1–10.2 | Descriptor dels connectors (targeta, filtres per funció/registre/nivell, cerca, semblants per equivalents, consells) | ✅ Claude |
| 10.3–10.6 | Minijocs: 🧭 Quina funció té?, 🧩 Completa (majúscula a l'inici), 🔁 Substitueix, ⚡ Parelles | ✅ Claude |
| 10.7 | Món obert, `?v=21`, SW, README | ✅ Claude (`34b172e`) |
| — | Senyera dibuixada amb CSS davant de la traducció (abans 🇦🇩), `?v=22` | ✅ Claude (`3f9999d`), desplegat 2026-11-30 20:49 |
| Futur | Codi de classe al rànquing, mode examen | ⬜ |

## 🔍 Errors trobats a les revisions (perquè no tornin)

- Ressaltat de l'exemple fet amb regex → marcava paraules equivocades. **Solució:** `exempleMarcat`.
- Imports JS sense `?v=` → la memòria cau d'Aruba podia barrejar versions. **Norma a AGENTS.md.**
- Distractors amb significat gairebé igual (*carry on* / *keep on*). **Solució:** `similars`.
- El rellotge perdia temps en cada pausa i, amb respostes ràpides, **no baixava mai**. Corregit:
  tick de 250 ms i descompte en pausar.
- Partícules que formen altres phrasals reals (*I get off at seven*). **Solució:**
  `particulesProhibides`.
- Opencode va intentar fer *brainstorming* (skill superpowers). **Norma a AGENTS.md:** el pla ja
  és el disseny aprovat.
- Tests a `/tmp` (es perden en reiniciar) → ara són a `tests/`.
- El joc rebia `estat.leitner` un sol cop; en esborrar el progrés feia servir l'objecte vell.
  **Solució:** `leitner: () => estat.leitner`. Qualsevol dada d'`estat` que el joc necessiti,
  llegir-la en el moment (mai guardar-ne una còpia en iniciar).
- El so es despertava amb `pointerdown`, que al mòbil no compta com a gest d'usuari (iPhone mut).
  **Solució:** `pointerup`/`touchend`/`click`/`keydown`.
- `acaba()` sense protecció contra una doble crida (doble registre de la partida). Ara és idempotent.
- API: un `SELECT` de PDO obert (sense `closeCursor()`) bloquejava SQLite i el doble enviament
  donava `database is locked`. **Norma:** tancar les lectures abans d'escriure, `BEGIN IMMEDIATE` i
  comprovar `rowCount()`.
- Rànquing (3B): la fila pròpia es ressaltava comparant inicials → si unes inicials surten
  diverses vegades, parpellegen totes. **Solució:** ressaltar per posició (`posicioSetmana` /
  `posicioSempre` que torna el servidor), mai pel text.
- Missatges que es queden enganxats d'una visita a l'altra ("🏆 Ets el número N", avís 📡 del
  Game Over). **Norma:** cada missatge puntual s'esborra quan es torna a mostrar la pantalla o
  comença una partida nova.
- Respostes de xarxa que arriben desordenades (pestanya setmana/sempre clicada ràpid).
  **Norma:** comptador de crida i descartar respostes velles, com ja fa el token del joc.
- Parelles (4A): una parella errònia desactivava els dos botons → el significat bloquejat ja no
  es podia fer servir i l'error en provocava d'altres. **Norma:** en un error només es desfà la
  selecció; només les parelles correctes queden desactivades.
- Camins duplicats (encert / error) que fan el mateix: el de l'error no comprovava la ronda bonus.
  **Norma:** un sol punt de pas a la pregunta següent (`continuaDespresPregunta`).

- Opencode amb la quota gratuïta esgotada (30/11, a la 9.3): **no falla, es penja** després de la
  capçalera `> build · <model>`. Passa amb tots els models free (deepseek, mimo, big-pickle).
  **Com detectar-ho:** `~/.local/share/opencode/log/opencode.log` diu "Free usage limit reached".
- `pkill -f "<patró>"` també mata la mateixa ordre de shell que el conté. **Norma:** buscar el PID
  amb `ps` i fer `kill <pid>`.
- Aruba (30/11): després de publicar, `/phrasalverbs/` (la carpeta) va continuar servint
  l'`index.html` vell (`x-aruba-cache: HIT`) mentre `index.html` i els JS ja eren nous; HTML vell +
  JS nou petava pel selector de mons. **Solució:** `app.js` comprova cada element abans de fer-lo
  servir (`ed47bc6`). Pendent de decidir: `.htaccess` amb `Cache-Control: no-cache` per a
  `index.html`, com a `/webs` i `/volei`.

- Icones (5): Pillow no llegeix `.woff2` i va caure a la font per defecte → "P" blanca i deformada.
  **Solució (Claude):** la "P" es dibuixa en pixel-art amb rectangles a `tools/gen_icones.py`.

- Diccionari (7): el menú de l'Inici amb 4 botons es va posar en 4 columnes també al mòbil (no hi
  cabien). **Correcció (Claude):** 2×2 al mòbil i 4 en fila a partir de 600 px. També: un
  `return` dins d'un `catch` podia deixar el diccionari sense iniciar; la veu ara tria `en-GB` i,
  si no n'hi ha, qualsevol `en-*`; el missatge de "cap resultat" ja diu "Prova-ho en anglès o en català".

## 🧪 Com provar

- Tests: des de `www/phrasalverbs/`, `node --experimental-default-type=module --test tests/*.test.mjs`
- Servidor local: `php -S 0.0.0.0:8081 -t /mnt/disco/Iespai/www/phrasalverbs`
  (el port 8080 està ocupat per un altre servei del Pi).
- Al mòbil (a casa): `http://192.168.0.134:8081/`
- Des de fora: **https://pi.iespai.com/phrasalverbs/** (àlies d'Apache al Pi, serveix directament
  `www/phrasalverbs`; afegit el 2026-11-25). Ara també es veuen `docs/`, `tests/` i `AGENTS.md`:
  no s'han de pujar a producció.
- Opencode no pot fer proves de navegador al Pi. **Les proves visuals les fa l'Oscar.**

## ⏭️ Pas següent

**Fet el 2026-11-30:** blocs 8, 9 i 10 desplegats (els tres mons oberts, `?v=22`), push a GitHub,
README reorganitzat per mons (`792b9a9`).
- Post del blog **publicat**: https://www.iespai.com/2026/11/30/phrasal-hero-joc-phrasal-verbs-pau/
  (id 3376; imatge destacada nova amb els tres mons, `phrasal-hero-tres-mons.png`).
- Carrusel de 5 diapositives (`docs/posts/2026-11-phrasal-hero/carrusel/` al repo d'Iespai)
  enviat amb Publora a Instagram (`6b0dd6280f883e6c3eea4444`) i LinkedIn
  (`6b0dd62b0f883e6c3eea44ee`).

Pendent:
1. `.htaccess` sense memòria cau per a `index.html`, `sw.js` i el manifest (vegeu errors trobats).
2. Futur: codi de classe al rànquing, mode examen.

## 📌 Pendents fora del codi

- Enllaçar Phrasal Hero des d'algun lloc d'iespai.com (el post ja és publicat).
- El projecte és al repo d'Iespai (des del commit `0fd6955`). Decidir si més endavant va a un
  repo propi (com Sender).
