/**
 * Motore di icone caratteristiche per Mappa dei Souvenir.
 *
 * Ordine di priorità per ogni luogo:
 *   1. Colonna opzionale "Icona" nel CSV / Google Foglio (emoji inserita a mano)
 *   2. Dizionario esatto EXACT_PLACE_ICONS (mappa dedicata ai 232 luoghi della collezione)
 *   3. Regole intelligenti per parole chiave su Luogo + Descrizione (utile per nuovi inserimenti)
 *   4. Fallback predefinito in base alla categoria (Calamita o Palla di Natale)
 */
(function () {
  const THEMES = {
    iconici: { id: "iconici", label: "Luoghi Iconici", emoji: "🏛️", color: "#f59e0b" },
    borghi: { id: "borghi", label: "Città e Borghi", emoji: "🏘️", color: "#8b5cf6" },
    mare: { id: "mare", label: "Mare e Isole", emoji: "🏝️", color: "#06b6d4" },
    montagna: { id: "montagna", label: "Montagna", emoji: "🏔️", color: "#10b981" },
    laghi: { id: "laghi", label: "Laghi", emoji: "⛵", color: "#0ea5e9" },
    castelli: { id: "castelli", label: "Castelli e Fortezze", emoji: "🏰", color: "#f97316" },
    chiese: { id: "chiese", label: "Chiese e Santuari", emoji: "⛪", color: "#eab308" },
    musei: { id: "musei", label: "Arte e Musei", emoji: "🎨", color: "#ec4899" },
    cibo: { id: "cibo", label: "Enogastronomia", emoji: "🍷", color: "#ef4444" },
    natura: { id: "natura", label: "Natura e Parchi", emoji: "🌿", color: "#22c55e" },
  };

  function ic(emoji, theme, label) {
    return { emoji, theme, label: label || THEMES[theme]?.label || "Luogo" };
  }

  // Mappa esatta (chiave = luogo in minuscolo e senza spazi ai lati)
  const EXACT_PLACE_ICONS = {
    // --- Monumenti, simboli e luoghi iconici ---
    "roma": ic("🏛️", "iconici", "Colosseo e monumenti"),
    "pisa": ic("🗼", "iconici", "Torre di Pisa"),
    "venezia": ic("🛶", "iconici", "Gondola"),
    "milano": ic("🏙️", "iconici", "Skyline e Duomo"),
    "torino": ic("🏛️", "iconici", "Mole Antonelliana"),
    "verona": ic("🎭", "iconici", "Arena e Giulietta"),
    "alberobello": ic("🏡", "iconici", "Trulli"),
    "matera": ic("🪨", "iconici", "Sassi di Matera"),
    "gubbio": ic("🎄", "iconici", "Albero di Gubbio"),
    "san gimignano": ic("🗼", "iconici", "Torri medievali"),
    "civita di bagnoregio": ic("🌉", "iconici", "La città che muore"),
    "bassano del grappa": ic("🌉", "iconici", "Ponte Vecchio e Alpini"),
    "mostar": ic("🌉", "iconici", "Stari Most"),
    "new york": ic("🗽", "iconici", "New York"),
    "arabia saudita": ic("🐪", "iconici", "Arabia Saudita"),
    "cabo da roca": ic("🧭", "iconici", "Punto più occidentale d'Europa"),
    "lisbona": ic("🚋", "iconici", "Tram di Lisbona"),
    "portogallo": ic("🚋", "iconici", "Portogallo"),
    "cork": ic("☘️", "iconici", "Irlanda"),
    "sarajevo": ic("🕌", "iconici", "Sarajevo"),
    "tunel spasa": ic("🕯️", "iconici", "Tunnel della speranza"),
    "pompei": ic("🏛️", "iconici", "Scavi di Pompei"),
    "selinunte": ic("🏛️", "iconici", "Templi greci"),
    "sacrario pianto romano": ic("🏛️", "iconici", "Sacrario storico"),
    "caporetto": ic("🏛️", "iconici", "Ossario"),
    "base tuono": ic("🚀", "iconici", "Base missilistica"),
    "leolandia": ic("🎢", "iconici", "Parco divertimenti"),
    "imola": ic("🏎️", "iconici", "Circuito di Imola"),
    "maranello": ic("🏎️", "iconici", "Ferrari / Cavallino"),
    "marostica": ic("♟️", "iconici", "Piazza degli Scacchi"),
    "catania": ic("🐘", "iconici", "Liotru / Elefante"),
    "siena": ic("🐎", "iconici", "Piazza del Campo"),
    "ravenna": ic("✨", "iconici", "Mosaici"),
    "caltagirone": ic("🏺", "iconici", "Ceramiche e scalinata"),
    "grecia": ic("🧿", "iconici", "Occhio greco"),
    "croazia": ic("🌊", "iconici", "Croazia"),
    "slovenia": ic("🌲", "iconici", "Slovenia"),
    "gravina in puglia": ic("🌉", "iconici", "Ponte Acquedotto"),
    "spello": ic("🌸", "iconici", "Infiorata e borgo"),
    "puglia": ic("☀️", "iconici", "Puglia"),
    "salento": ic("☀️", "iconici", "Salento"),

    // --- Enogastronomia e prodotti tipici ---
    "napoli": ic("🍕", "cibo", "Pizza e Vesuvio"),
    "alba": ic("🌰", "cibo", "Tartufo e Nutella"),
    "barolo": ic("🍷", "cibo", "Vino Barolo"),
    "asti": ic("🍷", "cibo", "Vino e bollicine"),
    "la morra": ic("🍷", "cibo", "Langhe e vino"),
    "neive": ic("🍷", "cibo", "Langhe e vino"),
    "montalcino": ic("🍷", "cibo", "Brunello di Montalcino"),
    "montepulciano": ic("🍷", "cibo", "Vino Nobile"),
    "marsala": ic("🍷", "cibo", "Vino Marsala"),
    "porto": ic("🍷", "cibo", "Vino Porto"),
    "forst, lagundo": ic("🍺", "cibo", "Birrificio Forst"),
    "modica": ic("🍫", "cibo", "Cioccolato di Modica"),
    "perugia": ic("🍫", "cibo", "Baci Perugina"),
    "mondomelinda": ic("🍎", "cibo", "Mele Melinda"),
    "val di non": ic("🍎", "cibo", "Valle delle mele"),
    "norcia": ic("🐗", "cibo", "Norcineria"),
    "pienza": ic("🧀", "cibo", "Pecorino e Val d'Orcia"),
    "bologna": ic("🍝", "cibo", "Cucina e torri"),
    "sorrento": ic("🍋", "cibo", "Limoni e Costiera"),
    "avola": ic("🍋", "cibo", "Limoni e mandorle"),
    "sicilia": ic("🍋", "cibo", "Cassata e agrumi"),
    "calabria": ic("🌶️", "cibo", "Peperoncino e sapori"),
    "saline ettore infersa": ic("🧂", "cibo", "Saline"),
    "ex stabilimento florio, favignana": ic("🐟", "cibo", "Tonnara Florio"),
    "pinarella": ic("🫓", "cibo", "Piadina e spiaggia"),
    "jesolo": ic("🍹", "cibo", "Mare e cocktail"),

    // --- Arte, cultura, musei e palazzi ---
    "firenze": ic("🎨", "musei", "Arte e Rinascimento"),
    "urbino": ic("🎨", "musei", "Raffaello e Rinascimento"),
    "vinci": ic("⚙️", "musei", "Leonardo da Vinci"),
    "caprese michelangelo": ic("🎨", "musei", "Casa di Michelangelo"),
    "arquà petrarca": ic("📖", "musei", "Casa del Petrarca"),
    "recanati": ic("📖", "musei", "Giacomo Leopardi"),
    "casa di quasimodo": ic("📖", "musei", "Salvatore Quasimodo"),
    "livraria lello": ic("📚", "musei", "Libreria storica"),
    "casa natale di mozart, salisburgo": ic("🎼", "musei", "Casa di Mozart"),
    "teatro olimpico, vicenza": ic("🎭", "musei", "Teatro Palladiano"),
    "museo nazionale dell'automobile, torino": ic("🚗", "musei", "MAUTO Torino"),
    "museo del risorgimento, torino": ic("🏛️", "musei", "Museo storico"),
    "museo archeologico dell'alto adige": ic("🦴", "musei", "Ötzi"),
    "museo della carta e della filigrana": ic("📜", "musei", "Carta di Fabriano"),
    "fabriano": ic("📜", "musei", "Città della carta"),
    "reggia di venaria": ic("👑", "musei", "Reggia sabauda"),
    "palazzo ducale di urbino": ic("👑", "musei", "Palazzo Ducale"),
    "villa di maser": ic("👑", "musei", "Villa Palladiana"),
    "carrara": ic("⛏️", "musei", "Cave di marmo"),
    "volterra": ic("🪨", "musei", "Alabastro"),
    "sabbioneta": ic("🏛️", "musei", "Città ideale"),
    "lecce": ic("🏛️", "musei", "Barocco leccese"),
    "ragusa": ic("🏛️", "musei", "Barocco ibleo"),
    "noto": ic("🏛️", "musei", "Barocco siciliano"),
    "scicli": ic("🏛️", "musei", "Barocco siciliano"),

    // --- Chiese, abbazie e santuari ---
    "assisi": ic("⛪", "chiese", "Basilica di San Francesco"),
    "santuario della verna": ic("⛪", "chiese", "Santuario francescano"),
    "santuario di san romedio": ic("⛪", "chiese", "Santuario e orso"),
    "abbazia di monte maria": ic("⛪", "chiese", "Abbazia alpina"),
    "beata vergine di caravaggio, cremona": ic("⛪", "chiese", "Chiesa parrocchiale"),
    "evangelistria monastery, skiathos": ic("⛪", "chiese", "Monastero greco"),
    "cascia": ic("⛪", "chiese", "Santa Rita da Cascia"),
    "superga": ic("⛪", "chiese", "Basilica di Superga"),
    "aquileia": ic("⛪", "chiese", "Basilica e mosaici"),
    "orvieto": ic("⛪", "chiese", "Duomo di Orvieto"),
    "nardò": ic("⛪", "chiese", "Centro storico e chiese"),

    // --- Castelli e fortezze ---
    "san marino": ic("🏰", "castelli", "Torri di San Marino"),
    "castello di zumelle": ic("🏰", "castelli", "Castello medievale"),
    "castello di poppi": ic("🏰", "castelli", "Castello dei Conti Guidi"),
    "poppi": ic("🏰", "castelli", "Borgo e castello"),
    "castel roncolo": ic("🏰", "castelli", "Castel Roncolo"),
    "castel welsperg": ic("🏰", "castelli", "Castel Welsperg"),
    "forte belvedere, lavarone": ic("🏰", "castelli", "Forte austro-ungarico"),
    "gradara": ic("🏰", "castelli", "Rocca di Gradara"),
    "monteriggioni": ic("🏰", "castelli", "Mura medievali"),
    "erice": ic("🏰", "castelli", "Castello di Venere"),
    "mantova": ic("🏰", "castelli", "Palazzo Ducale e castello"),
    "specchia": ic("🏰", "castelli", "Castello e borgo"),

    // --- Natura, vulcani, parchi e terme ---
    "etna": ic("🌋", "natura", "Vulcano Etna"),
    "giardini di castel trauttmansdorff": ic("🌺", "natura", "Giardini di Sissi"),
    "cascate di riva": ic("💧", "natura", "Cascate"),
    "grotte di castellana": ic("🪨", "natura", "Grotte carsiche"),
    "grotte di frasassi": ic("🪨", "natura", "Stalattiti e stalagmiti"),
    "canyon rio sass fondo": ic("🏞️", "natura", "Canyon alpino"),
    "miniere di predoi": ic("⛏️", "natura", "Miniere storiche"),
    "riserva dello zingaro": ic("🌿", "natura", "Riserva naturale"),
    "maremma": ic("🌿", "natura", "Parco della Maremma"),
    "saturnia": ic("♨️", "natura", "Terme naturali"),
    "levico terme": ic("♨️", "natura", "Terme e lago"),
    "orbetello": ic("🦩", "natura", "Laguna"),
    "san quirico d'orcia": ic("🌾", "natura", "Val d'Orcia"),

    // --- Montagna ---
    "alpe di siusi": ic("🏔️", "montagna", "Dolomiti"),
    "dobbiaco": ic("🏔️", "montagna", "Tre Cime e Dolomiti"),
    "san candido": ic("🏔️", "montagna", "Alta Pusteria"),
    "ortisei": ic("🏔️", "montagna", "Val Gardena"),
    "castelrotto": ic("🏔️", "montagna", "Alpe di Siusi"),
    "merano": ic("🏔️", "montagna", "Alto Adige"),
    "sappada": ic("🏔️", "montagna", "Dolomiti friulane"),
    "tarvisio": ic("🏔️", "montagna", "Alpi Giulie"),
    "monte lussari": ic("🏔️", "montagna", "Santuario in quota"),
    "innsbruck": ic("🏔️", "montagna", "Tirolo austriaco"),
    "lienz": ic("⛷️", "montagna", "Sci e Dolomiti di Lienz"),
    "villach": ic("🪗", "montagna", "Carinzia"),
    "asiago": ic("🏔️", "montagna", "Altopiano"),
    "valdaora": ic("🏔️", "montagna", "Plan de Corones"),
    "villabassa": ic("⛷️", "montagna", "Val Pusteria"),
    "val venosta": ic("🏔️", "montagna", "Val Venosta"),
    "trentino-alto adige": ic("🏔️", "montagna", "Alpi"),
    "glorenza": ic("🏔️", "montagna", "Borgo alpino"),
    "bressanone": ic("🏔️", "montagna", "Valle Isarco"),
    "bolzano": ic("🏔️", "montagna", "Alto Adige"),
    "cles": ic("🏔️", "montagna", "Val di Non"),
    "borgo d'anaunia": ic("🏔️", "montagna", "Val di Non"),
    "trento": ic("🏔️", "montagna", "Trentino"),

    // --- Laghi ---
    "lago di braies": ic("⛵", "laghi", "Lago alpino"),
    "lago di tovel": ic("🐻", "laghi", "Lago e orsi"),
    "bled": ic("⛵", "laghi", "Lago di Bled"),
    "garda": ic("⛵", "laghi", "Lago di Garda"),
    "lazise": ic("⛵", "laghi", "Lago di Garda"),
    "malcesine": ic("⛵", "laghi", "Lago di Garda"),
    "arco": ic("⛵", "laghi", "Alto Garda"),
    "bolsena": ic("⛵", "laghi", "Lago di Bolsena"),
    "castiglione del lago": ic("⛵", "laghi", "Lago Trasimeno"),

    // --- Mare e isole ---
    "santorini": ic("🏝️", "mare", "Cicladi"),
    "mykonos": ic("🏝️", "mare", "Mulini e mare"),
    "rodi": ic("🏝️", "mare", "Dodecaneso"),
    "skiathos": ic("🏝️", "mare", "Sporadi"),
    "skopelos": ic("🏝️", "mare", "Sporadi"),
    "corfù": ic("🏝️", "mare", "Isole Ionie"),
    "lalaria, skiathos": ic("🏖️", "mare", "Spiaggia di Lalaria"),
    "maldive": ic("🏝️", "mare", "Atollo"),
    "fuerteventura": ic("🏄", "mare", "Windsurf e oceano"),
    "minorca": ic("🦩", "mare", "Baleari"),
    "palma de mallorca": ic("🌴", "mare", "Maiorca"),
    "lampedusa": ic("🐢", "mare", "Isola dei Conigli"),
    "linosa": ic("🐢", "mare", "Isola vulcanica"),
    "isola d'elba": ic("🏝️", "mare", "Isola d'Elba"),
    "porto azzurro": ic("⚓", "mare", "Elba"),
    "capoliveri": ic("🏝️", "mare", "Elba"),
    "isole tremiti": ic("🐢", "mare", "Isole Tremiti"),
    "favignana": ic("🏝️", "mare", "Egadi"),
    "sardegna": ic("🏖️", "mare", "Sardegna"),
    "marsa alam": ic("🐠", "mare", "Mar Rosso"),
    "cinque terre": ic("🌊", "mare", "Cinque Terre"),
    "portovenere": ic("⚓", "mare", "Golfo dei Poeti"),
    "riomaggiore": ic("🌊", "mare", "Cinque Terre"),
    "levanto": ic("⛵", "mare", "Riviera ligure"),
    "lerici": ic("⚓", "mare", "Golfo dei Poeti"),
    "la spezia": ic("⚓", "mare", "Faro e golfo"),
    "genova": ic("⚓", "mare", "Porto antico"),
    "aci trezza": ic("🐟", "mare", "Faraglioni"),
    "ortigia": ic("⚓", "mare", "Siracusa"),
    "marzamemi": ic("⚓", "mare", "Borgo marinaro"),
    "portopalo di capo passero": ic("🗼", "mare", "Faro a sud"),
    "san vito lo capo": ic("🏖️", "mare", "Spiaggia"),
    "scopello": ic("🏖️", "mare", "Faraglioni"),
    "castellammare del golfo": ic("⚓", "mare", "Golfo"),
    "trapani": ic("⚓", "mare", "Torre di Ligny"),
    "mazara del vallo": ic("⚓", "mare", "Porto e Satiro"),
    "gallipoli": ic("⚓", "mare", "Porto e pasticciotto"),
    "otranto": ic("⚓", "mare", "Mare Adriatico"),
    "santa maria di leuca": ic("⚓", "mare", "Punta del Salento"),
    "monopoli": ic("⚓", "mare", "Porto vecchio"),
    "bari": ic("⚓", "mare", "Lungomare e San Nicola"),
    "brindisi": ic("⚓", "mare", "Porto"),
    "rodi garganico": ic("⚓", "mare", "Faro e vela"),
    "caorle": ic("🏖️", "mare", "Mare e conchiglie"),
    "grado": ic("⛵", "mare", "Laguna"),
    "chioggia": ic("⛵", "mare", "Piccola Venezia"),
    "gabicce mare": ic("🦀", "mare", "Riviera"),
    "sirolo": ic("🏖️", "mare", "Conero"),
    "torre di palme": ic("🏖️", "mare", "Mare marchigiano"),
    "porto ercole": ic("⚓", "mare", "Argentario"),
    "porto santo stefano": ic("⚓", "mare", "Argentario"),
    "talamone": ic("⚓", "mare", "Maremma sul mare"),

    // --- Città e borghi storici ---
    "arezzo": ic("🏘️", "borghi", "Città toscana"),
    "anghiari": ic("🏘️", "borghi", "Borgo storico"),
    "sansepolcro": ic("🏘️", "borghi", "Borgo toscano"),
    "certaldo": ic("🏘️", "borghi", "Borgo medievale"),
    "cortona": ic("🏘️", "borghi", "Borgo collinare"),
    "pitigliano": ic("🏘️", "borghi", "Città del tufo"),
    "sorano": ic("🏘️", "borghi", "Borgo del tufo"),
    "sovana": ic("🏘️", "borghi", "Borgo storico"),
    "capalbio": ic("🏘️", "borghi", "Borgo maremmano"),
    "spoleto": ic("🏘️", "borghi", "Città umbra"),
    "bevagna": ic("🏘️", "borghi", "Borgo umbro"),
    "foligno": ic("🏘️", "borghi", "Città umbra"),
    "narni": ic("🏘️", "borghi", "Borgo umbro"),
    "corinaldo": ic("🏘️", "borghi", "Borgo murato"),
    "carpi": ic("🏘️", "borghi", "Piazza rinascimentale"),
    "canale di tenno": ic("🏘️", "borghi", "Borgo in pietra"),
    "rango": ic("🏘️", "borghi", "Borgo alpino"),
    "ostuni": ic("🏘️", "borghi", "Città bianca"),
    "locorotondo": ic("🏘️", "borghi", "Borgo bianco"),
    "borgetto": ic("🏘️", "borghi", "Borgo siciliano"),
  };

  // Regole fallback per futuri souvenir aggiunti su Google Fogli
  const KEYWORD_RULES = [
    { re: /vulcan|etna|vesuvi|stromboli/i, icon: ic("🌋", "natura", "Vulcano") },
    { re: /castell|rocc|fort|torre|mura/i, icon: ic("🏰", "castelli", "Castello / Fortezza") },
    { re: /chies|santuari|abbazi|monaster|basilic|duomo|cattedral/i, icon: ic("⛪", "chiese", "Chiesa / Santuario") },
    { re: /lago|trasimeno|garda|como|maggiore|braies/i, icon: ic("⛵", "laghi", "Lago") },
    { re: /mont|alpe|dolomit|sci|malga|passo|cima|rifugi/i, icon: ic("🏔️", "montagna", "Montagna") },
    { re: /isol|spiagg|mare|porto|golf|costier|baia|faro|conchigli|barca/i, icon: ic("🏝️", "mare", "Mare / Isola") },
    { re: /grott|canyon|minier|cascat|parco|riserv|giardin|terme/i, icon: ic("🌿", "natura", "Natura") },
    { re: /muse|palazz|vill|teatr|reggia|casa di|biblioteca/i, icon: ic("🏛️", "musei", "Arte / Museo") },
    { re: /vino|cantin|birr|pizz|cioccolat|gelat|piadin|formagg|prosciutt|caffè/i, icon: ic("🍷", "cibo", "Enogastronomia") },
  ];

  function resolveIcon(place) {
    // Calcola prima l'icona automatica così l'eventuale emoji manuale conserva tema e label
    let base = null;

    // 1. Dizionario esatto per i luoghi noti
    const key = (place.luogo || "").trim().toLowerCase();
    if (EXACT_PLACE_ICONS[key]) {
      base = EXACT_PLACE_ICONS[key];
    }

    // 2. Regole per parole chiave (Luogo + Descrizioni)
    if (!base) {
      const haystack = [
        place.luogo || "",
        ...(place.calamite || []),
        ...(place.palle || []),
      ].join(" ");
      for (const rule of KEYWORD_RULES) {
        if (rule.re.test(haystack)) {
          base = rule.icon;
          break;
        }
      }
    }

    // 3. Fallback per categoria
    if (!base) {
      if (!place.calamite?.length && place.palle?.length) {
        base = ic("🎄", "borghi", "Palla di Natale");
      } else {
        base = ic("📍", "borghi", "Luogo");
      }
    }

    // 4. Eventuale override manuale da colonna "Icona" su Google Fogli
    const manual = (place.icona || "").trim();
    if (manual) {
      return { ...base, emoji: manual };
    }
    return base;
  }

  window.SouvenirIcons = {
    THEMES,
    EXACT_PLACE_ICONS,
    resolveIcon,
  };
})();
