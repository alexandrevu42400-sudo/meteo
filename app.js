// ============================================================
// Plateau Météo — logique de l'application
// ============================================================

const CITIES = [
  { id: "tence",   name: "Tence",                  lat: 45.0503, lon: 4.3374 },
  { id: "chambon", name: "Le Chambon-sur-Lignon",   lat: 45.0556, lon: 4.2947 },
  { id: "stchamond", name: "Saint-Chamond",         lat: 45.4767, lon: 4.5136 },
];

// Chaque modèle correspond à un hôte d'API Open-Meteo distinct.
const MODELS = [
  { id: "auto",        label: "Automatique (meilleur modèle)", host: "https://api.open-meteo.com/v1/forecast" },
  { id: "meteofrance", label: "Météo-France (AROME/ARPEGE)",   host: "https://api.open-meteo.com/v1/meteofrance" },
  { id: "icon",        label: "ICON (DWD, Allemagne)",         host: "https://api.open-meteo.com/v1/dwd-icon" },
  { id: "ecmwf",       label: "ECMWF (Europe)",                host: "https://api.open-meteo.com/v1/ecmwf" },
  { id: "gfs",         label: "GFS (NOAA, USA)",                host: "https://api.open-meteo.com/v1/gfs" },
  { id: "gem",         label: "GEM (Canada)",                   host: "https://api.open-meteo.com/v1/gem" },
];

const STORM_POINTS = [
  { name: "Le Puy-en-Velay", lat: 45.0430, lon: 3.8850 },
  { name: "Saint-Étienne",   lat: 45.4397, lon: 4.3872 },
  { name: "Tence",           lat: 45.0503, lon: 4.3374 },
  { name: "Lyon",            lat: 45.7640, lon: 4.8357 },
  { name: "Grenoble",        lat: 45.1885, lon: 5.7245 },
  { name: "Valence",         lat: 44.9334, lon: 4.8924 },
  { name: "Annecy",          lat: 45.8992, lon: 6.1294 },
  { name: "Chambéry",        lat: 45.5646, lon: 5.9178 },
  { name: "Clermont-Ferrand",lat: 45.7772, lon: 3.0870 },
  { name: "Vichy",           lat: 46.1275, lon: 3.4256 },
  { name: "Aurillac",        lat: 44.9284, lon: 2.4436 },
  { name: "Privas",          lat: 44.7355, lon: 4.5991 },
  { name: "Bourg-en-Bresse", lat: 46.2058, lon: 5.2258 },
  { name: "Roanne",          lat: 46.0367, lon: 4.0708 },
];

const state = {
  city: CITIES[0],
  model: MODELS[0],
  map: null,
  radarLayer: null,
  stormMarkers: [],
};

// ---------- Icônes météo (SVG, style Material) ----------
function icon(name, size) {
  size = size || 48;
  const s = `width="${size}" height="${size}" viewBox="0 0 48 48"`;
  const icons = {
    sun: `<svg ${s}><circle cx="24" cy="24" r="10" fill="#F3B14D"/><g stroke="#F3B14D" stroke-width="2.5" stroke-linecap="round">
      <line x1="24" y1="4" x2="24" y2="9"/><line x1="24" y1="39" x2="24" y2="44"/>
      <line x1="4" y1="24" x2="9" y2="24"/><line x1="39" y1="24" x2="44" y2="24"/>
      <line x1="9.5" y1="9.5" x2="13" y2="13"/><line x1="35" y1="35" x2="38.5" y2="38.5"/>
      <line x1="9.5" y1="38.5" x2="13" y2="35"/><line x1="35" y1="13" x2="38.5" y2="9.5"/>
      </g></svg>`,
    moon: `<svg ${s}><path d="M31 6a18 18 0 100 36 15 15 0 010-36z" fill="#7F8FA3"/></svg>`,
    cloud: `<svg ${s}><path d="M35 33H15a9 9 0 01-1-17.9A11 11 0 0135 17.5 8 8 0 0135 33z" fill="#8DA0B8"/></svg>`,
    cloudsun: `<svg ${s}><circle cx="16" cy="16" r="7" fill="#F0A02F"/>
      <path d="M37 34H19a8 8 0 01-1-15.9A10 10 0 0137 18.5 7.5 7.5 0 0137 34z" fill="#8DA0B8"/></svg>`,
    cloudmoon: `<svg ${s}><path d="M20 6a10 10 0 100 20 8 8 0 010-20z" fill="#7F8FA3"/>
      <path d="M37 34H19a8 8 0 01-1-15.9A10 10 0 0137 18.5 7.5 7.5 0 0137 34z" fill="#8DA0B8"/></svg>`,
    fog: `<svg ${s}><g stroke="#8DA0B8" stroke-width="3" stroke-linecap="round">
      <line x1="8" y1="17" x2="40" y2="17"/><line x1="4" y1="24" x2="44" y2="24"/>
      <line x1="8" y1="31" x2="40" y2="31"/></g></svg>`,
    rain: `<svg ${s}><path d="M35 26H15a9 9 0 01-1-17.9A11 11 0 0135 10.5 8 8 0 0135 26z" fill="#8DA0B8"/>
      <g stroke="#378ADD" stroke-width="2.5" stroke-linecap="round">
      <line x1="16" y1="32" x2="13" y2="40"/><line x1="24" y1="32" x2="21" y2="40"/><line x1="32" y1="32" x2="29" y2="40"/>
      </g></svg>`,
    snow: `<svg ${s}><path d="M35 26H15a9 9 0 01-1-17.9A11 11 0 0135 10.5 8 8 0 0135 26z" fill="#8DA0B8"/>
      <g stroke="#6FA8D6" stroke-width="2.5" stroke-linecap="round">
      <line x1="16" y1="32" x2="16" y2="40"/><line x1="12" y1="36" x2="20" y2="36"/>
      <line x1="32" y1="32" x2="32" y2="40"/><line x1="28" y1="36" x2="36" y2="36"/>
      </g></svg>`,
    storm: `<svg ${s}><path d="M35 22H15a9 9 0 01-1-17.9A11 11 0 0135 6.5 8 8 0 0135 22z" fill="#7A8DA3"/>
      <polygon points="25,26 15,40 22,40 19,48 33,32 25,32 28,26" fill="#D85A30"/></svg>`,
  };
  return icons[name] || icons.cloud;
}

function weatherIconName(code, isDay) {
  if ([95, 96, 99].includes(code)) return "storm";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain";
  if ([45, 48].includes(code)) return "fog";
  if ([1, 2].includes(code)) return isDay ? "cloudsun" : "cloudmoon";
  if (code === 3) return "cloud";
  return isDay ? "sun" : "moon";
}

const WEATHER_DESC = {
  0: "Ciel dégagé", 1: "Peu nuageux", 2: "Partiellement nuageux", 3: "Couvert",
  45: "Brouillard", 48: "Brouillard givrant",
  51: "Bruine légère", 53: "Bruine", 55: "Bruine forte",
  56: "Bruine verglaçante", 57: "Bruine verglaçante forte",
  61: "Pluie faible", 63: "Pluie", 65: "Pluie forte",
  66: "Pluie verglaçante", 67: "Pluie verglaçante forte",
  71: "Neige faible", 73: "Neige", 75: "Neige forte", 77: "Neige en grains",
  80: "Averses faibles", 81: "Averses", 82: "Averses violentes",
  85: "Averses de neige", 86: "Averses de neige fortes",
  95: "Orage", 96: "Orage avec grêle", 99: "Orage violent avec grêle",
};

// ---------- Sélecteurs ----------
function populateSelectors() {
  const citySelect = document.getElementById("citySelect");
  CITIES.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id; opt.textContent = c.name;
    citySelect.appendChild(opt);
  });
  citySelect.value = state.city.id;
  citySelect.addEventListener("change", () => {
    state.city = CITIES.find(c => c.id === citySelect.value);
    loadWeather();
  });

  const modelSelect = document.getElementById("modelSelect");
  MODELS.forEach(m => {
    const opt = document.createElement("option");
    opt.value = m.id; opt.textContent = m.label;
    modelSelect.appendChild(opt);
  });
  modelSelect.value = state.model.id;
  modelSelect.addEventListener("change", () => {
    state.model = MODELS.find(m => m.id === modelSelect.value);
    loadWeather();
    if (state.map) loadStormData();
  });
}

// ---------- Météo courante + horaire ----------
async function loadWeather() {
  const c = state.city;
  const url = `${state.model.host}?latitude=${c.lat}&longitude=${c.lon}` +
    `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,is_day` +
    `&hourly=temperature_2m,precipitation,weather_code,wind_speed_10m,relative_humidity_2m` +
    `&timezone=Europe%2FParis&forecast_days=3`;

  document.getElementById("nowDesc").textContent = "Chargement…";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    renderCurrent(data);
    renderHourly(data);
  } catch (err) {
    document.getElementById("nowDesc").textContent = "Données indisponibles";
    console.error("Erreur météo:", err);
  }
}

function renderCurrent(data) {
  const cur = data.current;
  const isDay = cur.is_day === 1;
  const iconName = weatherIconName(cur.weather_code, isDay);

  document.getElementById("nowCity").textContent = state.city.name;
  document.getElementById("nowIcon").innerHTML = icon(iconName, 64);
  document.getElementById("nowTemp").textContent = Math.round(cur.temperature_2m) + "°";
  document.getElementById("nowDesc").textContent = WEATHER_DESC[cur.weather_code] || "—";
  document.getElementById("nowFeels").textContent = Math.round(cur.apparent_temperature) + "°";
  document.getElementById("nowWind").textContent = Math.round(cur.wind_speed_10m) + " km/h";
  document.getElementById("nowHum").textContent = Math.round(cur.relative_humidity_2m) + "%";

  const now = new Date(cur.time);
  const dayLabel = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const timeLabel = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  document.getElementById("nowDaytime").textContent = `${dayLabel} · ${timeLabel}`;
}

function renderHourly(data) {
  const list = document.getElementById("hourlyList");
  list.innerHTML = "";
  const hourly = data.hourly;
  const nowTime = new Date(data.current.time);
  let startIdx = hourly.time.findIndex(t => new Date(t) >= nowTime);
  if (startIdx < 0) startIdx = 0;

  const count = 24;
  for (let i = startIdx; i < Math.min(startIdx + count, hourly.time.length); i++) {
    const t = new Date(hourly.time[i]);
    const hour = t.getHours();
    const isDay = hour >= 7 && hour < 21;
    const code = hourly.weather_code[i];
    const precip = hourly.precipitation[i];
    const wind = hourly.wind_speed_10m[i];
    const hum = hourly.relative_humidity_2m[i];
    const temp = hourly.temperature_2m[i];

    // Heure au format "17h" — on construit la chaîne nous-mêmes plutôt que
    // de compter sur toLocaleTimeString, dont le format ("17h" ou "17 h"
    // selon le navigateur) provoquait le doublon "17hh" une fois qu'on
    // ajoutait notre propre "h" derrière.
    const hourLabel = i === startIdx ? "Maint." : hour + "h";

    const row = document.createElement("div");
    row.className = "hour-row" + (i === startIdx ? " now" : "");
    row.innerHTML = `
      <span class="h-time">${hourLabel}</span>
      <span class="h-icon">${icon(weatherIconName(code, isDay), 26)}</span>
      <span class="h-precip ${precip > 0 ? "" : "zero"}">${precip > 0 ? precip.toFixed(1) + " mm" : "–"}</span>
      <span class="h-wind">${Math.round(wind)} km/h</span>
      <span class="h-hum">${Math.round(hum)}%</span>
      <span class="h-temp">${Math.round(temp)}°</span>
    `;
    list.appendChild(row);
  }
}

// ---------- Navigation ----------
function setupNav() {
  const buttons = { home: document.getElementById("navHome"), storm: document.getElementById("navStorm") };
  const views = { home: document.getElementById("view-home"), storm: document.getElementById("view-storm") };

  function go(name) {
    Object.keys(buttons).forEach(k => {
      buttons[k].classList.toggle("active", k === name);
      views[k].classList.toggle("active", k === name);
    });
    if (name === "storm") {
      requestAnimationFrame(() => {
        initStormMap();
        setTimeout(() => state.map && state.map.invalidateSize(), 50);
      });
    }
  }
  buttons.home.addEventListener("click", () => go("home"));
  buttons.storm.addEventListener("click", () => go("storm"));
}

// ---------- Page Orages ----------
function initStormMap() {
  if (state.map) { loadStormData(); return; }

  state.map = L.map("storm-map", { zoomControl: true, attributionControl: true })
    .setView([45.4, 4.7], 7);

  L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: "abcd",
    maxZoom: 19,
  }).addTo(state.map);

  loadStormData();
  document.getElementById("stormRefresh").addEventListener("click", loadStormData);
}

async function loadStormData() {
  const loading = document.getElementById("stormLoading");
  loading.style.display = "flex";
  loading.textContent = "Actualisation…";

  try {
    await Promise.all([loadRadar(), loadStormMarkers()]);
    document.getElementById("stormUpdated").textContent =
      "Mis à jour à " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  } catch (err) {
    console.error("Erreur carte orages:", err);
  } finally {
    loading.style.display = "none";
  }
}

async function loadRadar() {
  const res = await fetch("https://api.rainviewer.com/public/weather-maps.json");
  const data = await res.json();
  const frames = data.radar && data.radar.past ? data.radar.past : [];
  if (!frames.length) return;
  const last = frames[frames.length - 1];
  const url = `https://tilecache.rainviewer.com${last.path}/256/{z}/{x}/{y}/2/1_1.png`;

  if (state.radarLayer) state.map.removeLayer(state.radarLayer);
  state.radarLayer = L.tileLayer(url, { opacity: 0.55, maxZoom: 12 }).addTo(state.map);
}

async function loadStormMarkers() {
  const lats = STORM_POINTS.map(p => p.lat).join(",");
  const lons = STORM_POINTS.map(p => p.lon).join(",");
  const url = `${state.model.host}?latitude=${lats}&longitude=${lons}` +
    `&current=weather_code,precipitation,wind_speed_10m&timezone=Europe%2FParis`;

  const res = await fetch(url);
  const data = await res.json();
  const results = Array.isArray(data) ? data : [data];

  state.stormMarkers.forEach(m => state.map.removeLayer(m));
  state.stormMarkers = [];

  results.forEach((entry, i) => {
    const point = STORM_POINTS[i];
    const cur = entry.current;
    if (!cur) return;
    const isStorm = [95, 96, 99].includes(cur.weather_code);
    const isHeavyRain = [65, 67, 82].includes(cur.weather_code) || cur.precipitation >= 4;
    if (!isStorm && !isHeavyRain) return;

    const color = isStorm ? "#FF6E4A" : "#6FB3E0";
    const marker = L.circleMarker([point.lat, point.lon], {
      radius: isStorm ? 10 : 7,
      color: color,
      weight: 2,
      fillColor: color,
      fillOpacity: 0.55,
    }).addTo(state.map);

    marker.bindPopup(
      `<strong>${point.name}</strong><br>${WEATHER_DESC[cur.weather_code] || ""}` +
      (cur.precipitation ? `<br>${cur.precipitation.toFixed(1)} mm/h` : "") +
      `<br>Vent ${Math.round(cur.wind_speed_10m)} km/h`
    );

    if (isStorm) {
      marker.setStyle({ className: "pulse-marker" });
    }
    state.stormMarkers.push(marker);
  });
}

// ---------- Init ----------
populateSelectors();
setupNav();
loadWeather();
setInterval(loadWeather, 10 * 60 * 1000); // rafraîchit toutes les 10 min
