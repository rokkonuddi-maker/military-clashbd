'use strict';
/* ===== Data ===== */
// name | ISO3 | ISO2 | capital | region
const COUNTRIES = `United States|USA|us|Washington, D.C.|Americas
Ukraine|UKR|ua|Kyiv|Europe
Russia|RUS|ru|Moscow|Europe
Israel|ISR|il|Jerusalem (status disputed)|Middle East
Palestine|PSE|ps|East Jerusalem (claimed); Ramallah (administrative)|Middle East
China|CHN|cn|Beijing|Asia
Iran|IRN|ir|Tehran|Middle East
United Kingdom|GBR|gb|London|Europe
India|IND|in|New Delhi|Asia
France|FRA|fr|Paris|Europe
Germany|DEU|de|Berlin|Europe
Lebanon|LBN|lb|Beirut|Middle East
Taiwan|TWN|tw|Taipei|Asia
North Korea|PRK|kp|Pyongyang|Asia
South Korea|KOR|kr|Seoul|Asia
Japan|JPN|jp|Tokyo|Asia
Turkey|TUR|tr|Ankara|Middle East
Syria|SYR|sy|Damascus|Middle East
Yemen|YEM|ye|Sanaa (constitutional)|Middle East
Afghanistan|AFG|af|Kabul|Asia
Pakistan|PAK|pk|Islamabad|Asia
Bangladesh|BGD|bd|Dhaka|Asia
Saudi Arabia|SAU|sa|Riyadh|Middle East
Qatar|QAT|qa|Doha|Middle East
Egypt|EGY|eg|Cairo|Africa
Sudan|SDN|sd|Khartoum|Africa
Venezuela|VEN|ve|Caracas|Americas
Brazil|BRA|br|Brasília|Americas
Argentina|ARG|ar|Buenos Aires|Americas
Canada|CAN|ca|Ottawa|Americas`.split('\n').map(r => { const [name, id, iso, capital, region] = r.split('|'); return { name, id, iso, capital, region }; });

const METRICS = { budget:'Defence expenditure (US$)', active:'Armed forces personnel', reserve:'Reserve personnel', aircraft:'Total aircraft', fighters:'Fighter aircraft', transport:'Transport aircraft', helicopters:'Helicopters', tanks:'Tanks', armour:'Armoured vehicles', naval:'Naval vessels', subs:'Submarines', artillery:'Artillery', carriers:'Aircraft carriers' };

// Add verified figures here. Unlisted values show N/A.
// Example: BGD: { tanks: { value: 0, year: 2025, source: 'Publisher', url: 'https://…', estimate: true } }
const MANUAL = {};
// Add only real, checked news: { title, summary, publisher, date, url }
const NEWS = [];
// Set to your ad provider's approved HTML when you have one.
const AD_HTML = '';

const EQUIPMENT = {
  'Fighter aircraft':['General Dynamics F-16 Fighting Falcon','Sukhoi Su-35','Dassault Rafale'],
  'Transport aircraft':['Lockheed C-130 Hercules','Boeing C-17 Globemaster III'],
  'Helicopters':['Boeing AH-64 Apache','Mil Mi-17'],
  'Unmanned aerial vehicles':['Baykar Bayraktar TB2','General Atomics MQ-9 Reaper'],
  'Main battle tanks':['M1 Abrams','Leopard 2','T-90'],
  'Infantry fighting vehicles':['M2 Bradley','BMP-2'],
  'Armoured personnel carriers':['M113 armored personnel carrier','BTR-80'],
  'Artillery systems':['M109 howitzer','M142 HIMARS'],
  'Aircraft carriers':['Gerald R. Ford-class aircraft carrier'],
  'Destroyers':['Arleigh Burke-class destroyer'],
  'Frigates':['FREMM multipurpose frigate'],
  'Corvettes':['Ada-class corvette'],
  'Submarines':['Virginia-class submarine','Kilo-class submarine'],
  'Ballistic missiles':['LGM-30 Minuteman'],
  'Cruise missiles':['Tomahawk missile','BrahMos'],
  'Air-defence systems':['MIM-104 Patriot','S-400 missile system'],
  'Radar systems':['AN/SPY-1']
};

/* ===== Helpers ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const data = {};
let world = {}, apiError = false, charts = [];
const get = async url => { const r = await fetch(url); if (!r.ok) throw Error(r.status); return r.json(); };
const stat = (id, k) => MANUAL[id]?.[k] ?? data[id]?.[k];
const fmt = (s, k) => !s ? 'N/A' : (k === 'budget' ? '$' : '') + Intl.NumberFormat('en', { notation:'compact', maximumFractionDigits:1 }).format(s.value);
const cite = s => s ? `<small><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.source)}</a>, ${esc(s.year)}${s.estimate ? ', estimate' : ''}</small>` : '<small>No verified figure</small>';
const flag = c => `<img src="https://flagcdn.com/w80/${c.iso}.png" alt="Flag of ${c.name}" width="56" loading="lazy">`;
const options = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');

/* ===== World Bank ===== */
async function loadStats() {
  const ids = COUNTRIES.filter(c => c.id !== 'TWN').map(c => c.id).concat('WLD').join(';');
  const pull = async (code, key) => {
    const url = `https://api.worldbank.org/v2/country/${ids}/indicator/${code}?format=json&mrnev=1&per_page=100`;
    const json = await get(url);
    if (!json[1]) throw Error('No data');
    json[1].forEach(r => {
      if (r.value == null) return;
      const s = { value:r.value, year:r.date, source:'World Bank', url:`https://data.worldbank.org/indicator/${code}` };
      if (r.countryiso3code === 'WLD') world[key] = s; else (data[r.countryiso3code] ??= {})[key] = s;
    });
  };
  const results = await Promise.allSettled([pull('MS.MIL.XPND.CD', 'budget'), pull('MS.MIL.TOTL.P1', 'active')]);
  apiError = results.some(r => r.status === 'rejected');
}

/* ===== Wikipedia ===== */
async function wiki(title, el) {
  try {
    const w = await get('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title));
    const img = w.thumbnail ? `<img src="${esc(w.thumbnail.source)}" alt="${esc(w.title)}" loading="lazy"><br><small><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(decodeURIComponent((w.originalimage?.source || '').split('/').pop()))}" target="_blank" rel="noopener">Image author and licence</a></small>` : '';
    el.innerHTML = `${img}<p>${esc(w.extract)}</p><a href="${esc(w.content_urls.desktop.page)}" target="_blank" rel="noopener">Read specifications, operators and references on Wikipedia</a> <small>(text CC BY-SA)</small>`;
  } catch { el.textContent = 'Could not load this summary. Check your connection and try again.'; }
}

/* ===== Charts ===== */
function chart(id, title, labels, values) {
  if (!window.Chart) return;
  charts.push(new Chart($(id), { type:'bar', data:{ labels, datasets:[{ label:title, data:values, backgroundColor:'#D6AD55' }] },
    options:{ indexAxis:'y', maintainAspectRatio:false, color:'#F4F6F8', plugins:{ title:{ display:true, text:title, color:'#F4F6F8' }, legend:{ display:false } }, scales:{ x:{ ticks:{ color:'#91A0B4' } }, y:{ ticks:{ color:'#91A0B4' } } } } }));
}
function topChart(id, key) {
  const rows = COUNTRIES.map(c => ({ c, s:stat(c.id, key) })).filter(r => r.s).sort((a, b) => b.s.value - a.s.value).slice(0, 10);
  chart(id, `${METRICS[key]}, top 10 listed. World Bank, latest year`, rows.map(r => `${r.c.name} (${r.s.year})`), rows.map(r => r.s.value));
}

/* ===== Views ===== */
const card = c => `<article class="card">${flag(c)}<h3>${c.name}</h3><p class="muted">${c.region}. Capital: ${c.capital}</p><p>Defence spend: ${fmt(stat(c.id,'budget'),'budget')}<br>${cite(stat(c.id,'budget'))}</p><a class="button" href="#country/${c.id}">View profile</a></article>`;

const views = {
  home() {
    $('#app').innerHTML = `<section class="hero" id="hero"><h1>Understanding global military power</h1><p>Explore military capabilities, defence technology, global armed forces and strategic comparisons.</p><div><a class="button" href="#countries">Explore countries</a><a class="button" href="#compare">Compare military power</a></div><small id="credit"></small></section>
    <h2>Global overview</h2><div class="grid">${[['Countries covered', COUNTRIES.length, ''], ['World defence spend', fmt(world.budget,'budget'), cite(world.budget)], ['World military personnel', fmt(world.active), cite(world.active)], ['Equipment entries', Object.values(EQUIPMENT).flat().length, '']].map(([t,v,s]) => `<div class="card stat">${t}<b>${v}</b>${s}</div>`).join('')}</div>
    <h2>Featured countries</h2><div class="grid">${['USA','CHN','IND','BGD'].map(i => card(COUNTRIES.find(c => c.id === i))).join('')}</div>
    <h2>Military categories</h2><p>${[['Air power','Fighter aircraft'],['Land forces','Main battle tanks'],['Naval forces','Destroyers'],['Missile systems','Cruise missiles'],['Defence technology','Radar systems']].map(([t,v]) => `<a class="button" href="#equipment/${encodeURIComponent(v)}">${t}</a>`).join('')}</p>
    <h2>Data charts</h2><div class="chart"><canvas id="c1" aria-label="Defence spending chart"></canvas></div><div class="chart"><canvas id="c2" aria-label="Personnel chart"></canvas></div>
    <h2>Defence news</h2>${newsList()}<h2>Support us</h2><p>Follow and share Military Clash, or <a href="mailto:bengaliboy710@gmail.com">send a correction with its source</a>.</p>`;
    topChart('#c1','budget'); topChart('#c2','active');
    get('https://en.wikipedia.org/api/rest_v1/page/summary/Aircraft_carrier').then(w => {
      const h = $('#hero'); if (!h || !w.originalimage) return;
      h.style.backgroundImage = `linear-gradient(#07111f99,#07111fee),url("${w.thumbnail.source}")`;
      $('#credit').innerHTML = `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(decodeURIComponent(w.originalimage.source.split('/').pop()))}" target="_blank" rel="noopener">Photo credit and licence</a>`;
    }).catch(() => {});
  },
  countries() {
    $('#app').innerHTML = `<h1>Countries</h1><div class="controls"><input id="q" type="search" placeholder="Search by name" aria-label="Search countries"><select id="r" aria-label="Region">${options([['','All regions'], ...[...new Set(COUNTRIES.map(c => c.region))].map(r => [r,r])])}</select></div><div class="grid" id="list"></div>`;
    const draw = () => $('#list').innerHTML = COUNTRIES.filter(c => c.name.toLowerCase().includes($('#q').value.trim().toLowerCase()) && (!$('#r').value || c.region === $('#r').value)).map(card).join('') || '<p>No countries match. Try another name or region.</p>';
    $('#q').oninput = $('#r').onchange = draw; draw();
  },
  country(id) {
    const c = COUNTRIES.find(x => x.id === id); if (!c) return views.countries();
    $('#app').innerHTML = `${flag(c)}<h1>${c.name}</h1><p class="muted">${c.region}. Capital: ${c.capital}</p><div id="intro">Loading introduction…</div><h2>Military statistics</h2><p class="muted">Personnel figures from the World Bank (IISS data) include some paramilitary forces.</p><div class="grid">${Object.entries(METRICS).map(([k,t]) => `<div class="card stat">${t}<b>${fmt(stat(id,k),k)}</b>${cite(stat(id,k))}</div>`).join('')}</div>`;
    wiki(c.name === 'Palestine' ? 'State of Palestine' : c.name, $('#intro'));
  },
  compare() {
    const list = COUNTRIES.map(c => [c.id, c.name]);
    $('#app').innerHTML = `<h1>Compare two countries</h1><div class="controls"><select id="a" aria-label="First country">${options(list,'IND')}</select><select id="b" aria-label="Second country">${options(list,'PAK')}</select></div><div id="out"></div><p class="muted">Inventory numbers do not decide who would win. Readiness, technology, training, logistics, doctrine, intelligence and operational effectiveness all matter.</p>`;
    const draw = () => {
      charts.forEach(x => x.destroy()); charts = [];
      const [a, b] = ['#a','#b'].map(s => COUNTRIES.find(c => c.id === $(s).value));
      const rows = Object.entries(METRICS).map(([k,t]) => {
        const x = stat(a.id,k), y = stat(b.id,k), max = Math.max(x?.value || 0, y?.value || 0);
        const cell = (s, cls) => `<td>${fmt(s,k)}${s && max ? `<div class="bar ${cls}" style="width:${s.value/max*100}%"></div>` : ''}${cite(s)}</td>`;
        let diff = 'Data unavailable';
        if (x && y) diff = x.value + y.value ? (Math.abs(x.value-y.value) / ((x.value+y.value)/2) * 100).toFixed(1) + '%' + (x.year !== y.year ? ' (different years)' : '') : '0%';
        return `<tr><th scope="row">${t}</th>${cell(x,'')}${cell(y,'b')}<td>${diff}</td></tr>`;
      }).join('');
      $('#out').innerHTML = `<div class="scroll"><table><tr><th>Measure</th><th>${flag(a)} ${a.name}</th><th>${flag(b)} ${b.name}</th><th>Percentage difference</th></tr>${rows}</table></div>` + ['budget','active'].map(k => `<div class="chart"><canvas id="${k}" aria-label="${METRICS[k]} comparison"></canvas></div>`).join('');
      ['budget','active'].forEach(k => { const x = stat(a.id,k), y = stat(b.id,k); chart('#'+k, `${METRICS[k]}. World Bank`, [`${a.name} (${x?.year || 'N/A'})`, `${b.name} (${y?.year || 'N/A'})`], [x?.value ?? null, y?.value ?? null]); });
    };
    $('#a').onchange = $('#b').onchange = draw; draw();
  },
  equipment(cat) {
    $('#app').innerHTML = `<h1>Equipment</h1><div class="controls"><input id="q" type="search" placeholder="Search equipment" aria-label="Search equipment"><select id="f" aria-label="Category">${options([['','All categories'], ...Object.keys(EQUIPMENT).map(k => [k,k])], cat ? decodeURIComponent(cat) : '')}</select></div><div class="grid" id="list"></div>`;
    const draw = () => {
      $('#list').innerHTML = Object.entries(EQUIPMENT).filter(([k]) => !$('#f').value || k === $('#f').value).flatMap(([k,v]) => v.map(n => [k,n])).filter(([,n]) => n.toLowerCase().includes($('#q').value.trim().toLowerCase())).map(([k,n]) => `<article class="card"><h3>${n}</h3><p class="muted">${k}</p><button data-wiki="${n}">Show details</button><div></div></article>`).join('') || '<p>No equipment matches. Clear the search or choose another category.</p>';
    };
    $('#q').oninput = $('#f').onchange = draw; draw();
    $('#list').onclick = e => { const b = e.target.closest('[data-wiki]'); if (b) { b.disabled = true; b.nextElementSibling.textContent = 'Loading…'; wiki(b.dataset.wiki, b.nextElementSibling); } };
  },
  news() { $('#app').innerHTML = `<h1>Defence news</h1>${newsList()}`; },
  about() {
    $('#app').innerHTML = `<h1>About Military Clash</h1><p>Military Clash by Bengali Boy is an independent military information and defence analysis platform dedicated to making global military capabilities, defence technology, and geopolitical developments easier to explore and understand.</p><h2>Methodology</h2><p>Spending and personnel are read live from the World Bank, using the latest year available for each country. Spending draws on SIPRI and personnel on IISS. Missing values stay N/A. Years can differ between countries, so compare with care. Taiwan is not loaded from this source.</p><h2>Sources</h2><p><a href="https://data.worldbank.org/">World Bank</a>, <a href="https://www.sipri.org/">SIPRI</a>, <a href="https://www.iiss.org/">IISS</a>, <a href="https://www.wikipedia.org/">Wikipedia</a></p><h2>Disclaimer</h2><p>Information is for education. Figures may be estimates and are not an official assessment. Inclusion, names and capitals do not imply a position on any dispute.</p>`;
  }
};
function newsList() {
  return NEWS.length ? `<p class="muted">Manually maintained editorial updates</p><div class="grid">${NEWS.map(n => `<article class="card"><h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p><small>${esc(n.publisher)}, ${esc(n.date)}</small><br><a href="${esc(n.url)}" target="_blank" rel="noopener">Read the original</a></article>`).join('')}</div>` : '<p>No editorial updates have been published yet.</p>';
}

/* ===== Router ===== */
function render() {
  const [page, arg] = location.hash.slice(1).split('/');
  charts.forEach(x => x.destroy()); charts = [];
  (views[page] || views.home)(arg);
  if (apiError) $('#app').insertAdjacentHTML('afterbegin', '<p role="alert">Some World Bank data could not load. Reload to try again.</p>');
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + (page || 'home')));
  $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false');
  window.scrollTo(0, 0);
}
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
if (AD_HTML) { $('#ad').innerHTML = AD_HTML; $('#ad').hidden = false; }
window.onhashchange = render;
loadStats().finally(render);
