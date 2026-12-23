/**
 * Configurazione principale di Mappa dei Souvenir.
 *
 * Puoi configurare qui gli URL del tuo Google Foglio (sorgente CSV live
 * e link facoltativo per aprirlo direttamente dalla vista Lista).
 *
 * Come ottenere l'URL CSV pubblico da Google Fogli:
 *   1. Apri il foglio su Google Drive e vai sulla scheda "Souvenir".
 *   2. File -> Condividi -> Pubblica sul web.
 *   3. Scegli la scheda "Souvenir" e il formato "Valori separati da virgola (.csv)".
 *   4. Copia il link generato e incollalo in GOOGLE_SHEET_CSV_URL.
 */
window.APP_CONFIG = {
  // URL CSV pubblico del Google Foglio (lascia vuoto per usare data/souvenir_compilato.csv)
  GOOGLE_SHEET_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ5vt_5pca8w1l63T6WzoiUXrp-MS7966NThSr-iVokezLY7L5RASMjleNrklbDKkwiWByK7CI8VdfH/pub?gid=2102149028&single=true&output=csv",

  // URL normale del Google Foglio per aprirlo/consultarlo direttamente (es. https://docs.google.com/spreadsheets/d/...)
  GOOGLE_SHEET_VIEW_URL: "",

  // Percorso del file CSV locale di backup/default
  LOCAL_CSV_PATH: "data/souvenir_compilato.csv",

  // Tema predefinito al primo avvio: "dark" oppure "light"
  DEFAULT_THEME: "dark",

  // Titolo app
  APP_TITLE: "Mappa dei Souvenir",
};
