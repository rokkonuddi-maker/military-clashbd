"use strict";
// Settings: set adHtml to your provider's markup later.
const CONFIG = { adHtml: "" };

// ---------- Data ----------
// code|name|capital|region
const COUNTRIES = `US|United States|Washington, D.C.|North America
UA|Ukraine|Kyiv|Europe
RU|Russia|Moscow|Europe
IL|Israel|Jerusalem (disputed status)|Middle East
PS|Palestine|East Jerusalem (claimed); Ramallah (administrative)|Middle East
CN|China|Beijing|East Asia
IR|Iran|Tehran|Middle East
GB|United Kingdom|London|Europe
IN|India|New Delhi|South Asia
FR|France|Paris|Europe
DE|Germany|Berlin|Europe
LB|Lebanon|Beirut|Middle East
TW|Taiwan|Taipei|East Asia
KP|North Korea|Pyongyang|East Asia
KR|South Korea|Seoul|East Asia
JP|Japan|Tokyo|East Asia
TR|Turkey|Ankara|Middle East
SY|Syria|Damascus|Middle East
YE|Yemen|Sanaa (constitutional); Aden (interim)|Middle East
AF|Afghanistan|Kabul|South Asia
PK|Pakistan|Islamabad|South Asia
BD|Bangladesh|Dhaka|South Asia
SA|Saudi Arabia|Riyadh|Middle East
QA|Qatar|Doha|Middle East
EG|Egypt|Cairo|Africa
SD|Sudan|Khartoum|Africa
VE|Venezuela|Caracas|South America
BR|Brazil|Brasília|South America
AR|Argentina|Buenos Aires|South America
CA|Canada|Ottawa|North America`.split("\n").map(r => { const [code, name, capital, region] = r.split("|"); return { code, name, capital, region, data: {} }; });

// Add verified figures here: MANUAL.BD = { tanks: [number, "year", "https://source", "estimate"] };
const MANUAL = {};
const FIELDS = [["budget","Defence expenditure"],["personnel","Armed forces personnel (total)"],["active","Active personnel"],["reserve","Reserve personnel"],["aircraft","Total aircraft"],["fighters","Fighter aircraft"],["transport","Transport aircraft"],["helicopters","Helicopters"],["tanks","Tanks"],["armoured","Armoured vehicles"],["vessels","Naval vessels"],["submarines","Submarines"],["artillery","Artillery"],["carriers","Aircraft carriers"]];
const INDICATORS = { budget: "MS.MIL.XPND.CD", personnel: "MS.MIL.TOTL.P1" };

// category|name (Wikipedia title)|origin|manufacturer
const EQUIPMENT = `Fighter aircraft|General Dynamics F-16 Fighting Falcon|United States|General Dynamics / Lockheed Martin
Transport aircraft|Lockheed Martin C-130J Super Hercules|United States|Lockheed Martin
Helicopters|Mil Mi-17|Soviet Union|Mil
Unmanned aerial vehicles|Baykar Bayraktar TB2|Turkey|Baykar
Main battle tanks|Leopard 2|Germany|Krauss-Maffei
Infantry fighting vehicles|M2 Bradley|United States|BAE Systems
Armoured personnel carriers|BTR-80|Soviet Union|Arzamas Machine-Building Plant
Artillery systems|CAESAR self-propelled howitzer|France|KNDS France
Aircraft carriers|Nimitz-class aircraft carrier|United States|Newport News Shipbuilding
Destroyers|Arleigh Burke-class destroyer|United States|Bath Iron Works; Ingalls
Frigates|Type 054A frigate|China|Chinese state shipyards
Corvettes|Sa'ar 6-class corvette|Germany / Israel|ThyssenKrupp Marine Systems
Submarines|Type 209 submarine|Germany|Howaldtswerke-Deutsche Werft
Ballistic missiles|LGM-30 Minuteman|United States|Boeing
Cruise missiles|BrahMos|India / Russia|BrahMos Aerospace
Air-defence systems|MIM-104 Patriot|United States|Raytheon
Radar systems|AN/TPY-2 transportable radar|United States|Raytheon`.split("\n").map(r => r.split("|"));

const NEWS = [
 ["World military spending reached $2,887 billion in 2025","SIPRI reported an eleventh straight annual rise, 2.9% in real terms.","SIPRI","27 April 2026","https://www.sipri.org/media/press-release/2026/global-military-spending-rise-continues-european-and-asian-expenditures-surge"],
 ["Record global military spending","Coverage of the SIPRI figures and the outlook for United States spending.","Defense News","27 April 2026","https://www.defensenews.com/global/2026/04/27/global-military-spending-surges-and-reaches-record-high/"],
 ["Pakistan’s defence spending up 11%","SIPRI data put Pakistan’s 2025 spending at $11.9 billion.","Dawn","28 April 2026","https://www.dawn.com/news/amp/1995664"]
];

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const flag = c => `<img class="flag" src="https://flagcdn.com/w160/${c.code.toLowerCase()}.png" alt="Flag of ${c.name}" loading="lazy">`;
const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
const wiki = t => "https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g, "_"));
const options = list => list.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
const byCode = code => COUNTRIES.find(c => c.code === code);
const format = (k, v) => k === "budget" ? "US$" + (v / 1e9).toFixed(1) + " bn" : v.toLocaleString("en-US");
function cell(c, k) {
  const d = c.data[k];
  return d ? `${format(k, d.v)}<span class="meta">${d.year}, ${d.type}. ${link(d.url, "Source")}</span>` : '<span class="meta">N/A</span>';
}
async function getJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
const summary = title => getJSON("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title));
async function showWiki(el, title) {
  el.innerHTML = "<p>Loading…</p>";
  try {
    const d = await summary(title);
    el.innerHTML = (d.thumbnail ? `<img src="${esc(d.thumbnail.source)}" alt="${esc(d.title)}">` : "") + `<p>${esc(d.extract)}</p><p>${link(wiki(title), "Wikipedia article, image and licence")}</p>`;
  } catch { el.innerHTML = `<p>Summary unavailable. ${link(wiki(title), "Open Wikipedia")}</p>`; }
}

// ---------- Countries ----------
async function loadData() {
  const codes = COUNTRIES.map(c => c.code).join(";");
  const jobs = Object.entries(INDICATORS).map(async ([key, id]) => {
    const json = await getJSON(`https://api.worldbank.org/v2/country/${codes}/indicator/${id}?format=json&mrnev=1&per_page=200`);
    json[1].forEach(row => {
      const c = byCode(row.country.id);
      if (c && row.value != null) c.data[key] = { v: row.value, year: row.date, type: key === "personnel" ? "estimate, may include paramilitary" : "World Bank / SIPRI", url: `https://data.worldbank.org/indicator/${id}?locations=${c.code}` };
    });
  });
  const failed = (await Promise.allSettled(jobs)).some(j => j.status === "rejected");
  Object.entries(MANUAL).forEach(([code, fields]) => Object.entries(fields).forEach(([k, [v, year, url, type]]) => byCode(code).data[k] = { v, year, url, type: type || "reported" }));
  $("status").textContent = failed ? "Some World Bank data could not be loaded. Reload to try again." : "";
}
function renderCountries() {
  const term = $("search").value.trim().toLowerCase(), region = $("region").value;
  const rows = COUNTRIES.filter(c => c.name.toLowerCase().includes(term) && (!region || c.region === region));
  $("list").innerHTML = rows.map(c => `<article class="card">${flag(c)}<h3>${c.name}</h3><p class="meta">${c.region}. Capital: ${c.capital}</p><div>Defence budget: ${cell(c, "budget")}</div><p><button data-country="${c.code}">View profile</button></p></article>`).join("") || "<p>No country matches. Clear the search or region.</p>";
}
function showProfile(code) {
  const c = byCode(code), title = "Military of " + (c.name === "United States" || c.name === "United Kingdom" ? "the " : "") + c.name;
  $("profile").innerHTML = `<div class="card">${flag(c)}<h3>${c.name}</h3><p>Capital: ${c.capital}. Region: ${c.region}.</p>
  <h3>Military statistics</h3><div class="scroll"><table>${FIELDS.map(([k, l]) => `<tr><th>${l}</th><td>${cell(c, k)}</td></tr>`).join("")}</table></div>
  <h3>Overview, branches and analysis</h3><div id="intro"></div>
  <p>For army, navy, air force, industry and modernisation, see ${link("https://en.wikipedia.org/w/index.php?search=" + encodeURIComponent(c.name + " army navy air force defence industry"), "related articles")}.</p></div>`;
  showWiki($("intro"), title);
  $("profile").scrollIntoView();
}

// ---------- Comparison and charts ----------
const charts = {};
function chart(id, title, labels, values) {
  if (!window.Chart) return;
  charts[id]?.destroy();
  charts[id] = new Chart($(id), { type: "bar", data: { labels, datasets: [{ data: values, backgroundColor: "#D6AD55" }] },
    options: { indexAxis: "y", color: "#F4F6F8", plugins: { legend: { display: false }, title: { display: true, text: title, color: "#F4F6F8" } },
      scales: { x: { beginAtZero: true, ticks: { color: "#91A0B4" } }, y: { ticks: { color: "#91A0B4", autoSkip: false } } } } });
}
function plot(id, title, key, list) {
  const rows = list.filter(c => c.data[key]);
  chart(id, title, rows.map(c => `${c.name} (${c.data[key].year})`), rows.map(c => key === "budget" ? c.data[key].v / 1e9 : c.data[key].v));
}
function renderComparison() {
  const a = byCode($("a").value), b = byCode($("b").value);
  if (a === b) { $("result").innerHTML = "<p>Choose two different countries.</p>"; return; }
  const rows = FIELDS.map(([k, label]) => {
    const x = a.data[k], y = b.data[k], max = x && y ? Math.max(x.v, y.v) : 0;
    const side = (c, d) => `<td>${cell(c, k)}${max ? `<div class="bar2" style="width:${d.v / max * 100}%"></div>` : ""}</td>`;
    let diff = "N/A";
    if (x && y && y.v) diff = `${((x.v - y.v) / y.v * 100).toFixed(0)}%${x.year !== y.year ? '<span class="meta">different years</span>' : ""}`;
    return `<tr><th>${label}</th>${side(a, x)}${side(b, y)}<td>${diff}</td></tr>`;
  }).join("");
  $("result").innerHTML = `<div class="scroll"><table><tr><th>Measure</th><th>${flag(a)}<br>${a.name}</th><th>${flag(b)}<br>${b.name}</th><th>${a.name} vs ${b.name}</th></tr>${rows}</table></div>`;
  plot("c1", "Defence expenditure, US$ billion (World Bank)", "budget", [a, b]);
  plot("c2", "Armed forces personnel, people (World Bank)", "personnel", [a, b]);
}
function renderTop(id, key, title) {
  plot(id, title, key, COUNTRIES.filter(c => c.data[key]).sort((a, b) => b.data[key].v - a.data[key].v).slice(0, 10));
}
function renderStats() {
  const have = k => COUNTRIES.filter(c => c.data[k]).length;
  $("stats").innerHTML = [[COUNTRIES.length, "Countries covered"], ["$2,887 bn", "World military spending, 2025 (SIPRI)"], ["N/A", `Global personnel total. Country data: ${have("personnel")} of 30`], [EQUIPMENT.length, "Equipment entries"]]
    .map(([n, l]) => `<div class="card"><span class="big">${n}</span>${l}</div>`).join("");
}

// ---------- Equipment ----------
function renderEquipment() {
  const term = $("eqSearch").value.trim().toLowerCase(), cat = $("eqCat").value;
  $("eqList").innerHTML = EQUIPMENT.map((e, i) => [e, i]).filter(([e]) => (!cat || e[0] === cat) && e[1].toLowerCase().includes(term))
    .map(([[c, n, o, m], i]) => `<article class="card"><h3>${n}</h3><p class="meta">${c}<br>Origin: ${o}<br>Manufacturer: ${m}</p><button data-eq="${i}">View details</button></article>`).join("") || "<p>No equipment matches. Clear the search or category.</p>";
}
function showEquipment(i) {
  const [cat, name] = EQUIPMENT[i];
  $("eqDetail").innerHTML = `<div class="card"><h3>${name}</h3><p class="meta">${cat}. Introduction year, specifications and operators: see the reference article.</p><div id="eqText"></div></div>`;
  showWiki($("eqText"), name);
  $("eqDetail").scrollIntoView();
}

// ---------- Start ----------
async function init() {
  $("region").innerHTML = options([["", "All regions"], ...[...new Set(COUNTRIES.map(c => c.region))].map(r => [r, r])]);
  $("eqCat").innerHTML = options([["", "All categories"], ...EQUIPMENT.map(e => [e[0], e[0]])]);
  $("a").innerHTML = $("b").innerHTML = options([...COUNTRIES].sort((x, y) => x.name.localeCompare(y.name)).map(c => [c.code, c.name]));
  $("a").value = "BD"; $("b").value = "IN";
  $("newsList").innerHTML = NEWS.map(([h, d, p, date, url]) => `<article class="card"><h3>${h}</h3><p>${d}</p><p class="meta">${p}, ${date}</p>${link(url, "Read original")}</article>`).join("");
  if (CONFIG.adHtml) { $("adSlot").innerHTML = CONFIG.adHtml; $("adSlot").hidden = false; }

  $("search").oninput = $("region").onchange = renderCountries;
  $("eqSearch").oninput = $("eqCat").onchange = renderEquipment;
  $("a").onchange = $("b").onchange = renderComparison;
  $("menu").onclick = () => $("menu").setAttribute("aria-expanded", $("nav").classList.toggle("open"));
  $("nav").onclick = () => { $("nav").classList.remove("open"); $("menu").setAttribute("aria-expanded", "false"); };
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-country],[data-eq]");
    if (t?.dataset.country) showProfile(t.dataset.country);
    else if (t) showEquipment(t.dataset.eq);
  });

  const all = () => { renderStats(); renderCountries(); renderComparison(); renderTop("c3", "budget", "Top 10 listed: expenditure, US$ billion"); renderTop("c4", "personnel", "Top 10 listed: personnel, people"); };
  all(); renderEquipment();
  summary("Nimitz-class aircraft carrier").then(d => {
    document.querySelector(".hero").style.backgroundImage = `linear-gradient(#07111fcc,#07111fcc),url("${d.originalimage.source}")`;
    $("credit").innerHTML = "Background: " + link(wiki("Nimitz-class aircraft carrier"), "Wikipedia image, credit and licence");
  }).catch(() => {});
  await loadData();
  all();
}
init();
