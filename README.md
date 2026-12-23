# Mappa dei Souvenir

Web app statica e responsiva per esplorare una collezione di **calamite** e **palle di Natale** su una mappa interattiva e in un catalogo completo ordinabile. È progettata per funzionare senza server backend, aggiornarsi live dal tuo **Google Foglio** ed essere pubblicata gratis su **GitHub Pages** (comoda anche da smartphone).

🗺️ **[Apri la Mappa dei Souvenir](https://vice19.github.io/souvenir-map/)**

---

## Funzionalità principali

- **Mappa OpenStreetMap senza API key**: utilizza i tile gratuiti di `tile.openstreetmap.org` con **clustering automatico** (`Leaflet.markercluster`) e popup dettagliati con link rapido a Google Maps.
- **Tema chiaro / scuro istantaneo**: il pulsante `☀️` / `🌙` in alto a destra cambia l'intera interfaccia e applica un filtro CSS scuro alla mappa senza ricaricare i tile (la preferenza resta salvata nel browser).
- **Icone caratteristiche per ogni luogo**: ogni pin mostra l'emoji rappresentativa del posto (es. 🌋 Etna, 🍕 Napoli, 🗼 Pisa, 🏎️ Imola/Maranello, 🍷 Barolo/Montalcino, 🍎 MondoMelinda, 📚 Livraria Lello, 🎼 Casa natale di Mozart, 🏰 castelli, ⛪ santuari, ⛵ laghi, 🏝️ isole…).
  - **Bordo azzurro**: solo Calamita
  - **Bordo rosso**: solo Palla di Natale
  - **Bordo oro + azzurro con `🎄`**: sia Calamita sia Palla di Natale
  - **Badge numerico in alto a destra**: indica quanti souvenir appartengono a quel luogo (se > 1)
- **Ricerca e filtri sincronizzati**: barra di ricerca (luogo, descrizione, provincia, regione, stato, tema), chip rapidi (`Tutti`, `Calamite`, `Palle`, `Entrambi`) e menu a tendina per **Stato**, **Regione** e **Tema/Icona**, condivisi tra **Mappa** e **Lista**.
- **Vista Lista / Catalogo**: tabella ordinabile su tutte le colonne con pulsante **Vedi** per volare subito sul pin corrispondente, **Esporta CSV** dei risultati filtrati e pulsante **Apri Google Fogli** (se `GOOGLE_SHEET_VIEW_URL` è impostato in `config.js`).
- **Statistiche interattive**: modale con KPI principali, griglia delle **20 regioni italiane** (clicca una regione visitata per filtrarla sulla mappa), classifica dei **Paesi** e dei **luoghi con più souvenir**.
- **Oggetti senza luogo**: i ricordi non geografici (con `Lat` e `Lon` vuote o `-`) vengono raccolti nella sezione dedicata **Senza luogo** in fondo alla sidebar e restano consultabili anche nella Lista.
- **Aggiornamento live (`🔄`)**: ricarica i dati dal CSV pubblicato di Google Fogli saltando la cache del browser.

---

## Struttura del progetto

| File | Ruolo |
| --- | --- |
| `index.html` | Struttura della pagina (topbar, vista Mappa, vista Lista, modale Statistiche, toast e riferimenti CDN con query `?v=` anti-cache). |
| `styles.css` | Stili completi per tema scuro e chiaro (`[data-theme]`), filtro dark-mode per OpenStreetMap, pin circolari, cluster, popup, modali e layout mobile. |
| `config.js` | Unica fonte di configurazione: URL CSV pubblico di Google Fogli, URL opzionale per aprire il foglio, percorso CSV locale di backup, tema predefinito e titolo. |
| `icons.js` | Motore icone caratteristiche (`EXACT_PLACE_ICONS` con 232 luoghi mappati + regole per parole chiave + gestione override manuale da colonna `Icona`). |
| `app.js` | Logica dell'app: caricamento CSV, parsing virgola decimale italiana, aggregazione per luogo, mappa Leaflet, clustering, filtri, tabella ordinabile, esportazione CSV e statistiche. |
| `data/souvenir_compilato.csv` | Copia statica di backup/fallback del dataset (usata automaticamente se Google Fogli non è configurato o non è raggiungibile). |

**Dipendenze caricate da CDN (nessun build step richiesto):**
- [Leaflet 1.9.4](https://leafletjs.com/)
- [Leaflet.markercluster 1.5.3](https://github.com/Leaflet/Leaflet.markercluster)
- [PapaParse 5.4.1](https://www.papaparse.com/)
- Font Google (`Plus Jakarta Sans` e `Inter`)

---

## Come funziona

### 1. Schema del Google Foglio (`A:I`)

La web app legge le colonne **per nome** (ignorando maiuscole e spazi superflui):

| Col. | Intestazione | Obbligatoria | Note |
| :---: | --- | :---: | --- |
| `A` | `Luogo` | Sì | Nome del luogo o città. Più righe con lo stesso `Luogo` (case-insensitive) vengono raggruppate in un unico pin. |
| `B` | `Categoria` | Sì | `Calamita` oppure `Palla di Natale`. |
| `C` | `Descrizione` | No | Breve descrizione (usata nel popup, nella lista e nella ricerca). |
| `D` | `Provincia` | No | Usata nel sottotitolo del popup e nella tabella. |
| `E` | `Regione` | No | Usata per filtri e statistiche delle regioni italiane. |
| `F` | `Stato` | No | Usato per filtri e classifiche per Paese. |
| `G` | `Lat` | Per la mappa | Latitudine (supporta sia virgola italiana `45,4642` sia punto `45.4642`). Lascia vuota o `-` per gli oggetti *Senza luogo*. |
| `H` | `Lon` | Per la mappa | Longitudine (virgola o punto). Lascia vuota o `-` per gli oggetti *Senza luogo*. |
| `I` | `Icona` | No | Emoji personalizzata per forzare l'icona di quel luogo (es. `🍕`, `🏔️`, `🏰`). |

> **Importante:** tieni `Icona` come **ultima colonna (`I`, dopo `Lon`)**, così le colonne `A:H` restano invariate e l'eventuale script Google Apps Script (`compilaGeodati`) continua a funzionare senza modifiche.

### 2. Flusso di caricamento dati

1. All'avvio `app.js` legge `GOOGLE_SHEET_CSV_URL` da `config.js`.
2. Se l'URL è presente e risponde correttamente, la web app mostra il badge verde **`Google Fogli live`** in alto a destra.
3. Se Google Fogli non è configurato o non è raggiungibile, l'app ripiega automaticamente su `data/souvenir_compilato.csv` mostrando **`Dataset locale`**.
4. PapaParse analizza il CSV, normalizza i numeri con virgola decimale e separa gli oggetti senza coordinate (`nonGeoItems`) dai luoghi geolocalizzati.
5. I luoghi con lo stesso nome vengono aggregati in un unico marker: nel popup trovi l'elenco di tutte le calamite del posto e l'eventuale badge `Palla di Natale`.

### 3. Priorità di scelta dell'icona (`icons.js`)

Per ogni luogo l'app determina prima la categoria/tema di base e poi l'emoji da mostrare:

1. **Colonna `Icona` nel Google Foglio** *(se compilata, anche su una sola riga di una città con più souvenir)* — sovrascrive l'emoji mantenendo però il tema e l'etichetta automatica del luogo per i filtri.
2. **Dizionario esatto `EXACT_PLACE_ICONS`** in `icons.js` — copre i 232 luoghi della collezione.
3. **Regole per parole chiave** su `Luogo` + `Descrizione` (utile per i nuovi inserimenti futuri, es. `castello` → 🏰, `lago` → ⛵, `santuario` → ⛪, `vino` → 🍷).
4. **Fallback per categoria** (`🎄` se solo Palla di Natale, `📍` altrimenti).

---

## Aggiungere nuovi souvenir o cambiare icone

Una volta pubblicato il foglio **una sola volta** su Google Drive, non dovrai più ripetere la pubblicazione né modificare i file su GitHub:

1. Aggiungi una nuova riga nella scheda `Souvenir` del Google Foglio (`Luogo`, `Categoria`, `Descrizione`).
2. Compila `Provincia`, `Regione`, `Stato`, `Lat` e `Lon` (a mano oppure lanciando il menu **Souvenir → Compila coordinate mancanti** di Apps Script).
3. *(Opzionale)* Scrivi un'emoji nella colonna `I` (`Icona`) se vuoi personalizzare il pin.
4. Attendi l'aggiornamento della cache di Google (in genere 1–5 minuti), poi ricarica la web app o clicca il pulsante **`🔄`** in alto a destra.

Per rendere invece definitiva un'icona nel codice (o aggiungere nuove parole chiave), puoi modificare direttamente `icons.js`.

---

## Configurazione (`config.js`)

```javascript
window.APP_CONFIG = {
  GOOGLE_SHEET_CSV_URL: "https://docs.google.com/spreadsheets/d/e/.../pub?output=csv",
  GOOGLE_SHEET_VIEW_URL: "", // opzionale: abilita il tasto "Apri Google Fogli" nella vista Lista
  LOCAL_CSV_PATH: "data/souvenir_compilato.csv",
  DEFAULT_THEME: "dark",     // "dark" oppure "light"
  APP_TITLE: "Mappa dei Souvenir",
};
```

**Come ottenere `GOOGLE_SHEET_CSV_URL` (procedura una tantum):**
1. Apri il Google Foglio su Drive e seleziona la scheda **Souvenir**.
2. Vai su **File → Condividi → Pubblica sul web**.
3. Scegli la scheda **Souvenir** e il formato **Valori separati da virgola (.csv)**.
4. Verifica che sia attiva la spunta **"Ripubblica automaticamente quando vengono apportate modifiche"**.
5. Copia il link generato e incollalo in `GOOGLE_SHEET_CSV_URL` dentro `config.js`.

---

## Avvio in locale

Non aprire `index.html` con doppio clic (`file://`), perché il browser blocca la lettura dei CSV locali tramite `fetch()`. Avvia un piccolo server HTTP nella cartella del progetto:

```powershell
python -m http.server 8000
```

Poi apri nel browser: `http://localhost:8000`

*(Se modifichi `styles.css`, `config.js`, `icons.js` o `app.js`, aggiorna il numero `?v=` in `index.html` oppure premi `Ctrl+F5` per evitare la cache del browser.)*

---

## Pubblicare gratis su GitHub Pages

### Metodo rapido dal browser
1. Crea un nuovo repository **Public** su [github.com](https://github.com) (es. `mappa-souvenir`).
2. Clicca **uploading an existing file** e trascina tutti i file del progetto insieme alla cartella `data/` (`index.html`, `styles.css`, `app.js`, `config.js`, `icons.js`, `README.md`, `data/souvenir_compilato.csv`).
3. Conferma con **Commit changes**.
4. Vai su **Settings → Pages**: sotto **Build and deployment** scegli **Source: Deploy from a branch**, **Branch: `main`**, cartella **`/ (root)`** e clicca **Save**.
5. Dopo 1–2 minuti la web app sarà online all'indirizzo:
   `https://<tuo-username>.github.io/mappa-souvenir/`

### Metodo con Git da terminale
```powershell
git init
git add .
git commit -m "Prima versione Mappa dei Souvenir"
git branch -M main
git remote add origin https://github.com/<tuo-username>/mappa-souvenir.git
git push -u origin main
```
Poi attiva **Settings → Pages** come descritto sopra.

### Aggiungerla come app su smartphone
- **Android (Chrome):** apri il link `github.io` → menu `⋮` → **Aggiungi a schermata Home**.
- **iPhone (Safari):** apri il link `github.io` → icona **Condividi** → **Aggiungi alla schermata Home**.
