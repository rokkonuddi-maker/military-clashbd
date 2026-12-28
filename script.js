"use strict";

/*
 * Military Clash — Stage 2 foundation
 * Important: the country figures below are inherited from the previous site
 * dataset and are displayed with their existing source notes. Verify each
 * original publication and reporting definition before treating them as final.
 * Unknown inventory fields remain null. No values are fabricated.
 */

const CONFIG = {
  SUPPORT_URL: "",
  CONTACT_EMAIL: ""
};

const SOURCES = {
  sipri: "https://www.sipri.org/publications/2026/sipri-fact-sheets/trends-world-military-expenditure-2025",
  orbis: "https://learnorbis.com/world/rankings/military-spending",
  personnel: "https://en.wikipedia.org/wiki/List_of_countries_by_number_of_military_and_paramilitary_personnel"
};

const checkedDate = "23 Dec 2026";
const budget = (value, url = SOURCES.sipri, label = "SIPRI") => ({
  value, unit: "US$ billion", url, label, year: "2025", checked: checkedDate
});
const staff = (value) => ({
  value, unit: "people", url: SOURCES.personnel,
  label: "IISS figures as listed on Wikipedia",
  year: "IISS 2024–2026 editions", checked: "Page copy of 30 Nov 2026"
});

/*
 * This is deliberately a small, transparent starter dataset.
 * Do not interpret the entries as a complete global ranking.
 * A zero is only used where the existing dataset explicitly supplied zero;
 * it should be rechecked before publication.
 */
const COUNTRIES = [
  { name: "Bangladesh", code: "BD", flag: "🇧🇩", region: "South Asia",
    budget: { ...budget(3.8, SOURCES.orbis, "SIPRI via Orbis"), year: "2025" },
    active: staff(171250), reserve: null },
  { name: "China", code: "CN", flag: "🇨🇳", region: "East Asia",
    budget: { ...budget(336), label: "SIPRI estimate" },
    active: staff(2035000), reserve: staff(510000) },
  { name: "India", code: "IN", flag: "🇮🇳", region: "South Asia",
    budget: budget(92.1), active: staff(1500700), reserve: staff(1155000) },
  { name: "Pakistan", code: "PK", flag: "🇵🇰", region: "South Asia",
    budget: budget(11.9), active: staff(660000), reserve: staff(550000) },
  { name: "United States", code: "US", flag: "🇺🇸", region: "North America",
    budget: budget(954), active: staff(1340150), reserve: staff(804800) }
];

const FIELDS = [
  ["budget", "Defence expenditure"],
  ["active", "Active personnel"],
  ["reserve", "Reserve personnel"],
  ["aircraft", "Aircraft inventory"],
  ["fighters", "Fighter aircraft"],
  ["transport", "Transport aircraft"],
  ["helicopters", "Helicopters"],
  ["tanks", "Tanks"],
  ["armoured", "Armoured vehicles"],
  ["vessels", "Naval vessels"],
  ["submarines", "Submarines"]
];

const EQUIPMENT = [
  ["Fighter aircraft", "F-16 Fighting Falcon", "General Dynamics F-16 Fighting Falcon", "United States", "General Dynamics / Lockheed Martin"],
  ["Bombers", "B-52 Stratofortress", "Boeing B-52 Stratofortress", "United States", "Boeing"],
  ["Transport aircraft", "C-130J Super Hercules", "Lockheed Martin C-130J Super Hercules", "United States", "Lockheed Martin"],
  ["Helicopters", "Mi-17", "Mil Mi-17", "Soviet Union / Russia", "Mil design bureau"],
  ["Tanks", "T-90", "T-90", "Russia", "Uralvagonzavod"],
  ["Armoured fighting vehicles", "BTR-80", "BTR-80", "Soviet Union", "Arzamas Machine-Building Plant"],
  ["Artillery", "CAESAR", "CAESAR self-propelled howitzer", "France", "KNDS France"],
  ["Missiles", "BrahMos", "BrahMos", "India / Russia", "BrahMos Aerospace"],
  ["Aircraft carriers", "Nimitz class", "Nimitz-class aircraft carrier", "United States", "Newport News Shipbuilding"],
  ["Submarines", "Type 039A", "Type 039A submarine", "China", "Chinese shipyards"],
  ["Destroyers", "Arleigh Burke class", "Arleigh Burke-class destroyer", "United States", "Bath Iron Works / Ingalls"],
  ["Frigates", "Type 054A", "Type 054A frigate", "China", "Chinese shipyards"],
  ["Drones", "Bayraktar TB2", "Baykar Bayraktar TB2", "Türkiye", "Baykar"]
].map(([category, name, wikiTitle, origin, manufacturer]) => ({
  category, name, wikiTitle, origin, manufacturer
}));

const UPDATES = [
  {
    date: "27 April 2026",
    category: "Defence budgets",
    title: "SIPRI: world military expenditure reached US$2,887 billion in 2025",
    url: SOURCES.sipri
  },
  {
    date: "24 February 2026",
    category: "International security",
    title: "The Military Balance 2026",
    url: "https://www.iiss.org/publications/the-military-balance/"
  }
];

const MCPI_WEIGHTS = {
  manpower: 0.15,
  airpower: 0.20,
  landForces: 0.20,
  navalForces: 0.15,
  defenceExpenditure: 0.15,
  logisticsGeography: 0.10,
  naturalResources: 0.05
};

const $ = id => document.getElementById(id);
const escapeHTML = value => String(value).replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));
const unavailable = '<span class="na">Data unavailable</span>';
const wikiURL = title => "https://en.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));

function formatMetric(key, datum) {
  if (!datum || datum.value === null || datum.value === undefined || !Number.isFinite(Number(datum.value))) {
    return unavailable;
  }
  const value = Number(datum.value);
  if (key === "budget") return `US$${value.toLocaleString("en-US", { maximumFractionDigits: 1 })} billion`;
  return `${value.toLocaleString("en-US")} ${key === "active" || key === "reserve" ? "people" : "units"}`;
}

function sourceMarkup(datum) {
  if (!datum) return "";
  return `<small class="src"><a href="${escapeHTML(datum.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(datum.label)}</a>. Reporting: ${escapeHTML(datum.year)}. Checked: ${escapeHTML(datum.checked)}.</small>`;
}

function renderFeatured() {
  const totalCountries = COUNTRIES.length;
  const figures = [
    { label: "Countries in this dataset", value: totalCountries, note: "Starter dataset; not global coverage" },
    { label: "Metrics tracked", value: FIELDS.length, note: "Includes fields currently unavailable" },
    { label: "Equipment reference entries", value: EQUIPMENT.length, note: "Reference catalogue, not national inventories" }
  ];
  $("featured").innerHTML = figures.map(item => `
    <article class="stat-card">
      <span class="big">${item.value}</span>
      <strong>${escapeHTML(item.label)}</strong>
      <small class="meta">${escapeHTML(item.note)}</small>
    </article>`).join("");
}

let sortState = { key: "name", direction: 1 };

function renderTable() {
  const query = ($("filter").value || "").trim().toLowerCase();
  const region = $("region").value;
  const rows = COUNTRIES.filter(country =>
    country.name.toLowerCase().includes(query) && (!region || country.region === region)
  ).sort((a, b) => {
    if (sortState.key === "name") return sortState.direction * a.name.localeCompare(b.name);
    const av = a[sortState.key]?.value;
    const bv = b[sortState.key]?.value;
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    return sortState.direction * (Number(av) - Number(bv));
  });

  const headers = [["name", "Country"], ...FIELDS.slice(0, 3)];
  $("table").innerHTML = `
    <thead><tr>${headers.map(([key, label]) => `
      <th scope="col"><button type="button" data-sort="${key}" aria-label="Sort by ${escapeHTML(label)}">${escapeHTML(label)}${sortState.key === key ? (sortState.direction === 1 ? " ↑" : " ↓") : ""}</button></th>
    `).join("")}</tr></thead>
    <tbody>${rows.length ? rows.map(country => `
      <tr>
        <th scope="row">${country.flag} ${escapeHTML(country.name)}</th>
        <td>${formatMetric("budget", country.budget)}${sourceMarkup(country.budget)}</td>
        <td>${formatMetric("active", country.active)}${sourceMarkup(country.active)}</td>
        <td>${formatMetric("reserve", country.reserve)}${sourceMarkup(country.reserve)}</td>
      </tr>`).join("") : `<tr><td colspan="4">No countries match your filter.</td></tr>`}
    </tbody>`;
}

function populateControls() {
  const regions = [...new Set(COUNTRIES.map(c => c.region))].sort();
  $("region").innerHTML = '<option value="">All regions</option>' + regions.map(r =>
    `<option value="${escapeHTML(r)}">${escapeHTML(r)}</option>`).join("");

  const options = COUNTRIES.map(c =>
    `<option value="${escapeHTML(c.code)}">${c.flag} ${escapeHTML(c.name)}</option>`).join("");
  $("a").innerHTML = options;
  $("b").innerHTML = options;
  $("a").value = COUNTRIES[0]?.code || "";
  $("b").value = COUNTRIES.find(c => c.code === "IN")?.code || COUNTRIES[1]?.code || "";
}

function renderDirectory() {
  $("directory").innerHTML = COUNTRIES.map(country => `
    <article class="country-card">
      <h3>${country.flag} ${escapeHTML(country.name)}</h3>
      <p class="meta">${escapeHTML(country.region)}</p>
      <p>Defence expenditure: <strong>${formatMetric("budget", country.budget)}</strong></p>
      <button type="button" data-country="${escapeHTML(country.code)}">View profile</button>
    </article>`).join("");
}

function renderProfile(code) {
  const country = COUNTRIES.find(c => c.code === code);
  if (!country) return;
  $("profile").innerHTML = `
    <article class="result-card">
      <h3>${country.flag} ${escapeHTML(country.name)}</h3>
      <p class="meta">${escapeHTML(country.region)}</p>
      ${FIELDS.map(([key, label]) => `
        <div class="profile-metric"><strong>${escapeHTML(label)}:</strong> ${formatMetric(key, country[key])}${sourceMarkup(country[key])}</div>
      `).join("")}
      <p><a href="${wikiURL(country.name)}" target="_blank" rel="noopener noreferrer">Read the ${escapeHTML(country.name)} article on English Wikipedia</a></p>
    </article>`;
}

function renderComparison() {
  const first = COUNTRIES.find(c => c.code === $("a").value);
  const second = COUNTRIES.find(c => c.code === $("b").value);
  if (!first || !second) {
    $("comparison").innerHTML = `<p class="na">Choose two countries to compare.</p>`;
    return;
  }
  const makeSide = country => `
    <div class="compare-country">
      <h3>${country.flag} ${escapeHTML(country.name)}</h3>
      ${FIELDS.map(([key, label]) => `
        <div class="compare-row">
          <strong>${escapeHTML(label)}</strong>
          <span class="compare-value">${formatMetric(key, country[key])}${sourceMarkup(country[key])}</span>
        </div>`).join("")}
    </div>`;
  $("comparison").innerHTML = `<div class="comparison-grid">${makeSide(first)}${makeSide(second)}</div>`;
}

function renderEquipment() {
  const query = ($("eqSearch").value || "").trim().toLowerCase();
  const category = $("eqCat").value;
  const items = EQUIPMENT.filter(item =>
    (!category || item.category === category) &&
    [item.name, item.category, item.origin, item.manufacturer].join(" ").toLowerCase().includes(query)
  );
  $("eqList").innerHTML = items.length ? items.map((item, index) => `
    <article class="equipment-card">
      <p class="eyebrow">${escapeHTML(item.category)}</p>
      <h3>${escapeHTML(item.name)}</h3>
      <p class="meta">Origin: ${escapeHTML(item.origin)}</p>
      <p class="meta">Manufacturer: ${escapeHTML(item.manufacturer)}</p>
      <button type="button" data-equipment="${EQUIPMENT.indexOf(item)}">Read overview</button>
    </article>`).join("") : `<p>No equipment entries match your search.</p>`;
}

function showEquipment(index) {
  const item = EQUIPMENT[index];
  if (!item) return;
  $("eqDetail").innerHTML = `
    <article class="result-card">
      <h3>${escapeHTML(item.name)}</h3>
      <p><strong>Category:</strong> ${escapeHTML(item.category)}</p>
      <p><strong>Origin:</strong> ${escapeHTML(item.origin)}</p>
      <p><strong>Manufacturer:</strong> ${escapeHTML(item.manufacturer)}</p>
      <p><a href="${wikiURL(item.wikiTitle)}" target="_blank" rel="noopener noreferrer">Read the public reference article</a></p>
      <small class="meta">This is a general reference entry. It does not represent a verified inventory count or operational assessment.</small>
    </article>`;
}

function renderUpdates() {
  $("updates").innerHTML = UPDATES.map(item => `
    <article class="update-card">
      <p class="eyebrow">${escapeHTML(item.category)}</p>
      <h3>${escapeHTML(item.title)}</h3>
      <p class="meta">${escapeHTML(item.date)}</p>
      <a href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">Open publication</a>
    </article>`).join("");
}

/* Wikipedia REST summary search: used for contextual discovery, not as a
   source of unverified numerical military statistics. */
const requestCache = new Map();
async function fetchJSON(url) {
  if (requestCache.has(url)) return requestCache.get(url);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { "Accept": "application/json" } });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    const data = await response.json();
    requestCache.set(url, data);
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

async function runSearch(event) {
  event.preventDefault();
  const query = $("q").value.trim();
  if (!query) return;
  $("results").innerHTML = `<p class="meta">Searching English Wikipedia…</p>`;
  try {
    const url = `https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(query)}&limit=5`;
    const data = await fetchJSON(url);
    const pages = data.pages || [];
    if (!pages.length) {
      $("results").innerHTML = `<p>No matching Wikipedia pages were found. Try a different search phrase.</p>`;
      return;
    }
    $("results").innerHTML = pages.map(page => `
      <article class="result-card">
        <a href="https://en.wikipedia.org/wiki/${encodeURIComponent(page.key)}" target="_blank" rel="noopener noreferrer">${escapeHTML(page.title)}</a>
        <p>${escapeHTML(page.description || page.excerpt || "Open the article for details.")}</p>
      </article>`).join("");
  } catch (error) {
    $("results").innerHTML = `<p role="status">Search is temporarily unavailable. You can <a href="https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(query)}" target="_blank" rel="noopener noreferrer">search Wikipedia directly</a>.</p>`;
  }
}

function setupSupport() {
  const donate = $("donate");
  if (CONFIG.SUPPORT_URL && /^https:\/\/[^ ]+$/i.test(CONFIG.SUPPORT_URL)) {
    donate.href = CONFIG.SUPPORT_URL;
    donate.hidden = false;
  }
  $("adBtn").addEventListener("click", () => {
    $("adStatus").textContent = CONFIG.SUPPORT_URL
      ? "Use the voluntary support link beside this button. No advertisement is played by this website."
      : "No ad network or payment service is connected. Add a trusted support URL in CONFIG.SUPPORT_URL in script.js if you want to enable voluntary support.";
  });
}

function setupEvents() {
  $("menu").addEventListener("click", () => {
    const isOpen = $("nav").classList.toggle("open");
    $("menu").setAttribute("aria-expanded", String(isOpen));
  });
  $("nav").addEventListener("click", event => {
    if (event.target.closest("a")) {
      $("nav").classList.remove("open");
      $("menu").setAttribute("aria-expanded", "false");
    }
  });
  $("filter").addEventListener("input", renderTable);
  $("region").addEventListener("change", renderTable);
  $("table").addEventListener("click", event => {
    const button = event.target.closest("[data-sort]");
    if (!button) return;
    const key = button.dataset.sort;
    sortState = { key, direction: sortState.key === key ? -sortState.direction : 1 };
    renderTable();
  });
  $("directory").addEventListener("click", event => {
    const button = event.target.closest("[data-country]");
    if (button) {
      renderProfile(button.dataset.country);
      $("profile").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
  $("a").addEventListener("change", renderComparison);
  $("b").addEventListener("change", renderComparison);
  $("eqSearch").addEventListener("input", renderEquipment);
  $("eqCat").addEventListener("change", renderEquipment);
  $("eqList").addEventListener("click", event => {
    const button = event.target.closest("[data-equipment]");
    if (button) showEquipment(Number(button.dataset.equipment));
  });
  $("searchForm").addEventListener("submit", runSearch);
}

function init() {
  $("year").textContent = new Date().getFullYear();
  renderFeatured();
  populateControls();
  renderTable();
  renderDirectory();
  renderComparison();
  renderEquipment();
  renderUpdates();
  setupSupport();
  setupEvents();

  const categories = [...new Set(EQUIPMENT.map(item => item.category))].sort();
  $("eqCat").innerHTML = '<option value="">All categories</option>' + categories.map(category =>
    `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  renderEquipment();

  if (COUNTRIES[0]) renderProfile(COUNTRIES[0].code);
}

document.addEventListener("DOMContentLoaded", init);
