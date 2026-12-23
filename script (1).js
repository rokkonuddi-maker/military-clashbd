"use strict";
// ===== Settings: fill these in =====
const CONFIG = {
  AD_UNIT: "",        // Google Ad Manager rewarded ad unit path, e.g. "/1234567/rewarded"
  SUPPORT_URL: "",    // voluntary support page (https://...)
  CONTACT_EMAIL: ""
};

// ===== Data (null = "Data unavailable") =====
const SIPRI = "https://www.sipri.org/publications/2026/sipri-fact-sheets/trends-world-military-expenditure-2025";
const DEX = "https://www.militarydex.com/rankings/military-spending-by-country";
const IISS = "https://en.wikipedia.org/wiki/List_of_countries_by_number_of_military_and_paramilitary_personnel";
const STAFF = v => +v ? {v:+v, url:IISS, label:"IISS via Wikipedia", year:"IISS 2024–2026 editions", checked:"Page copy of 30 Nov 2026"} : null;
const COUNTRIES = `US,United States,North America,954,1340150,804800
UA,Ukraine,Europe,84.1,677000,0
RU,Russia,Europe,190,1264000,1500000
IL,Israel,Middle East,48.3,169500,465000
PS,Palestine,Middle East,,,
CN,China,East Asia,336,2035000,510000
IR,Iran,Middle East,7.4,610000,350000
GB,United Kingdom,Europe,89,141100,70450
IN,India,South Asia,92.1,1500700,1155000
FR,France,Europe,68,203900,38100
DE,Germany,Europe,114,179850,34100
LB,Lebanon,Middle East,0.828,60000,0
TW,Taiwan,East Asia,,170600,1657000
KP,North Korea,East Asia,1.6,1280000,600000,2018
KR,South Korea,East Asia,47.8,450000,3100000
JP,Japan,East Asia,62.2,247150,55900
TR,Turkey,Middle East,30,355200,378700
SY,Syria,Middle East,,,
YE,Yemen,Middle East,,40000,0
AF,Afghanistan,South Asia,0.278,172000,0,2021
PK,Pakistan,South Asia,11.9,660000,550000
BD,Bangladesh,South Asia,3.8,171250,0
SA,Saudi Arabia,Middle East,83.2,257000,0
QA,Qatar,Middle East,15.4,16500,0,2022
EG,Egypt,Africa,2.5,438500,479000
SD,Sudan,Africa,0.369,104300,0,2021
VE,Venezuela,South America,2.1,123000,8000,2017
BR,Brazil,South America,23.9,374500,124600
AR,Argentina,South America,3.9,83000,0
CA,Canada,North America,37.5,62300,29100`.split("\n").map(line => {
  const [code,name,region,b,a,r,y] = line.split(",");
  return {code, name, region, flag:String.fromCodePoint(...[...code].map(c => 127397 + c.charCodeAt(0))),
    budget: b ? {v:+b, url:DEX, label:"SIPRI / World Bank via MilitaryDex" + (code === "CN" ? " (SIPRI estimate)" : ""), year:y || "2025", checked:"Page copy of 22 Dec 2026"} : null,
    active:STAFF(a), reserve:STAFF(r)};
});
const FIELDS = [
 ["budget","Defence expenditure"],["active","Active personnel"],["reserve","Reserve personnel"],
 ["aircraft","Aircraft inventory"],["fighters","Fighter aircraft"],["transport","Transport aircraft"],["helicopters","Helicopters"],
 ["tanks","Tanks"],["armoured","Armoured vehicles"],["vessels","Naval vessels"],["submarines","Submarines"],["artillery","Artillery"],["carriers","Aircraft carriers"]
];
const EQUIPMENT = [ // [category, name, Wikipedia title, origin, maker]
 ["Fighter aircraft","F-16","General Dynamics F-16 Fighting Falcon","United States","General Dynamics / Lockheed Martin"],
 ["Bombers","B-52","Boeing B-52 Stratofortress","United States","Boeing"],
 ["Transport aircraft","C-130J","Lockheed Martin C-130J Super Hercules","United States","Lockheed Martin"],
 ["Helicopters","Mi-17","Mil Mi-17","Soviet Union / Russia","Mil design; Kazan and Ulan-Ude plants"],
 ["Main battle tanks","T-90","T-90","Russia","Uralvagonzavod"],
 ["Armoured personnel carriers","BTR-80","BTR-80","Soviet Union","Arzamas Machine-Building Plant"],
 ["Self-propelled artillery","CAESAR","CAESAR self-propelled howitzer","France","KNDS France (formerly Nexter)"],
 ["Missiles","BrahMos","BrahMos","India / Russia","BrahMos Aerospace"],
 ["Aircraft carriers","Nimitz class","Nimitz-class aircraft carrier","United States","Newport News Shipbuilding"],
 ["Submarines","Type 039A","Type 039A submarine","China","Chinese state shipyards"],
 ["Destroyers","Arleigh Burke class","Arleigh Burke-class destroyer","United States","Bath Iron Works; Ingalls"],
 ["Frigates","Type 054A","Type 054A frigate","China","Chinese state shipyards"],
 ["Unmanned aerial vehicles","Bayraktar TB2","Baykar Bayraktar TB2","Turkey","Baykar"],
 ["Early warning aircraft","E-3 Sentry","Boeing E-3 Sentry","United States","Boeing"],
 ["Armoured personnel carriers","M113","M113 armored personnel carrier","United States","FMC"],
 ["Infantry fighting vehicles","BMP-2","BMP-2","Soviet Union","Kurganmashzavod"],
 ["Multiple rocket launchers","HIMARS","M142 HIMARS","United States","Lockheed Martin"],
 ["Corvettes","Visby class","Visby-class corvette","Sweden","Kockums"],
 ["Amphibious assault ships","Wasp class","Wasp-class amphibious assault ship","United States","Ingalls"],
 ["Ballistic missiles","DF-26","DF-26","China","CASIC / CASC: see article"],
 ["Cruise missiles","Tomahawk","Tomahawk (missile)","United States","RTX (Raytheon)"],
 ["Air defence systems","Patriot","MIM-104 Patriot","United States","RTX (Raytheon)"],
 ["Surface-to-air missiles","S-400","S-400 missile system","Russia","Almaz-Antey"],
 ["Radar systems","AN/TPY-2","AN/TPY-2","United States","RTX (Raytheon)"],
 ["Electronic warfare systems","Krasukha","Krasukha","Russia","KRET"],
 ["Military drones","MQ-9 Reaper","General Atomics MQ-9 Reaper","United States","General Atomics"]
];
const UPDATES = [
 ["27 April 2026","Global Defence","SIPRI: world military spending reached $2,887 billion in 2025",SIPRI],
 ["24 February 2026","Global Defence","IISS published The Military Balance 2026","https://books.google.com/books?id=hJvEEQAAQBAJ"]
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
    el.innerHTML = (d.thumbnail ? `<img src="${esc(d.thumbnail.source)}" alt="${esc(d.title)}" loading="lazy"><small class="src"><a href="https://en.wikipedia.org/wiki/File:${encodeURIComponent(decodeURIComponent(d.thumbnail.source.split("/").find(p => /\.(jpe?g|png|svg|webp)$/i.test(p)) || ""))}" target="_blank" rel="noopener">Image author and licence</a></small>` : "") +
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
  const cols = [["name","Country"],["budget","Expenditure"],["active","Active"],["reserve","Reserve"]];
  $("table").innerHTML = "<thead><tr>" + cols.map(([k, l]) => `<th aria-sort="${sort.key === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}"><button data-sort="${k}">${l} ↕</button></th>`).join("") + "</tr></thead><tbody>" +
    (rows.map(c => `<tr><td>${c.flag} <a href="#countries" data-country="${c.code}">${c.name}</a></td>` +
      cols.slice(1).map(([k]) => `<td>${fmt(k, c[k])}${source(c[k])}</td>`).join("") + "</tr>").join("") ||
      '<tr><td colspan="4">No country matches. Clear the filter to see all.</td></tr>') + "</tbody>";
}

// ===== Profiles =====
function showProfile(code) {
  const c = COUNTRIES.find(x => x.code === code);
  const search = q => `<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(c.name + " " + q)}" target="_blank" rel="noopener">Search Wikipedia</a>`;
  $("profile").innerHTML = `<div class="card"><h3>${c.flag} ${c.name}</h3><div id="intro"></div>
   <div class="scroll"><table>${FIELDS.map(([k, l]) => `<tr><th>${l}</th><td>${fmt(k, c[k])}${source(c[k])}</td></tr>`).join("")}</table></div>
   <ul>${["Army","Navy","Air Force","Defence industry","Military equipment","Military news"].map(t => `<li>${t}: ${search(t)}</li>`).join("")}</ul></div>`;
  showSummary($("intro"), "Military of " + (["US","GB"].includes(code) ? "the " : "") + c.name);
}

// ===== Comparison =====
const byName = id => COUNTRIES.find(c => c.name.toLowerCase() === $(id).value.trim().toLowerCase());
function renderComparison() {
  const a = byName("a"), b = byName("b");
  if (!a || !b || a === b) { $("comparison").innerHTML = "<p>Pick two different countries from the list.</p>"; return; }
  const cell = (c, k, max) => `<td>${fmt(k, c[k])}${c[k] ? `<div class="track" aria-hidden="true"><i style="width:${c[k].v / max * 100}%"></i></div>` : ""}${source(c[k])}</td>`;
  const diff = (k) => {
    const x = a[k], y = b[k];
    if (!x || !y) return "";
    const d = Math.abs(x.v - y.v);
    return `<small class="src">Difference: ${k === "budget" ? "US$" + +d.toFixed(3) + " billion" : d.toLocaleString("en-US")}${x.year !== y.year ? " (different years)" : ""}</small>`;
  };
  $("comparison").innerHTML = `<div class="scroll"><table><tr><th>Measure</th><th>${a.flag} ${a.name}</th><th>${b.flag} ${b.name}</th></tr>` +
    FIELDS.map(([k, l]) => { const max = Math.max(a[k]?.v || 0, b[k]?.v || 0); return `<tr><th>${l}${diff(k)}</th>${cell(a, k, max)}${cell(b, k, max)}</tr>`; }).join("") + "</table></div>";
}

// ===== Chart, directory, updates =====
function renderChart() {
  const k = $("metric").value;
  const top = COUNTRIES.filter(c => c[k]).sort((a, b) => b[k].v - a[k].v).slice(0, 10);
  $("chart").innerHTML = top.map(c => `<div>${c.flag} ${c.name}: ${fmt(k, c[k])} <small>(<a href="${c[k].url}" target="_blank" rel="noopener">source</a>, ${c[k].year})</small><div class="track"><i style="width:${c[k].v / top[0][k].v * 100}%"></i></div></div>`).join("");
}
function renderDirectory() {
  const t = $("dirSearch").value.trim().toLowerCase(), r = $("dirRegion").value;
  $("directory").innerHTML = COUNTRIES.filter(c => c.name.toLowerCase().includes(t) && (!r || c.region === r))
    .sort((a, b) => $("dirSort").value * a.name.localeCompare(b.name))
    .map(c => `<button class="alt" data-country="${c.code}">${c.flag} ${c.name}</button>`).join("") || "<p>No country matches.</p>";
}
function renderUpdates() {
  const cat = $("newsCat").value;
  $("updates").innerHTML = UPDATES.filter(u => !cat || u[1] === cat).map(([d, c, t, u]) => `<article class="card"><span class="meta">${d} · ${c}</span><h3>${t}</h3><a href="${u}" target="_blank" rel="noopener">Original source</a></article>`).join("") || "<p>No entry in this category yet.</p>";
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
$("names").innerHTML = COUNTRIES.map(c => `<option value="${c.name}">`).join("");
$("a").value = "United States"; $("b").value = "China";
$("dirRegion").innerHTML = $("region").innerHTML;
$("newsCat").innerHTML = options([["","All categories"], ...["Global Defence","Military Aviation","Naval Forces","Land Forces","Military Technology","Bangladesh Defence"].map(c => [c, c])]);
$("powers").innerHTML = ["US","CN","RU","IN"].map(code => { const c = COUNTRIES.find(x => x.code === code); return `<button class="alt" data-country="${code}">${c.flag} ${c.name}</button>`; }).join("");
$("featured").innerHTML = [["US$2,887 billion","World military spending, 2025",SIPRI,"SIPRI"],["US$954 billion","United States spending, 2025",DEX,"SIPRI via MilitaryDex"],["US$3.8 billion","Bangladesh spending, 2025",DEX,"SIPRI via MilitaryDex"]]
  .map(([n, l, u, s]) => `<div class="card"><span class="big">${n}</span>${l}<small class="src"><a href="${u}" target="_blank" rel="noopener">${s}</a></small></div>`).join("");
renderDirectory(); renderUpdates(); renderChart();
if (CONFIG.SUPPORT_URL) { $("donate").href = CONFIG.SUPPORT_URL; $("donate").hidden = false; }
renderTable(); renderComparison(); renderEquipment();

$("filter").oninput = $("region").onchange = renderTable;
$("a").onchange = $("b").onchange = renderComparison;
$("eqSearch").oninput = $("eqCat").onchange = renderEquipment;
$("searchForm").onsubmit = siteSearch;
$("adBtn").onclick = watchAd;
$("metric").onchange = renderChart;
$("newsCat").onchange = renderUpdates;
$("dirSearch").oninput = $("dirRegion").onchange = $("dirSort").onchange = renderDirectory;
document.querySelectorAll("[data-cat]").forEach(el => el.addEventListener("click", () => { $("eqCat").value = el.dataset.cat; renderEquipment(); }));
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
