"use strict";
// ===== Settings: fill these in =====
const CONFIG = {
  AD_UNIT: "",        // Google Ad Manager rewarded ad unit path, e.g. "/1234567/rewarded"
  SUPPORT_URL: "",    // voluntary support page (https://...)
  CONTACT_EMAIL: ""
};

// ===== Data (null = "Data unavailable") =====
const SIPRI = "https://www.sipri.org/publications/2026/sipri-fact-sheets/trends-world-military-expenditure-2025";
const ORBIS = "https://learnorbis.com/world/rankings/military-spending";
const IISS = "https://en.wikipedia.org/wiki/List_of_countries_by_number_of_military_and_paramilitary_personnel";
const BUDGET = (v, url = SIPRI, label = "SIPRI") => ({v, url, label, year:"2025", checked:"23 Dec 2026"});
const STAFF = v => ({v, url:IISS, label:"IISS via Wikipedia", year:"IISS 2024–2026 editions", checked:"Page copy of 30 Nov 2026"});

// To add a country, copy one line and replace every value and source.
const COUNTRIES = [
 {name:"Bangladesh",code:"BD",flag:"🇧🇩",region:"South Asia",budget:BUDGET(3.8,ORBIS,"SIPRI via Orbis"),active:STAFF(171250),reserve:STAFF(0)},
 {name:"China",code:"CN",flag:"🇨🇳",region:"East Asia",budget:{...BUDGET(336),label:"SIPRI estimate"},active:STAFF(2035000),reserve:STAFF(510000)},
 {name:"India",code:"IN",flag:"🇮🇳",region:"South Asia",budget:BUDGET(92.1),active:STAFF(1500700),reserve:STAFF(1155000)},
 {name:"Pakistan",code:"PK",flag:"🇵🇰",region:"South Asia",budget:BUDGET(11.9),active:STAFF(660000),reserve:STAFF(550000)},
 {name:"United States",code:"US",flag:"🇺🇸",region:"North America",budget:BUDGET(954),active:STAFF(1340150),reserve:STAFF(804800)}
];
const FIELDS = [
 ["budget","Defence expenditure"],["active","Active personnel"],["reserve","Reserve personnel"],
 ["aircraft","Aircraft inventory"],["fighters","Fighter aircraft"],["transport","Transport aircraft"],["helicopters","Helicopters"],
 ["tanks","Tanks"],["armoured","Armoured vehicles"],["vessels","Naval vessels"],["submarines","Submarines"]
];
const EQUIPMENT = [ // [category, name, Wikipedia title, origin, maker]
 ["Fighter aircraft","F-16","General Dynamics F-16 Fighting Falcon","United States","General Dynamics / Lockheed Martin"],
 ["Bombers","B-52","Boeing B-52 Stratofortress","United States","Boeing"],
 ["Transport aircraft","C-130J","Lockheed Martin C-130J Super Hercules","United States","Lockheed Martin"],
 ["Helicopters","Mi-17","Mil Mi-17","Soviet Union / Russia","Mil design; Kazan and Ulan-Ude plants"],
 ["Tanks","T-90","T-90","Russia","Uralvagonzavod"],
 ["Armoured fighting vehicles","BTR-80","BTR-80","Soviet Union","Arzamas Machine-Building Plant"],
 ["Artillery","CAESAr","CAESAR self-propelled howitzer","France","KNDS France (formerly Nexter)"],
 ["Missiles","BrahMos","BrahMos","India / Russia","BrahMos Aerospace"],
 ["Aircraft carriers","Nimitz class","Nimitz-class aircraft carrier","United States","Newport News Shipbuilding"],
 ["Submarines","Type 039A","Type 039A submarine","China","Chinese state shipyards"],
 ["Destroyers","Arleigh Burke class","Arleigh Burke-class destroyer","United States","Bath Iron Works; Ingalls"],
 ["Frigates","Type 054A","Type 054A frigate","China","Chinese state shipyards"],
 ["Drones","Bayraktar TB2","Baykar Bayraktar TB2","Turkey","Baykar"]
];
const UPDATES = [
 ["27 April 2026","Defence budgets","SIPRI: world military spending reached $2,887 billion in 2025",SIPRI],
 ["24 February 2026","International security","IISS published The Military Balance 2026","https://books.google.com/books?id=hJvEEQAAQBAJ"]
];

// ===== Helpers =====
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const NA = '<span class="na">Data unavailable</span>';
const fmt = (k, d) => !d ? NA : k === "budget" ? `US$${d.v} billion` : `${d.v.toLocaleString("en-US")} personnel`;
const source = d => d ? `<small class="src"><a href="${d.url}" target="_blank" rel="noopener">${d.label}</a>. Data: ${d.year}. Checked: ${d.checked}</small>` : "";
const wikiLink = t => "https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g, "_"));

// ===== Wikipedia, with caching and timeout =====
const cache = new Map();
async function getJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(url, {signal: ctl.signal});
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    cache.set(url, data);
    return data;
  } finally { clearTimeout(t); }
}
async function showSummary(el, title) {
  el.dataset.title = title;
  el.innerHTML = "<p>Loading from Wikipedia…</p>";
  try {
    const d = await getJSON("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title));
    if (el.dataset.title !== title) return;
    el.innerHTML = (d.thumbnail ? `<img src="${esc(d.thumbnail.source)}" alt="${esc(d.title)}" loading="lazy">` : "") +
      `<p>${esc(d.extract || "No summary available.")}</p><p><a href="${wikiLink(title)}" target="_blank" rel="noopener">Read on Wikipedia and check image licence</a></p>`;
  } catch {
    if (el.dataset.title === title) el.innerHTML = `<p>Wikipedia could not be reached. Check your connection or <a href="${wikiLink(title)}" target="_blank" rel="noopener">open the article</a>.</p>`;
  }
}

// ===== Statistics table =====
let sort = {key:"name", dir:1};
function renderTable() {
  const term = $("filter").value.trim().toLowerCase(), region = $("region").value;
  const rows = COUNTRIES.filter(c => c.name.toLowerCase().includes(term) && (!region || c.region === region))
    .sort((a, b) => {
      if (sort.key === "name") return sort.dir * a.name.localeCompare(b.name);
      const x = a[sort.key]?.v, y = b[sort.key]?.v;
      if (x == null || y == null) return (x == null) - (y == null);
      return sort.dir * (x - y);
    });
  const cols = [["name","Country"],["budget","Expenditure"],["active","Active"],["aircraft","Aircraft"],["land","Land forces"],["vessels","Naval forces"]];
  $("table").innerHTML = "<thead><tr>" + cols.map(([k, l]) => `<th aria-sort="${sort.key === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}"><button data-sort="${k}">${l} ↕</button></th>`).join("") + "</tr></thead><tbody>" +
    (rows.map(c => `<tr><td>${c.flag} <a href="#countries" data-country="${c.code}">${c.name}</a></td>` +
      cols.slice(1).map(([k]) => `<td>${fmt(k, c[k])}${source(c[k])}</td>`).join("") + "</tr>").join("") ||
      '<tr><td colspan="6">No country matches. Clear the filter to see all.</td></tr>') + "</tbody>";
}

// ===== Profiles =====
function showProfile(code) {
  const c = COUNTRIES.find(x => x.code === code);
  const search = q => `<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(c.name + " " + q)}" target="_blank" rel="noopener">Search Wikipedia</a>`;
  $("profile").innerHTML = `<div class="card"><h3>${c.flag} ${c.name}</h3><div id="intro"></div>
   <div class="scroll"><table>${FIELDS.map(([k, l]) => `<tr><th>${l}</th><td>${fmt(k, c[k])}${source(c[k])}</td></tr>`).join("")}</table></div>
   <ul>${["Army","Navy","Air Force","Defence industry","Military equipment","Military news"].map(t => `<li>${t}: ${search(t)}</li>`).join("")}</ul></div>`;
  showSummary($("intro"), c.name);
}

// ===== Comparison =====
function renderComparison() {
  const a = COUNTRIES.find(c => c.code === $("a").value), b = COUNTRIES.find(c => c.code === $("b").value);
  if (a === b) { $("comparison").innerHTML = "<p>Choose two different countries.</p>"; return; }
  const cell = (c, k, max) => `<td>${fmt(k, c[k])}${c[k] ? `<div class="track" aria-hidden="true"><i style="width:${max ? c[k].v / max * 100 : 0}%"></i></div>` : ""}${source(c[k])}</td>`;
  $("comparison").innerHTML = `<div class="scroll"><table><tr><th>Measure</th><th>${a.flag} ${a.name}</th><th>${b.flag} ${b.name}</th></tr>` +
    FIELDS.map(([k, l]) => { const max = Math.max(a[k]?.v || 0, b[k]?.v || 0); return `<tr><th>${l}</th>${cell(a, k, max)}${cell(b, k, max)}</tr>`; }).join("") + "</table></div>";
}

// ===== Equipment =====
function renderEquipment() {
  const term = $("eqSearch").value.trim().toLowerCase(), cat = $("eqCat").value;
  $("eqList").innerHTML = EQUIPMENT.map((e, i) => ({e, i}))
    .filter(({e}) => (!cat || e[0] === cat) && e.join(" ").toLowerCase().includes(term))
    .map(({e, i}) => `<article class="card"><h3>${e[1]}</h3><span class="meta">${e[0]}<br>Origin: ${e[3]}<br>Maker: ${e[4]}</span><button class="alt" data-eq="${i}">View details</button></article>`).join("") || "<p>No equipment matches your search.</p>";
}

// ===== Site search =====
async function siteSearch(ev) {
  ev.preventDefault();
  const q = $("q").value.trim(), box = $("results");
  if (!q) return;
  const local = COUNTRIES.filter(c => c.name.toLowerCase().includes(q.toLowerCase()))
    .map(c => `<li><a href="#countries" data-country="${c.code}">${c.name} profile</a></li>`).join("");
  box.innerHTML = `<ul>${local}</ul><p>Searching Wikipedia…</p>`;
  try {
    const d = await getJSON("https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=5&srsearch=" + encodeURIComponent(q));
    const hits = d.query.search.map(h => `<li><a href="${wikiLink(h.title)}" target="_blank" rel="noopener">${esc(h.title)}</a> (Wikipedia)</li>`).join("");
    box.innerHTML = local || hits ? `<ul>${local}${hits}</ul>` : "<p>Nothing found. Try another spelling.</p>";
  } catch { box.innerHTML = `<ul>${local}</ul><p>Wikipedia search failed. Check your connection and try again.</p>`; }
}

// ===== Rewarded ad (Google Publisher Tag) =====
// The thank-you appears only after Google fires rewardedSlotGranted.
function watchAd() {
  const status = $("adStatus"), btn = $("adBtn");
  if (!CONFIG.AD_UNIT) { status.textContent = "Ads are not set up yet (publisher ad unit required). No ad was shown."; return; }
  btn.disabled = true; status.textContent = "Loading advertisement…";
  let slot, granted = false, ready = false, timer;
  const listeners = [];
  const done = msg => {
    clearTimeout(timer); btn.disabled = false; status.innerHTML = msg;
    listeners.forEach(([n, f]) => googletag.pubads().removeEventListener(n, f));
    if (slot) googletag.destroySlots([slot]);
  };
  const run = () => googletag.cmd.push(() => {
    slot = googletag.defineOutOfPageSlot(CONFIG.AD_UNIT, googletag.enums.OutOfPageFormat.REWARDED);
    if (!slot) return done("Rewarded ads are not supported on this page or device.");
    slot.addService(googletag.pubads());
    const on = (n, f) => { const h = e => e.slot === slot && f(e); googletag.pubads().addEventListener(n, h); listeners.push([n, h]); };
    on("rewardedSlotReady", e => { ready = true; clearTimeout(timer); e.makeRewardedVisible(); });
    on("rewardedSlotGranted", () => { granted = true; });
    on("rewardedSlotClosed", () => done(granted ? "<strong>Thank You for Supporting Military Clash!</strong><br>Your support helps us keep this platform growing. We truly appreciate it." : "The ad was closed before completion."));
    timer = setTimeout(() => ready || done("No ad is available right now. Please try later."), 10000);
    googletag.enableServices();
    googletag.display(slot);
  });
  window.googletag = window.googletag || {cmd: []};
  if (googletag.apiReady) return run();
  const s = document.createElement("script");
  s.src = "https://securepubads.g.doubleclick.net/tag/js/gpt.js";
  s.onerror = () => { btn.disabled = false; status.textContent = "The ad could not load. It may be blocked."; s.remove(); };
  s.onload = run;
  document.head.append(s);
}

// ===== Start =====
const options = list => list.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
$("region").innerHTML = options([["","All regions"], ...[...new Set(COUNTRIES.map(c => c.region))].map(r => [r, r])]);
$("eqCat").innerHTML = options([["","All categories"], ...EQUIPMENT.map(e => [e[0], e[0]])]);
$("a").innerHTML = $("b").innerHTML = options(COUNTRIES.map(c => [c.code, c.name]));
$("a").value = "BD"; $("b").value = "IN";
$("directory").innerHTML = COUNTRIES.map(c => `<button class="alt" data-country="${c.code}">${c.flag} ${c.name}</button>`).join("");
$("featured").innerHTML = [["US$2,887 billion","World military spending, 2025"],["US$954 billion","United States spending, 2025"],["US$3.8 billion","Bangladesh spending, 2025"]]
  .map(([n, l], i) => `<div class="card"><span class="big">${n}</span>${l}<small class="src"><a href="${i === 2 ? ORBIS : SIPRI}" target="_blank" rel="noopener">${i === 2 ? "SIPRI via Orbis" : "SIPRI"}</a></small></div>`).join("");
$("updates").innerHTML = UPDATES.map(([d, c, t, u]) => `<article class="card"><span class="meta">${d} · ${c}</span><h3>${t}</h3><a href="${u}" target="_blank" rel="noopener">Original source</a></article>`).join("");
if (CONFIG.SUPPORT_URL) { $("donate").href = CONFIG.SUPPORT_URL; $("donate").hidden = false; }
if (CONFIG.CONTACT_EMAIL) $("contactText").innerHTML = `<a href="mailto:${esc(CONFIG.CONTACT_EMAIL)}">${esc(CONFIG.CONTACT_EMAIL)}</a>`;
renderTable(); renderComparison(); renderEquipment();

$("filter").oninput = $("region").onchange = renderTable;
$("a").onchange = $("b").onchange = renderComparison;
$("eqSearch").oninput = $("eqCat").onchange = renderEquipment;
$("searchForm").onsubmit = siteSearch;
$("adBtn").onclick = watchAd;
$("menu").onclick = () => $("menu").setAttribute("aria-expanded", $("nav").classList.toggle("open"));
document.addEventListener("click", e => {
  const t = e.target.closest("[data-country],[data-sort],[data-eq],nav a");
  if (!t) return;
  if (t.dataset.country) { showProfile(t.dataset.country); $("profile").scrollIntoView(); e.preventDefault(); }
  else if (t.dataset.sort) { sort = {key:t.dataset.sort, dir: sort.key === t.dataset.sort ? -sort.dir : 1}; renderTable(); }
  else if (t.dataset.eq) {
    const q = EQUIPMENT[t.dataset.eq];
    $("eqDetail").innerHTML = `<div class="card"><h3>${q[1]}</h3><p>Introduction year, specifications and operators: see the source article.</p><div id="eqText"></div></div>`;
    showSummary($("eqText"), q[2]); $("eqDetail").scrollIntoView();
  } else { $("nav").classList.remove("open"); $("menu").setAttribute("aria-expanded", "false"); }
});
