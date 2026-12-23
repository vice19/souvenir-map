/**
 * Mappa dei Souvenir — Applicazione principale
 */
(function () {
  const CONFIG = window.APP_CONFIG || {};
  const ICONS = window.SouvenirIcons;

  const STORAGE_KEYS = {
    theme: "souvenir_map_theme",
  };

  const ITALIAN_REGIONS = [
    "Abruzzo",
    "Basilicata",
    "Calabria",
    "Campania",
    "Emilia-Romagna",
    "Friuli-Venezia Giulia",
    "Lazio",
    "Liguria",
    "Lombardia",
    "Marche",
    "Molise",
    "Piemonte",
    "Puglia",
    "Sardegna",
    "Sicilia",
    "Toscana",
    "Trentino-Alto Adige",
    "Umbria",
    "Valle d'Aosta",
    "Veneto",
  ];

  const OSM_BASEMAP = {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  };

  // Stato applicativo
  const state = {
    rawRows: [],
    places: [],
    nonGeoItems: [],
    filteredPlaces: [],
    filteredRows: [],
    markersByKey: new Map(),
    sourceMode: "local", // "live" | "local"
    theme: "dark",
    currentView: "map",
    filters: {
      query: "",
      category: "all", // all | calamita | palla | entrambi
      country: "",
      region: "",
      theme: "",
    },
    sort: {
      key: "luogo",
      dir: "asc",
    },
  };

  let map = null;
  let tileLayer = null;
  let clusterGroup = null;
  let toastTimer = null;

  // Riferimenti DOM
  const els = {
    appTitle: document.getElementById("appTitle"),
    headerStats: document.getElementById("headerStats"),
    btnToggleTheme: document.getElementById("btnToggleTheme"),
    btnToggleSidebar: document.getElementById("btnToggleSidebar"),
    btnCloseSidebar: document.getElementById("btnCloseSidebar"),
    mobileDrawerStats: document.getElementById("mobileDrawerStats"),
    metaThemeColor: document.getElementById("metaThemeColor"),
    btnMapRecenter: document.getElementById("btnMapRecenter"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    tabMap: document.getElementById("tabMap"),
    tabList: document.getElementById("tabList"),
    mapView: document.getElementById("mapView"),
    listView: document.getElementById("listView"),
    searchInput: document.getElementById("searchInput"),
    listSearchInput: document.getElementById("listSearchInput"),
    filterCountry: document.getElementById("filterCountry"),
    filterRegion: document.getElementById("filterRegion"),
    filterTheme: document.getElementById("filterTheme"),
    listFilterCountry: document.getElementById("listFilterCountry"),
    listFilterRegion: document.getElementById("listFilterRegion"),
    listFilterTheme: document.getElementById("listFilterTheme"),
    btnResetFilters: document.getElementById("btnResetFilters"),
    btnListReset: document.getElementById("btnListReset"),
    btnFitBounds: document.getElementById("btnFitBounds"),
    sidebarResultCount: document.getElementById("sidebarResultCount"),
    placesList: document.getElementById("placesList"),
    nonGeoCount: document.getElementById("nonGeoCount"),
    nonGeoList: document.getElementById("nonGeoList"),
    nonGeoChevron: document.getElementById("nonGeoChevron"),
    btnToggleNonGeo: document.getElementById("btnToggleNonGeo"),
    sourceBadge: document.getElementById("sourceBadge"),
    sourceBadgeText: document.getElementById("sourceBadgeText"),
    listSummary: document.getElementById("listSummary"),
    catalogTableBody: document.getElementById("catalogTableBody"),
    btnExportCsv: document.getElementById("btnExportCsv"),
    btnOpenSheetExternal: document.getElementById("btnOpenSheetExternal"),
    btnOpenStats: document.getElementById("btnOpenStats"),
    btnReloadData: document.getElementById("btnReloadData"),
    statsModal: document.getElementById("statsModal"),
    statsBody: document.getElementById("statsBody"),
    toast: document.getElementById("toast"),
  };

  // ==========================================================================
  // Utility
  // ==========================================================================
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseCoord(val) {
    const s = String(val ?? "").trim();
    if (!s || s === "-") return NaN;
    const num = Number(s.replace(",", "."));
    return Number.isFinite(num) ? num : NaN;
  }

  function normalizeCategory(raw) {
    const c = String(raw ?? "").trim().toLowerCase();
    if (c.includes("palla")) return "palla";
    return "calamita";
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2600);
  }

  function updateExternalSheetLinks() {
    const viewUrl = (CONFIG.GOOGLE_SHEET_VIEW_URL || "").trim();
    if (!els.btnOpenSheetExternal) return;
    if (viewUrl) {
      els.btnOpenSheetExternal.href = viewUrl;
      els.btnOpenSheetExternal.classList.remove("hidden");
    } else {
      els.btnOpenSheetExternal.classList.add("hidden");
    }
  }

  // ==========================================================================
  // Tema (Scuro / Chiaro)
  // ==========================================================================
  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    els.btnToggleTheme.textContent = state.theme === "dark" ? "☀️" : "🌙";
    els.btnToggleTheme.title =
      state.theme === "dark" ? "Passa al tema chiaro" : "Passa al tema scuro";
    if (els.metaThemeColor) {
      els.metaThemeColor.setAttribute("content", state.theme === "dark" ? "#0b1120" : "#ffffff");
    }
    localStorage.setItem(STORAGE_KEYS.theme, state.theme);
  }

  // ==========================================================================
  // Mappa Leaflet
  // ==========================================================================
  function initMap() {
    const initialZoom = window.innerWidth <= 768 ? 5 : 6;
    map = L.map("map", {
      center: [42.3, 12.6],
      zoom: initialZoom,
      minZoom: 2,
      maxBounds: [
        [-80, -180],
        [84, 180],
      ],
      maxBoundsViscosity: 0.85,
      zoomControl: true,
      worldCopyJump: true,
    });

    tileLayer = L.tileLayer(OSM_BASEMAP.url, {
      attribution: OSM_BASEMAP.attribution,
      maxZoom: 19,
    }).addTo(map);

    clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 44,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        const size = count >= 50 ? 48 : count >= 15 ? 42 : 36;
        return L.divIcon({
          html: `<div class="souvenir-cluster" style="width:${size}px;height:${size}px"><div class="souvenir-cluster-inner">${count}</div></div>`,
          className: "souvenir-pin-wrapper",
          iconSize: [size, size],
        });
      },
    });

    map.addLayer(clusterGroup);
  }

  // ==========================================================================
  // Caricamento e aggregazione CSV
  // ==========================================================================
  function fetchCsvText(url) {
    return fetch(url, { cache: "no-cache" }).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    });
  }

  function parseCsvData(csvText) {
    const parsed = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    if (!parsed.data || !parsed.data.length) {
      throw new Error("CSV vuoto o non valido.");
    }

    const rows = [];
    const placesMap = new Map();
    const nonGeo = [];

    parsed.data.forEach((raw) => {
      // Normalizza le chiavi dell'intestazione (tollera spazi e maiuscole)
      const norm = {};
      Object.keys(raw).forEach((k) => {
        norm[k.trim().toLowerCase()] = String(raw[k] ?? "").trim();
      });

      const luogo = norm["luogo"] || "";
      if (!luogo) return;

      const categoriaRaw = norm["categoria"] || "Calamita";
      const catType = normalizeCategory(categoriaRaw);
      const descrizione = norm["descrizione"] || "";
      const provincia = norm["provincia"] || "";
      const regione = norm["regione"] || "";
      const stato = norm["stato"] || "";
      const icona = norm["icona"] || "";
      const lat = parseCoord(norm["lat"]);
      const lon = parseCoord(norm["lon"]);
      const hasCoords = Number.isFinite(lat) && Number.isFinite(lon);

      const key = luogo.toLowerCase();

      const rowObj = {
        key,
        luogo,
        categoria: catType === "palla" ? "Palla di Natale" : "Calamita",
        catType,
        descrizione,
        provincia,
        regione,
        stato,
        icona,
        lat: hasCoords ? lat : null,
        lon: hasCoords ? lon : null,
        hasCoords,
      };
      rows.push(rowObj);

      if (!hasCoords) {
        nonGeo.push(rowObj);
        return;
      }

      if (!placesMap.has(key)) {
        placesMap.set(key, {
          key,
          luogo,
          provincia,
          regione,
          stato,
          icona,
          lat,
          lon,
          calamite: [],
          palle: [],
        });
      }

      const place = placesMap.get(key);
      if (!place.provincia && provincia) place.provincia = provincia;
      if (!place.regione && regione) place.regione = regione;
      if (!place.stato && stato) place.stato = stato;
      if (!place.icona && icona) place.icona = icona;

      if (catType === "palla") {
        place.palle.push(descrizione || "Palla di Natale");
      } else {
        place.calamite.push(descrizione || "Calamita");
      }
    });

    const places = Array.from(placesMap.values()).map((p) => {
      const hasC = p.calamite.length > 0;
      const hasP = p.palle.length > 0;
      const kind = hasC && hasP ? "entrambi" : hasP ? "palla" : "calamita";
      const iconInfo = ICONS.resolveIcon(p);
      return {
        ...p,
        kind,
        total: p.calamite.length + p.palle.length,
        iconEmoji: iconInfo.emoji,
        iconTheme: iconInfo.theme,
        iconLabel: iconInfo.label,
      };
    });

    places.sort((a, b) => a.luogo.localeCompare(b.luogo, "it"));

    // Associa l'icona del luogo anche ad ogni riga della tabella
    const iconByKey = new Map(places.map((p) => [p.key, p]));
    rows.forEach((r) => {
      const p = iconByKey.get(r.key);
      if (p) {
        r.iconEmoji = p.iconEmoji;
        r.iconTheme = p.iconTheme;
        r.placeKind = p.kind;
      } else {
        const iconInfo = ICONS.resolveIcon({
          luogo: r.luogo,
          icona: r.icona,
          calamite: r.catType === "calamita" ? [r.descrizione] : [],
          palle: r.catType === "palla" ? [r.descrizione] : [],
        });
        r.iconEmoji = r.hasCoords ? iconInfo.emoji : "🎁";
        r.iconTheme = iconInfo.theme;
        r.placeKind = r.catType;
      }
    });

    state.rawRows = rows;
    state.places = places;
    state.nonGeoItems = nonGeo;
  }

  async function loadData(bypassCache = false) {
    const baseUrl = (CONFIG.GOOGLE_SHEET_CSV_URL || "").trim();
    if (baseUrl) {
      const sep = baseUrl.includes("?") ? "&" : "?";
      const liveUrl = bypassCache ? `${baseUrl}${sep}_t=${Date.now()}` : baseUrl;
      try {
        const text = await fetchCsvText(liveUrl);
        parseCsvData(text);
        state.sourceMode = "live";
        setSourceBadge("live", "Google Fogli live");
        onDataReady();
        return { mode: "live" };
      } catch (err) {
        console.warn("Impossibile caricare Google Fogli, uso file locale:", err);
        showToast("Google Fogli non raggiungibile: carico il file locale.");
      }
    }

    try {
      const text = await fetchCsvText(CONFIG.LOCAL_CSV_PATH || "data/souvenir_compilato.csv");
      parseCsvData(text);
      state.sourceMode = "local";
      setSourceBadge("local", "Dataset locale");
      onDataReady();
      return { mode: "local" };
    } catch (err) {
      console.error("Errore caricamento CSV locale:", err);
      els.headerStats.textContent = "Errore caricamento dati";
      els.placesList.innerHTML = `<li class="empty-state">Impossibile leggere il CSV.<br/>Avvia un server locale (es. <code>python -m http.server</code>).</li>`;
      return { mode: "error", error: err };
    }
  }

  function setSourceBadge(mode, text) {
    els.sourceBadge.classList.toggle("live", mode === "live");
    els.sourceBadgeText.textContent = text;
  }

  function onDataReady() {
    populateFilterOptions();
    renderNonGeo();
    updateHeaderStats();
    applyFilters();
    centerDefaultView(false);
  }

  // ==========================================================================
  // Filtri & statistiche header
  // ==========================================================================
  function populateFilterOptions() {
    const countries = Array.from(
      new Set(state.places.map((p) => p.stato).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "it"));

    const regions = Array.from(
      new Set(
        state.places
          .filter((p) => !state.filters.country || p.stato === state.filters.country)
          .map((p) => p.regione)
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b, "it"));

    fillSelect(els.filterCountry, "Tutti gli Stati", countries, state.filters.country);
    fillSelect(els.listFilterCountry, "Tutti gli Stati", countries, state.filters.country);

    fillSelect(els.filterRegion, "Tutte le Regioni", regions, state.filters.region);
    fillSelect(els.listFilterRegion, "Tutte le Regioni", regions, state.filters.region);

    const themes = Object.values(ICONS.THEMES).map((t) => ({
      value: t.id,
      label: `${t.emoji} ${t.label}`,
    }));
    fillSelectObj(els.filterTheme, "Tutte le icone / temi", themes, state.filters.theme);
    fillSelectObj(els.listFilterTheme, "Tutti i temi", themes, state.filters.theme);
  }

  function fillSelect(select, placeholder, items, currentValue) {
    const opts = [`<option value="">${escapeHtml(placeholder)}</option>`].concat(
      items.map(
        (v) =>
          `<option value="${escapeHtml(v)}"${v === currentValue ? " selected" : ""}>${escapeHtml(v)}</option>`
      )
    );
    select.innerHTML = opts.join("");
  }

  function fillSelectObj(select, placeholder, items, currentValue) {
    const opts = [`<option value="">${escapeHtml(placeholder)}</option>`].concat(
      items.map(
        (it) =>
          `<option value="${escapeHtml(it.value)}"${it.value === currentValue ? " selected" : ""}>${escapeHtml(it.label)}</option>`
      )
    );
    select.innerHTML = opts.join("");
  }

  function updateHeaderStats() {
    const totalCal = state.rawRows.filter((r) => r.catType === "calamita").length;
    const totalPal = state.rawRows.filter((r) => r.catType === "palla").length;
    const countries = new Set(state.places.map((p) => p.stato).filter(Boolean)).size;
    const text = `${state.places.length} luoghi · ${totalCal} calamite · ${totalPal} palle · ${countries} paesi`;
    els.headerStats.textContent = text;
    if (els.mobileDrawerStats) els.mobileDrawerStats.textContent = text;
  }

  function syncFilterControls() {
    els.searchInput.value = state.filters.query;
    els.listSearchInput.value = state.filters.query;
    els.filterCountry.value = state.filters.country;
    els.listFilterCountry.value = state.filters.country;
    els.filterRegion.value = state.filters.region;
    els.listFilterRegion.value = state.filters.region;
    els.filterTheme.value = state.filters.theme;
    els.listFilterTheme.value = state.filters.theme;

    document.querySelectorAll(".chip[data-category]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.category === state.filters.category);
    });
  }

  function applyFilters() {
    const q = state.filters.query.trim().toLowerCase();
    const { category, country, region, theme } = state.filters;

    state.filteredPlaces = state.places.filter((p) => {
      if (category === "calamita" && p.calamite.length === 0) return false;
      if (category === "palla" && p.palle.length === 0) return false;
      if (category === "entrambi" && p.kind !== "entrambi") return false;
      if (country && p.stato !== country) return false;
      if (region && p.regione !== region) return false;
      if (theme && p.iconTheme !== theme) return false;
      if (q) {
        const hay = [
          p.luogo,
          p.provincia,
          p.regione,
          p.stato,
          p.iconLabel,
          ...p.calamite,
          ...p.palle,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const allowedPlaceKeys = new Set(state.filteredPlaces.map((p) => p.key));
    state.filteredRows = state.rawRows.filter((r) => {
      if (!r.hasCoords) {
        // Gli oggetti senza luogo compaiono nella lista se nessun filtro geo è attivo
        if (country || region || theme) return false;
        if (category === "palla" && r.catType !== "palla") return false;
        if (category === "calamita" && r.catType !== "calamita") return false;
        if (category === "entrambi") return false;
        if (q) {
          const hay = `${r.luogo} ${r.descrizione}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      }
      if (!allowedPlaceKeys.has(r.key)) return false;
      if (category === "calamita" && r.catType !== "calamita") return false;
      if (category === "palla" && r.catType !== "palla") return false;
      return true;
    });

    renderMarkers();
    renderSidebarList();
    renderCatalogTable();
  }

  function hasActiveFilters() {
    const f = state.filters;
    return Boolean(f.query.trim() || f.category !== "all" || f.country || f.region || f.theme);
  }

  function centerDefaultView(animate = true) {
    if (!map) return;
    if (hasActiveFilters() && state.filteredPlaces.length) {
      fitMapToPlaces(state.filteredPlaces, animate);
    } else {
      const z = window.innerWidth <= 768 ? 5 : 6;
      map.setView([42.3, 12.6], z, { animate });
    }
  }

  function resetFilters() {
    state.filters = { query: "", category: "all", country: "", region: "", theme: "" };
    populateFilterOptions();
    syncFilterControls();
    applyFilters();
    centerDefaultView(true);
  }

  // ==========================================================================
  // Rendering Mappa, Sidebar, Senza luogo
  // ==========================================================================
  function createPlaceMarker(place) {
    const pinClass = `pin-${place.kind}`;
    const countBadge =
      place.total > 1 ? `<span class="pin-count-badge">${place.total}</span>` : "";
    const baubleBadge =
      place.kind === "entrambi" ? `<span class="pin-bauble-badge">🎄</span>` : "";

    const icon = L.divIcon({
      className: "souvenir-pin-wrapper",
      html: `
        <div class="souvenir-pin ${pinClass}" title="${escapeHtml(place.luogo)}">
          <span class="pin-emoji">${escapeHtml(place.iconEmoji)}</span>
          ${countBadge}
          ${baubleBadge}
        </div>
      `,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
      popupAnchor: [0, -20],
    });

    const marker = L.marker([place.lat, place.lon], { icon });
    marker.bindPopup(() => buildPopupHtml(place), { maxWidth: 300 });
    return marker;
  }

  function buildPopupHtml(place) {
    const subParts = [place.provincia, place.regione, place.stato].filter(Boolean);
    const calSection = place.calamite.length
      ? `
        <div class="popup-section">
          <div class="popup-section-title">🧲 Calamite (${place.calamite.length})</div>
          <ul class="popup-list">
            ${place.calamite.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}
          </ul>
        </div>
      `
      : "";

    const pallaSection = place.palle.length
      ? `
        <div class="popup-section">
          <div class="popup-section-title">🎄 Palla di Natale (${place.palle.length})</div>
          <span class="pill pill-palla">🎄 Presente nella collezione</span>
        </div>
      `
      : "";

    const gmapsUrl = `https://www.google.com/maps?q=${place.lat},${place.lon}`;

    return `
      <div class="popup-card">
        <div class="popup-header">
          <div class="popup-emoji">${escapeHtml(place.iconEmoji)}</div>
          <div>
            <h3 class="popup-title">${escapeHtml(place.luogo)}</h3>
            <div class="popup-sub">${escapeHtml(subParts.join(" · "))}</div>
          </div>
        </div>
        <span class="popup-theme-tag">${escapeHtml(place.iconLabel)}</span>
        ${calSection}
        ${pallaSection}
        <div class="popup-footer">
          <span class="cell-muted">${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}</span>
          <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer">Google Maps ↗</a>
        </div>
      </div>
    `;
  }

  function renderMarkers() {
    clusterGroup.clearLayers();
    state.markersByKey.clear();

    const markers = state.filteredPlaces.map((place) => {
      const m = createPlaceMarker(place);
      state.markersByKey.set(place.key, m);
      return m;
    });

    clusterGroup.addLayers(markers);
  }

  function fitMapToPlaces(places, animate = true) {
    if (!map || !places.length) return;
    const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lon]));
    map.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 12,
      animate,
    });
  }

  function focusPlaceOnMap(key) {
    const place = state.places.find((p) => p.key === key);
    if (!place) return;

    if (state.currentView !== "map") {
      switchView("map");
    }

    // Chiudi eventuale drawer mobile
    closeMobileSidebar();

    // Se il luogo è nascosto dai filtri correnti, resetta
    if (!state.markersByKey.has(key)) {
      resetFilters();
    }

    const marker = state.markersByKey.get(key);
    if (!marker) return;

    setTimeout(() => {
      map.invalidateSize();
      clusterGroup.zoomToShowLayer(marker, () => {
        map.panTo(marker.getLatLng(), { animate: true });
        marker.openPopup();
      });
    }, 80);
  }

  function renderSidebarList() {
    const total = state.filteredPlaces.length;
    els.sidebarResultCount.textContent = `${total} ${total === 1 ? "luogo" : "luoghi"}`;

    if (!total) {
      els.placesList.innerHTML = `<li class="empty-state">Nessun luogo trovato con questi filtri.</li>`;
      return;
    }

    const html = state.filteredPlaces
      .map((p) => {
        const sub = [p.provincia, p.regione || p.stato].filter(Boolean).join(" · ");
        const badges = [];
        if (p.calamite.length) {
          badges.push(`<span class="pill pill-calamita">🧲 ${p.calamite.length}</span>`);
        }
        if (p.palle.length) {
          badges.push(`<span class="pill pill-palla">🎄 ${p.palle.length}</span>`);
        }
        return `
          <li>
            <button class="place-item" type="button" data-place-key="${escapeHtml(p.key)}">
              <span class="place-item-icon kind-${p.kind}">${escapeHtml(p.iconEmoji)}</span>
              <div class="place-item-main">
                <div class="place-item-title">${escapeHtml(p.luogo)}</div>
                <div class="place-item-sub">${escapeHtml(sub || p.stato)}</div>
              </div>
              <div class="place-item-badges">${badges.join("")}</div>
            </button>
          </li>
        `;
      })
      .join("");

    els.placesList.innerHTML = html;
  }

  function renderNonGeo() {
    els.nonGeoCount.textContent = state.nonGeoItems.length;
    if (!state.nonGeoItems.length) {
      els.nonGeoList.innerHTML = `<li class="nongeo-item"><span>Nessun oggetto senza luogo.</span></li>`;
      return;
    }
    els.nonGeoList.innerHTML = state.nonGeoItems
      .map(
        (it) => `
          <li class="nongeo-item">
            <strong>${escapeHtml(it.luogo)} · ${escapeHtml(it.categoria)}</strong>
            <span>${escapeHtml(it.descrizione || "—")}</span>
          </li>
        `
      )
      .join("");
  }

  // ==========================================================================
  // Vista Lista / Catalogo
  // ==========================================================================
  function renderCatalogTable() {
    const rows = [...state.filteredRows];
    const { key, dir } = state.sort;
    const mul = dir === "asc" ? 1 : -1;

    rows.sort((a, b) => {
      const av = String(a[key] || "");
      const bv = String(b[key] || "");
      return av.localeCompare(bv, "it") * mul;
    });

    els.listSummary.textContent = `${rows.length} ${rows.length === 1 ? "voce" : "voci"} su ${state.rawRows.length}`;

    document.querySelectorAll(".catalog-table thead th.sortable").forEach((th) => {
      const ind = th.querySelector(".sort-ind");
      if (th.dataset.sort === key) {
        ind.textContent = dir === "asc" ? "↑" : "↓";
      } else {
        ind.textContent = "";
      }
    });

    if (!rows.length) {
      els.catalogTableBody.innerHTML = `<tr><td colspan="8" class="empty-state">Nessun souvenir corrisponde ai filtri.</td></tr>`;
      return;
    }

    els.catalogTableBody.innerHTML = rows
      .map((r) => {
        const catPill =
          r.catType === "palla"
            ? `<span class="pill pill-palla">🎄 Palla</span>`
            : `<span class="pill pill-calamita">🧲 Calamita</span>`;

        const mapBtn = r.hasCoords
          ? `<button class="mini-btn" type="button" data-jump-key="${escapeHtml(r.key)}">Vedi</button>`
          : `<span class="cell-muted">—</span>`;

        const geoLine = [r.provincia, r.regione, r.stato].filter(Boolean).join(" · ") || "Senza luogo";

        return `
          <tr>
            <td class="col-icon">${escapeHtml(r.iconEmoji)}</td>
            <td class="cell-place">${escapeHtml(r.luogo)}</td>
            <td class="cell-cat">${catPill}</td>
            <td class="cell-desc">${escapeHtml(r.descrizione || "—")}</td>
            <td class="cell-muted cell-prov">${escapeHtml(r.provincia || "—")}</td>
            <td class="cell-muted cell-reg">${escapeHtml(r.regione || "—")}</td>
            <td class="cell-muted cell-stato">${escapeHtml(r.stato || "—")}</td>
            <td class="cell-geo-mobile">${escapeHtml(geoLine)}</td>
            <td class="col-action">${mapBtn}</td>
          </tr>
        `;
      })
      .join("");
  }

  function exportFilteredCsv() {
    const includeIcona = state.rawRows.some((r) => Boolean(r.icona));
    const header = ["Luogo", "Categoria", "Descrizione", "Provincia", "Regione", "Stato", "Lat", "Lon"];
    if (includeIcona) header.push("Icona");

    const csvRows = [header];
    state.filteredRows.forEach((r) => {
      const row = [
        r.luogo,
        r.categoria,
        r.descrizione,
        r.provincia,
        r.regione,
        r.stato,
        r.hasCoords ? String(r.lat).replace(".", ",") : "-",
        r.hasCoords ? String(r.lon).replace(".", ",") : "-",
      ];
      if (includeIcona) row.push(r.icona || "");
      csvRows.push(row);
    });
    const csvContent =
      "\uFEFF" +
      csvRows
        .map((row) =>
          row
            .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
            .join(",")
        )
        .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "souvenir_filtrati.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Esportate ${state.filteredRows.length} righe in CSV`);
  }

  // ==========================================================================
  // Modale Statistiche
  // ==========================================================================
  function renderStatsModal() {
    const totalItems = state.rawRows.length;
    const totalCal = state.rawRows.filter((r) => r.catType === "calamita").length;
    const totalPal = state.rawRows.filter((r) => r.catType === "palla").length;
    const totalPlaces = state.places.length;

    const byCountry = new Map();
    const regionCounts = new Map();
    const byTheme = new Map();

    state.places.forEach((p) => {
      if (p.stato) byCountry.set(p.stato, (byCountry.get(p.stato) || 0) + p.total);
      if (p.stato === "Italia" && p.regione) {
        regionCounts.set(p.regione, (regionCounts.get(p.regione) || 0) + p.total);
      }
      const themeLabel = ICONS.THEMES[p.iconTheme]?.label || "Altro";
      const themeEmoji = ICONS.THEMES[p.iconTheme]?.emoji || "📍";
      const tk = `${themeEmoji} ${themeLabel}`;
      byTheme.set(tk, (byTheme.get(tk) || 0) + 1);
    });

    const visitedItRegions = ITALIAN_REGIONS.filter((r) => regionCounts.has(r)).length;
    const topCountries = Array.from(byCountry.entries()).sort((a, b) => b[1] - a[1]);
    const maxCountry = topCountries[0]?.[1] || 1;

    const topPlaces = [...state.places]
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
    const maxPlace = topPlaces[0]?.total || 1;

    const regionsHtml = ITALIAN_REGIONS.map((reg) => {
      const cnt = regionCounts.get(reg) || 0;
      const cls = cnt > 0 ? "visited" : "missing";
      const dataAttr = cnt > 0 ? `data-region-jump="${escapeHtml(reg)}"` : "";
      return `
        <div class="region-pill ${cls}" ${dataAttr} title="${cnt > 0 ? `Clicca per filtrare ${reg}` : "Non ancora visitata"}">
          <span>${cnt > 0 ? "✅" : "○"} ${escapeHtml(reg)}</span>
          <strong>${cnt || ""}</strong>
        </div>
      `;
    }).join("");

    const countriesHtml = topCountries
      .map(
        ([name, count]) => `
          <div class="bar-row">
            <div class="bar-head"><span>${escapeHtml(name)}</span><strong>${count}</strong></div>
            <div class="bar-track"><div class="bar-fill" style="width:${(count / maxCountry) * 100}%"></div></div>
          </div>
        `
      )
      .join("");

    const placesHtml = topPlaces
      .map(
        (p) => `
          <div class="bar-row">
            <div class="bar-head"><span>${escapeHtml(p.iconEmoji)} ${escapeHtml(p.luogo)}</span><strong>${p.total}</strong></div>
            <div class="bar-track"><div class="bar-fill" style="width:${(p.total / maxPlace) * 100}%"></div></div>
          </div>
        `
      )
      .join("");

    els.statsBody.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-value">${totalItems}</div>
          <div class="kpi-label">Souvenir totali (${totalCal} 🧲 · ${totalPal} 🎄)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-value">${totalPlaces}</div>
          <div class="kpi-label">Luoghi sulla mappa</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-value">${byCountry.size}</div>
          <div class="kpi-label">Paesi visitati</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-value">${visitedItRegions}/20</div>
          <div class="kpi-label">Regioni italiane</div>
        </div>
      </div>

      <div class="stats-section">
        <h3>🇮🇹 Regioni italiane (clicca una regione per filtrarla sulla mappa)</h3>
        <div class="regions-grid">${regionsHtml}</div>
      </div>

      <div class="stats-two-col">
        <div class="stats-section">
          <h3>🌍 Souvenir per Paese</h3>
          <div class="bar-list">${countriesHtml}</div>
        </div>
        <div class="stats-section">
          <h3>🏆 Luoghi con più souvenir</h3>
          <div class="bar-list">${placesHtml}</div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // Switching viste & drawer mobile
  // ==========================================================================
  function switchView(view) {
    state.currentView = view;
    const isMap = view === "map";
    els.mapView.classList.toggle("active", isMap);
    els.listView.classList.toggle("active", !isMap);
    els.tabMap.classList.toggle("active", isMap);
    els.tabList.classList.toggle("active", !isMap);
    els.tabMap.setAttribute("aria-selected", String(isMap));
    els.tabList.setAttribute("aria-selected", String(!isMap));

    if (isMap && map) {
      setTimeout(() => map.invalidateSize(), 60);
    }
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarBackdrop.classList.remove("open");
  }

  function openModal(modal) {
    modal.classList.remove("hidden");
  }

  function closeModal(modal) {
    modal.classList.add("hidden");
  }

  // ==========================================================================
  // Binding eventi
  // ==========================================================================
  function bindEvents() {
    // Tema
    els.btnToggleTheme.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    // Viste
    els.tabMap.addEventListener("click", () => switchView("map"));
    els.tabList.addEventListener("click", () => switchView("list"));

    // Pannello laterale (drawer su mobile, collassabile su desktop)
    els.btnToggleSidebar.addEventListener("click", () => {
      if (window.innerWidth <= 768) {
        els.sidebar.classList.toggle("open");
        els.sidebarBackdrop.classList.toggle("open");
      } else {
        els.sidebar.classList.toggle("collapsed");
        setTimeout(() => {
          if (map) map.invalidateSize();
        }, 260);
      }
    });
    els.btnCloseSidebar?.addEventListener("click", closeMobileSidebar);
    els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);
    els.btnMapRecenter?.addEventListener("click", () => centerDefaultView(true));

    // Ridimensionamento automatico su rotazione schermo / barra indirizzi mobile
    let resizeTimer = null;
    const handleViewportResize = () => {
      if (window.innerWidth > 768) {
        closeMobileSidebar();
      }
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (map && state.currentView === "map") {
          map.invalidateSize();
        }
      }, 150);
    };
    window.addEventListener("resize", handleViewportResize);
    window.addEventListener("orientationchange", handleViewportResize);

    // Ricerca sincronizzata
    const onSearch = (val) => {
      state.filters.query = val;
      if (els.searchInput.value !== val) els.searchInput.value = val;
      if (els.listSearchInput.value !== val) els.listSearchInput.value = val;
      applyFilters();
    };
    els.searchInput.addEventListener("input", (e) => onSearch(e.target.value));
    els.listSearchInput.addEventListener("input", (e) => onSearch(e.target.value));

    // Chip categorie (sincronizzati tra Mappa e Lista)
    document.querySelectorAll(".chip[data-category]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.category = btn.dataset.category;
        syncFilterControls();
        applyFilters();
      });
    });

    // Select Stato / Regione / Tema
    const onCountry = (val) => {
      state.filters.country = val;
      state.filters.region = "";
      populateFilterOptions();
      syncFilterControls();
      applyFilters();
      fitMapToPlaces(state.filteredPlaces, true);
    };
    els.filterCountry.addEventListener("change", (e) => onCountry(e.target.value));
    els.listFilterCountry.addEventListener("change", (e) => onCountry(e.target.value));

    const onRegion = (val) => {
      state.filters.region = val;
      syncFilterControls();
      applyFilters();
      fitMapToPlaces(state.filteredPlaces, true);
    };
    els.filterRegion.addEventListener("change", (e) => onRegion(e.target.value));
    els.listFilterRegion.addEventListener("change", (e) => onRegion(e.target.value));

    const onTheme = (val) => {
      state.filters.theme = val;
      syncFilterControls();
      applyFilters();
      fitMapToPlaces(state.filteredPlaces, true);
    };
    els.filterTheme.addEventListener("change", (e) => onTheme(e.target.value));
    els.listFilterTheme.addEventListener("change", (e) => onTheme(e.target.value));

    els.btnResetFilters.addEventListener("click", resetFilters);
    els.btnListReset.addEventListener("click", resetFilters);
    els.btnFitBounds.addEventListener("click", () => centerDefaultView(true));

    // Click luogo in sidebar
    els.placesList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-place-key]");
      if (!btn) return;
      focusPlaceOnMap(btn.dataset.placeKey);
    });

    // Toggle senza luogo
    els.btnToggleNonGeo.addEventListener("click", () => {
      const hidden = els.nonGeoList.classList.toggle("hidden");
      els.nonGeoChevron.textContent = hidden ? "▸" : "▾";
      els.btnToggleNonGeo.setAttribute("aria-expanded", String(!hidden));
    });

    // Tabella ordinabile e pulsante Vedi su mappa
    document.querySelectorAll(".catalog-table thead th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const k = th.dataset.sort;
        if (state.sort.key === k) {
          state.sort.dir = state.sort.dir === "asc" ? "desc" : "asc";
        } else {
          state.sort.key = k;
          state.sort.dir = "asc";
        }
        renderCatalogTable();
      });
    });

    els.catalogTableBody.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-jump-key]");
      if (!btn) return;
      focusPlaceOnMap(btn.dataset.jumpKey);
    });

    els.btnExportCsv.addEventListener("click", exportFilteredCsv);

    // Modale Statistiche
    els.btnOpenStats.addEventListener("click", () => {
      renderStatsModal();
      openModal(els.statsModal);
    });

    els.statsBody.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-region-jump]");
      if (!pill) return;
      state.filters = {
        query: "",
        category: "all",
        country: "Italia",
        region: pill.dataset.regionJump,
        theme: "",
      };
      populateFilterOptions();
      syncFilterControls();
      applyFilters();
      closeModal(els.statsModal);
      switchView("map");
      fitMapToPlaces(state.filteredPlaces, true);
    });

    // Ricarica dati live da config.js
    els.btnReloadData?.addEventListener("click", async () => {
      showToast("Aggiornamento dati in corso…");
      const result = await loadData(true);
      if (result.mode === "live") {
        showToast("Dati aggiornati da Google Fogli");
      } else if (result.mode === "local") {
        showToast("Dataset locale ricaricato");
      }
    });

    // Chiusura modali
    document.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", () => {
        const modal = document.getElementById(el.dataset.close);
        if (modal) closeModal(modal);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal(els.statsModal);
        closeMobileSidebar();
      }
    });
  }

  // ==========================================================================
  // Avvio
  // ==========================================================================
  function init() {
    if (CONFIG.APP_TITLE) {
      document.title = CONFIG.APP_TITLE;
      els.appTitle.textContent = CONFIG.APP_TITLE;
    }

    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || CONFIG.DEFAULT_THEME || "dark";
    applyTheme(savedTheme);
    updateExternalSheetLinks();
    initMap();
    bindEvents();
    loadData();
  }

  init();
})();
