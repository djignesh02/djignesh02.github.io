/* SolarLab UI — live simulator, waveforms, sizing, annual analysis, report, projects */
(() => {
const S = window.SolarEngine, B = window.Billing;
const $ = id => document.getElementById(id);
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? "–" : Number(x).toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d });
const rupee = x => "₹" + fmt(x, 0);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const C = { pv: "#e0a800", load: "#14221d", grid: "#e66c55", bat: "#4a9fb0", exp: "#7cb342", soc: "#9b8cf0", lime: "#c9ef63" };

/* ---------------- default design ---------------- */
const DEF = {
  mode: "ongrid", seed: 7, city: "Navsari", climateName: "India – monsoon (west/central)", moduleName: "540 Wp mono PERC",
  site: { lat: 20.95, tilt: 20, azim: 180, albedo: .2, shading: 3, tMin: 8 },
  climate: { ...S.CLIMATES["India – monsoon (west/central)"], scale: 1 },
  array: { module: S.MODULES["540 Wp mono PERC"], nModules: 10, losses: 12 },
  inverter: { kW: 5, eta: .975, vdcMax: 1000, mpptMin: 200 },
  battery: { kWh: 10, voltage: 48, dod: .9, rte: .92, cRate: .5, reserve: 30, strategy: "self", gridCharge: false, autonomy: 1.5 },
  grid: { export: true, exportLimit: 5, peakStart: 18, peakEnd: 22, outage: { start: 19, hours: 2 } },
  load: { mode: "shape", shape: "residential", dailyKWh: 18, seasonal: true, custom: [],
    appliances: [{ name: "LED lights", w: 10, qty: 8, h: 6, when: "evening" }, { name: "Ceiling fans", w: 60, qty: 4, h: 10, when: "allday" },
      { name: "Refrigerator", w: 150, qty: 1, h: 24, when: "allday" }, { name: "TV", w: 100, qty: 1, h: 5, when: "evening" },
      { name: "Water pump 1 hp", w: 750, qty: 1, h: 1, when: "morning" }, { name: "Laptop / Wi-Fi", w: 60, qty: 2, h: 8, when: "day" }] },
  roof: { length: 12, width: 8, setback: 0.6, gap: 0.02, orientation: "portrait", mount: "tilted" },
  finance: { tariff: 8, exportRate: 3, netMetering: true, costPerKWp: 50000, batteryCostPerKWh: 15000, subsidy: 0, omPct: 1, degradation: .5, escalation: 3, discount: 8, gridCO2: .71, altCostPerKWh: 22, batteryLife: 10 }
};
let cfg = JSON.parse(JSON.stringify(DEF));
let lastYear = null;

/* ---------------- input bindings ---------------- */
const BIND = [
  ["lat", "site.lat"], ["tilt", "site.tilt"], ["azim", "site.azim"], ["shading", "site.shading"], ["tMin", "site.tMin"], ["kscale", "climate.scale"],
  ["rLen", "roof.length"], ["rWid", "roof.width"], ["rSet", "roof.setback"], ["rGap", "roof.gap"], ["rOri", "roof.orientation", "s"], ["rMount", "roof.mount", "s"],
  ["lMode", "load.mode", "s"], ["lDaily", "load.dailyKWh"], ["lShape", "load.shape", "s"], ["lSeason", "load.seasonal", "b"],
  ["nMod", "array.nModules"], ["losses", "array.losses"], ["invKW", "inverter.kW"], ["invEta", "inverter.eta"], ["vdcMax", "inverter.vdcMax"], ["mpptMin", "inverter.mpptMin"],
  ["bKWh", "battery.kWh"], ["bV", "battery.voltage"], ["bDod", "battery.dod"], ["bRte", "battery.rte"], ["bC", "battery.cRate"], ["bAut", "battery.autonomy"], ["bRes", "battery.reserve"], ["bStrat", "battery.strategy", "s"], ["bGridCh", "battery.gridCharge", "b"],
  ["gExport", "grid.export", "b"], ["gNet", "finance.netMetering", "b"], ["gLimit", "grid.exportLimit"], ["oStart", "grid.outage.start"], ["oHours", "grid.outage.hours"], ["pkS", "grid.peakStart"], ["pkE", "grid.peakEnd"],
  ["fTariff", "finance.tariff"], ["fExport", "finance.exportRate"], ["fKWp", "finance.costPerKWp"], ["fBat", "finance.batteryCostPerKWh"], ["fSub", "finance.subsidy"], ["fOm", "finance.omPct"], ["fAlt", "finance.altCostPerKWh"], ["fEsc", "finance.escalation"], ["fDisc", "finance.discount"], ["fCo2", "finance.gridCO2"]
];
const get = (o, p) => p.split(".").reduce((a, k) => a[k], o);
const set = (o, p, v) => { const ks = p.split("."), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

function fillSelect(el, items, val) { el.innerHTML = items.map(x => `<option>${x}</option>`).join(""); el.value = val; }
function toInputs() {
  fillSelect($("city"), Object.keys(S.CITIES).concat("Custom"), cfg.city);
  fillSelect($("climate"), Object.keys(S.CLIMATES), cfg.climateName);
  fillSelect($("module"), Object.keys(S.MODULES), cfg.moduleName);
  BIND.forEach(([id, p, t]) => { const el = $(id), v = get(cfg, p); if (t === "b") el.checked = !!v; else el.value = v; });
  document.body.dataset.mode = cfg.mode;
  document.querySelectorAll(".modes button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === cfg.mode));
  renderApps(); loadModeUI();
}
function onInput(e) {
  const id = e.target.id, b = BIND.find(x => x[0] === id);
  if (b) { const [, p, t] = b; set(cfg, p, t === "b" ? e.target.checked : t === "s" ? e.target.value : parseFloat(e.target.value) || 0); }
  if (id === "city") { cfg.city = e.target.value; if (S.CITIES[cfg.city]) { cfg.site.lat = S.CITIES[cfg.city]; $("lat").value = cfg.site.lat; } }
  if (id === "lat") { cfg.city = "Custom"; $("city").value = "Custom"; }
  if (id === "climate") { cfg.climateName = e.target.value; cfg.climate = { ...S.CLIMATES[cfg.climateName], scale: cfg.climate.scale }; }
  if (id === "module") { cfg.moduleName = e.target.value; cfg.array.module = S.MODULES[cfg.moduleName]; }
  if (id === "lMode") loadModeUI();
  invalidate();
}
function loadModeUI() {
  const app = cfg.load.mode === "appliances";
  document.querySelectorAll(".lapp").forEach(e => e.style.display = app ? "" : "none");
  document.querySelectorAll(".lshape").forEach(e => e.style.display = app ? "none" : "");
}

/* ---------------- appliance editor ---------------- */
function renderApps() {
  const whens = [["allday", "All day"], ["day", "Daytime"], ["morning", "Morning"], ["evening", "Evening"], ["night", "Night"]];
  $("apps").innerHTML = `<div class="app-row app-head"><span>Appliance</span><span>Watts</span><span>Qty</span><span>Hrs/day</span><span>When</span><span></span></div>` +
    cfg.load.appliances.map((a, i) => `<div class="app-row" data-i="${i}">
      <input aria-label="Appliance name" data-k="name" value="${String(a.name).replace(/"/g, "&quot;")}">
      <input aria-label="Watts" data-k="w" type="number" value="${a.w}"><input aria-label="Quantity" data-k="qty" type="number" value="${a.qty}">
      <input aria-label="Hours per day" data-k="h" type="number" step="0.5" value="${a.h}">
      <select aria-label="When used" data-k="when">${whens.map(([v, t]) => `<option value="${v}" ${a.when === v ? "selected" : ""}>${t}</option>`).join("")}</select>
      <button type="button" aria-label="Remove" data-del>✕</button></div>`).join("");
}
$("apps").addEventListener("input", e => {
  const row = e.target.closest(".app-row"); if (!row || row.dataset.i == null) return;
  const a = cfg.load.appliances[+row.dataset.i], k = e.target.dataset.k;
  a[k] = (k === "name" || k === "when") ? e.target.value : parseFloat(e.target.value) || 0; invalidate();
});
$("apps").addEventListener("click", e => { if (e.target.dataset.del == null) return; cfg.load.appliances.splice(+e.target.closest(".app-row").dataset.i, 1); renderApps(); invalidate(); });
$("addApp").onclick = () => { cfg.load.appliances.push({ name: "New appliance", w: 100, qty: 1, h: 2, when: "evening" }); renderApps(); invalidate(); };

/* ---------------- modes ---------------- */
document.querySelectorAll(".modes button").forEach(b => b.onclick = () => {
  cfg.mode = b.dataset.mode;
  if (cfg.mode === "offgrid" && cfg.load.mode === "shape" && cfg.load.dailyKWh > 12) { cfg.load.mode = "appliances"; }
  toInputs(); invalidate();
});

/* ---------------- auto-size ---------------- */
$("autosize").onclick = () => {
  const m = cfg.array.module;
  if (cfg.mode === "offgrid") {
    const o = S.offgridSizing(cfg);
    cfg.array.nModules = Math.max(1, o.modules); cfg.battery.kWh = Math.ceil(o.batKWh); cfg.inverter.kW = Math.max(1, Math.ceil(o.invKVA * 0.8 * 2) / 2);
  } else {
    const r = S.recommendKWp(cfg), lay = S.roofLayout(cfg);
    let n = Math.ceil(r.kWp * 1000 / m.p); if (lay.maxModules) n = Math.min(n, lay.maxModules);
    cfg.array.nModules = Math.max(1, n); cfg.inverter.kW = Math.max(1, Math.round(n * m.p / 1000 / 1.1 * 2) / 2);
    cfg.grid.exportLimit = cfg.inverter.kW;
    if (cfg.mode === "hybrid") cfg.battery.kWh = Math.max(5, Math.round(S.dailyLoadKWh(cfg) * 0.5));
  }
  toInputs(); invalidate(); toast("Sized for your load. Check the design checks below.");
};

/* ---------------- roof drawing ---------------- */
function drawRoof() {
  const svg = $("roofSvg"), r = cfg.roof, L = S.roofLayout(cfg);
  const pad = 16, W = 300 - 2 * pad, H = 220 - 2 * pad - 14, sc = Math.min(W / r.width, H / r.length);
  const ox = (300 - r.width * sc) / 2, oy = pad;
  let s = `<rect x="${ox}" y="${oy}" width="${r.width * sc}" height="${r.length * sc}" fill="#dcd8cc" stroke="#14221d" stroke-width="1.5"/>
    <rect x="${ox + r.setback * sc}" y="${oy + r.setback * sc}" width="${L.W * sc}" height="${L.L * sc}" fill="none" stroke="#e66c55" stroke-dasharray="4 3"/>`;
  let placed = 0; const n = cfg.array.nModules;
  for (let row = 0; row < L.rows; row++) for (let c = 0; c < L.perRow; c++) {
    const x = ox + (r.setback + c * (L.across + r.gap)) * sc, y = oy + (r.setback + (L.rows - 1 - row) * L.pitch) * sc;
    const used = placed < n; placed++;
    s += `<rect x="${x}" y="${y}" width="${L.across * sc}" height="${L.proj * sc}" fill="${used ? "#1d3a5c" : "#fff"}" stroke="${used ? "#c9ef63" : "#9aa"}" stroke-width=".8" opacity="${used ? 1 : .6}"/>`;
  }
  s += `<text x="150" y="214" text-anchor="middle" font-size="11" font-family="JetBrains Mono" fill="#14221d">S ↓  ·  ${fmt(r.width, 1)} m × ${fmt(r.length, 1)} m</text>`;
  svg.innerHTML = s;
  const over = n > L.maxModules;
  $("roofInfo").innerHTML = `Fits up to <b>${L.maxModules}</b> modules (${fmt(L.kWpMax, 2)} kWp): ${L.perRow} per row × ${L.rows} rows. Row pitch ${fmt(L.pitch, 2)} m keeps rows unshaded at 9 am on 21 Dec (sun elevation ${fmt(L.winterElev, 0)}°).` + (over ? ` <span class="warn">${n} modules will not fit on this roof.</span>` : "");
}

/* ---------------- sizing & checks (free) ---------------- */
function drawSizing() {
  const sd = S.stringDesign(cfg), m = cfg.array.module, kWp = cfg.array.nModules * m.p / 1000;
  const daily = S.dailyLoadKWh(cfg), peak = S.peakLoadKW(cfg);
  $("loadInfo").textContent = `≈ ${fmt(daily, 1)} kWh/day · peak ≈ ${fmt(peak, 2)} kW`;
  const iacMax = cfg.inverter.kW * 1000 / 230;
  const dcCab = S.cable(sd.iscStr, 25, sd.stringVmp || 1, 1.5), acCab = S.cable(iacMax, 20, 230, 1.5);
  const tick = ok => ok ? `<span class="ok">✓</span>` : `<span class="warn">✗</span>`;
  let html = `<div class="box"><h3>PV array</h3><table>
    <tr><td>DC capacity</td><td class="num">${fmt(kWp, 2)} kWp</td></tr>
    <tr><td>Modules × strings</td><td class="num">${sd.series} × ${sd.strings}</td></tr>
    <tr><td>String Voc at ${cfg.site.tMin} °C</td><td class="num">${fmt(sd.stringVocCold, 0)} V ${tick(sd.stringVocCold <= cfg.inverter.vdcMax)}</td></tr>
    <tr><td>String Vmp at 70 °C</td><td class="num">${fmt(sd.series * sd.vmpHot, 0)} V ${tick(sd.series * sd.vmpHot >= cfg.inverter.mpptMin)}</td></tr>
    <tr><td>Allowed modules per string</td><td class="num">${sd.minSeries}–${sd.maxSeries}</td></tr>
    <tr><td>DC/AC ratio</td><td class="num">${fmt(sd.dcac, 2)} ${tick(sd.dcac >= 0.9 && sd.dcac <= 1.35)}</td></tr></table></div>`;
  html += `<div class="box"><h3>Cables &amp; protection</h3><table>
    <tr><td>DC string cable (25 m)</td><td class="num">${dcCab.size} mm² · ${fmt(dcCab.drop, 2)}% drop</td></tr>
    <tr><td>AC cable (20 m)</td><td class="num">${acCab.size} mm² · ${fmt(acCab.drop, 2)}% drop</td></tr>
    <tr><td>String fuse (gPV)</td><td class="num">${sd.fuseA} A</td></tr>
    <tr><td>AC MCB</td><td class="num">${[10, 16, 20, 25, 32, 40, 50, 63].find(v => v >= iacMax * 1.25) || 63} A</td></tr>
    <tr><td>Surge protection</td><td class="num">DC Type II + AC Type II</td></tr></table></div>`;
  if (cfg.mode === "offgrid") {
    const o = S.offgridSizing(cfg);
    html += `<div class="box"><h3>Off-grid sizing</h3><table>
      <tr><td>Daily energy</td><td class="num">${fmt(o.daily, 2)} kWh</td></tr>
      <tr><td>Worst-month sun hours</td><td class="num">${fmt(o.worstPSH, 2)} h</td></tr>
      <tr><td>Recommended PV</td><td class="num">${fmt(o.pvKWp, 2)} kWp (${o.modules} modules) ${tick(kWp >= o.pvKWp * 0.95)}</td></tr>
      <tr><td>Battery for ${cfg.battery.autonomy} days</td><td class="num">${fmt(o.batKWh, 1)} kWh · ${fmt(o.batAh, 0)} Ah @ ${cfg.battery.voltage} V ${tick(cfg.battery.kWh >= o.batKWh * 0.95)}</td></tr>
      <tr><td>Inverter (peak ${fmt(o.peak, 2)} kW)</td><td class="num">≥ ${fmt(o.invKVA, 1)} kVA ${tick(cfg.inverter.kW >= o.peak * 1.25)}</td></tr></table></div>`;
  } else {
    const r = S.recommendKWp(cfg);
    html += `<div class="box"><h3>Rooftop sizing</h3><table>
      <tr><td>Annual consumption</td><td class="num">${fmt(r.annualLoad, 0)} kWh</td></tr>
      <tr><td>Expected yield</td><td class="num">≈ ${fmt(r.yieldPerKWp, 0)} kWh/kWp</td></tr>
      <tr><td>PV to offset 100% of use</td><td class="num">${fmt(r.kWp, 2)} kWp</td></tr>
      <tr><td>Roof can hold</td><td class="num">${fmt(S.roofLayout(cfg).kWpMax, 2)} kWp</td></tr>
      ${cfg.mode === "hybrid" ? `<tr><td>Battery energy</td><td class="num">${fmt(cfg.battery.kWh * cfg.battery.dod, 1)} kWh usable</td></tr>` : ""}</table></div>`;
  }
  $("sizing").innerHTML = html;
}

/* ---------------- live simulator ---------------- */
for (let m = 0; m < 12; m++) $("month").insertAdjacentHTML("beforeend", `<option value="${S.MID_DOY[m]}">${15} ${MONTHS[m]}</option>`);
$("month").value = S.MID_DOY[3];
let day = [], tHour = 12, playing = true, speed = 1, tab = "ac", lastTs = 0;
const SPH = 12;
function recomputeDay() { day = S.simulateDay(cfg, +$("month").value, SPH); }
function sampleAt(h) { return day[Math.min(day.length - 1, Math.max(0, Math.floor(h * SPH)))] || {}; }

function flowSVG() {
  const hasBat = cfg.mode !== "ongrid", hasGrid = cfg.mode !== "offgrid";
  const node = (x, y, w, h, title, id, icon) => `<g class="node" transform="translate(${x},${y})"><rect width="${w}" height="${h}" rx="12"/>${icon}<text x="${w / 2}" y="${h - 30}" text-anchor="middle">${title}</text><text class="val" id="${id}" x="${w / 2}" y="${h - 12}" text-anchor="middle">0.00 kW</text></g>`;
  const panelIcon = `<g transform="translate(18,10)"><path d="M6 30 L18 6 H74 L62 30 Z" fill="#1d3a5c" stroke="#14221d"/><path d="M24 6 L12 30 M42 6 L30 30 M60 6 L48 30 M12 18 H68" stroke="#c9ef63" stroke-width=".8"/></g>`;
  const invIcon = `<g transform="translate(36,10)"><rect width="40" height="30" rx="4" fill="#f4f2ea" stroke="#14221d"/><path d="M6 22 q5 -14 10 0 t10 0" fill="none" stroke="#14221d" stroke-width="1.6"/><text x="30" y="12" font-size="8" font-family="JetBrains Mono">~</text></g>`;
  const homeIcon = `<g transform="translate(36,6)"><path d="M4 18 L22 4 L40 18 V36 H4 Z" fill="#fff6d8" stroke="#14221d" stroke-width="1.5"/><rect x="17" y="24" width="10" height="12" fill="#14221d"/></g>`;
  const batIcon = `<g transform="translate(30,10)"><rect width="50" height="26" rx="4" fill="#fff" stroke="#14221d" stroke-width="1.5"/><rect x="50" y="8" width="5" height="10" fill="#14221d"/><rect id="socBar" x="3" y="3" width="30" height="20" rx="2" fill="#7cb342"/></g>`;
  const gridIcon = `<g transform="translate(40,4)" fill="none" stroke="#14221d" stroke-width="1.6"><path d="M14 38 L22 2 L30 38 M10 12 H34 M12 22 H32 M16 30 L28 38 M28 30 L16 38"/></g>`;
  let s = `<defs><radialGradient id="sunG"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#ffc83d"/></radialGradient></defs>
  <g id="sunG1"><circle id="sun" cx="60" cy="50" r="22" fill="url(#sunG)"/></g>
  <text class="sub" id="irr" x="96" y="40">0 W/m²</text><text class="sub" id="tcell" x="96" y="56">cell 25 °C</text>`;
  // wires
  s += `<path class="wire" d="M150 150 H210"/><path class="wire" d="M322 150 H392"/>`;
  if (hasBat) s += `<path class="wire" d="M266 186 V236"/>`;
  if (hasGrid) s += `<path class="wire" d="M322 160 Q360 160 360 210 V262 H392"/>`;
  s += `<path class="flowline" id="fPV" d="M150 150 H210" stroke="${C.pv}"/><path class="flowline" id="fLoad" d="M322 150 H392" stroke="${C.load}"/>`;
  if (hasBat) s += `<path class="flowline" id="fBat" d="M266 186 V236" stroke="${C.bat}"/>`;
  if (hasGrid) s += `<path class="flowline" id="fGrid" d="M322 160 Q360 160 360 210 V262 H392" stroke="${C.grid}"/>`;
  s += node(40, 112, 110, 86, "PV array", "vPV", panelIcon);
  s += node(210, 112, 112, 86, cfg.mode === "hybrid" ? "Hybrid inverter" : cfg.mode === "offgrid" ? "Off-grid inverter" : "Grid-tie inverter", "vInv", invIcon);
  s += node(392, 112, 112, 86, "Loads", "vLoad", homeIcon);
  if (hasBat) s += node(210, 236, 112, 86, "Battery", "vBat", batIcon) + `<text class="sub" id="vSoc" x="266" y="232" text-anchor="middle"></text>`;
  if (hasGrid) s += node(392, 224, 112, 86, "Utility grid", "vGrid", gridIcon);
  s += `<text class="sub" id="status" x="16" y="320"></text>`;
  $("flow").innerHTML = s;
}
function updateFlow(r, ms) {
  const set = (id, txt) => { const e = $(id); if (e) e.textContent = txt; };
  const kw = x => fmt(Math.abs(x || 0), 2) + " kW";
  set("vPV", kw(r.pv)); set("vInv", kw((r.pv || 0) + Math.max(0, r.bat || 0))); set("vLoad", kw(r.load));
  set("vBat", (r.bat > 0.01 ? "▼ " : r.bat < -0.01 ? "▲ " : "") + kw(r.bat));
  set("vSoc", cfg.mode !== "ongrid" ? `SOC ${fmt((r.soc || 0) * 100, 0)}%` : "");
  set("vGrid", r.outage ? "OUTAGE" : (r.grid > 0.01 ? "import " : r.grid < -0.01 ? "export " : "") + kw(r.grid));
  set("irr", `${fmt(r.poa, 0)} W/m² on panels`); set("tcell", `cell ${fmt(r.tc, 0)} °C · air ${fmt(r.ta, 0)} °C`);
  const sb = $("socBar"); if (sb) { sb.setAttribute("width", 44 * (r.soc || 0)); sb.setAttribute("fill", r.soc < 0.25 ? C.grid : "#7cb342"); }
  const anim = (id, p, rev) => { const e = $(id); if (!e) return; const v = Math.abs(p || 0); e.style.opacity = v > 0.01 ? 1 : 0; e.style.strokeDashoffset = ((rev ? 1 : -1) * ms * 0.012 * (0.6 + Math.min(4, v))) % 1000; };
  anim("fPV", r.pv, false); anim("fLoad", r.load, false);
  anim("fBat", r.bat, r.bat > 0); anim("fGrid", r.grid, r.grid > 0);
  // sun position across the sky
  const sun = $("sun"); if (sun) { const el = Math.max(-5, r.el || 0); const x = 40 + ((r.az || 180) - 60) / 240 * 460; sun.setAttribute("cx", Math.max(20, Math.min(540, x))); sun.setAttribute("cy", 90 - el * 1.2); sun.style.opacity = el > 0 ? 1 : .15; }
  const issues = [];
  if (r.unmet > 0.01) issues.push(`⚠ ${fmt(r.unmet, 2)} kW load not supplied`);
  if (r.curtail > 0.01) issues.push(`PV curtailed ${fmt(r.curtail, 2)} kW`);
  if (r.outage) issues.push("Grid outage: backup mode");
  set("status", issues.join(" · "));
}

/* ---------------- oscilloscope ---------------- */
const sc = $("scope"), sctx = sc.getContext("2d");
function sizeCanvas(cv) { const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w * r || cv.height !== h * r) { cv.width = w * r; cv.height = h * r; } const c = cv.getContext("2d"); c.setTransform(r, 0, 0, r, 0, 0); return [w, h, c]; }
function scopeGrid(c, w, h, xl, yl) {
  c.fillStyle = "#14221d"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(201,239,99,.09)"; c.lineWidth = 1;
  for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * w / 10, 0); c.lineTo(i * w / 10, h); c.stroke(); }
  for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(0, i * h / 8); c.lineTo(w, i * h / 8); c.stroke(); }
  c.strokeStyle = "rgba(201,239,99,.25)"; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  c.fillStyle = "rgba(244,242,234,.55)"; c.font = "11px JetBrains Mono"; if (xl) c.fillText(xl, w - c.measureText(xl).width - 8, h - 8); if (yl) c.fillText(yl, 8, 14);
}
function trace(c, w, h, fn, n, col, lw = 2, glow = true) {
  c.beginPath(); c.strokeStyle = col; c.lineWidth = lw; c.shadowColor = col; c.shadowBlur = glow ? 8 : 0;
  for (let i = 0; i <= n; i++) { const [x, y] = fn(i / n); i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h); }
  c.stroke(); c.shadowBlur = 0;
}
function label(c, items, w) { c.font = "12px JetBrains Mono"; let x = 10; items.forEach(([t, col]) => { c.fillStyle = col; c.fillText(t, x, 30); x += c.measureText(t).width + 18; }); }
function setReadout(items) { $("readout").innerHTML = items.map(([v, k]) => `<div><b>${v}</b><small>${k}</small></div>`).join(""); }

function drawScope(r, ms) {
  const [w, h, c] = sizeCanvas(sc); const tScroll = ms / 4000 * 0.02; // slow scroll
  if (tab === "ac" || tab === "grid") {
    const isGrid = tab === "grid";
    if (isGrid && (cfg.mode === "offgrid" || r.outage)) { scopeGrid(c, w, h); c.fillStyle = "#e66c55"; c.font = "16px JetBrains Mono"; c.fillText(cfg.mode === "offgrid" ? "No grid connection (off-grid system)" : "Grid outage: inverter is islanded", 20, h / 2 - 10); setReadout([["0 V", "Grid voltage"], ["0 A", "Grid current"], ["–", "Direction"], ["–", "Frequency"]]); return; }
    const p = isGrid ? Math.abs(r.grid || 0) : Math.max(0.001, (r.pv || 0) + Math.max(0, r.bat || 0) + (cfg.mode !== "ongrid" && r.grid > 0 && r.outage ? 0 : 0));
    const pAC = isGrid ? p : (cfg.mode === "ongrid" ? (r.pv || 0) : Math.min(r.load || 0, (r.pv || 0) + Math.max(0, r.bat || 0)));
    const pf = isGrid ? 0.99 : 0.95, thd = pAC < 0.2 * cfg.inverter.kW ? 0.06 : 0.025;
    const shift = isGrid && r.grid < 0 ? 180 : 0;
    const ipkMax = cfg.inverter.kW * 1000 / 230 * Math.SQRT2 * 1.15;
    scopeGrid(c, w, h, "5 ms/div", "CH1 ≈100 V/div · CH2 " + fmt(ipkMax / 3.36, 1) + " A/div");
    const span = 0.05;
    trace(c, w, h, f => { const t = tScroll + f * span; const s = S.acWave(pAC, pf, 230, t, thd, shift); return [f, 0.5 - s.v / 340 * 0.42]; }, 400, "#c9ef63");
    trace(c, w, h, f => { const t = tScroll + f * span; const s = S.acWave(pAC, pf, 230, t, thd, shift); return [f, 0.5 - s.i / ipkMax * 0.42]; }, 400, isGrid ? "#e66c55" : "#66b9c5");
    label(c, [["CH1 V", "#c9ef63"], [isGrid ? "CH2 I grid" : "CH2 I load", isGrid ? "#e66c55" : "#66b9c5"]], w);
    const irms = pAC * 1000 / (230 * pf);
    setReadout(isGrid ? [["230 V", "Grid Vrms"], [fmt(irms, 1) + " A", "Grid Irms"], [r.grid < -0.01 ? "Export ↑" : r.grid > 0.01 ? "Import ↓" : "Idle", "Power flow"], ["50.0 Hz", "Frequency"]]
      : [["230 V", "Vrms"], [fmt(irms, 1) + " A", "Irms"], [fmt(pAC, 2) + " kW", "AC power"], [fmt(thd * 100, 1) + "%", "Current THD (est.)"]]);
  } else if (tab === "pwm") {
    const vdc = cfg.mode === "ongrid" ? 380 : Math.max(380, cfg.battery.voltage * 8);
    const fc = 1050, m = 0.85, span = 0.02;
    scopeGrid(c, w, h, "2 ms/div", "carrier 1.05 kHz (shown slow)");
    // top half: reference vs carrier ; bottom: bridge output + filtered
    trace(c, w, h, f => { const s = S.spwm(tScroll + f * span, m, fc, 1); return [f, 0.25 - s.tri * 0.2]; }, 900, "rgba(244,242,234,.5)", 1, false);
    trace(c, w, h, f => { const s = S.spwm(tScroll + f * span, m, fc, 1); return [f, 0.25 - s.ref * 0.2]; }, 300, "#c9ef63");
    trace(c, w, h, f => { const s = S.spwm(tScroll + f * span, m, fc, 1); return [f, 0.74 - s.out * 0.2]; }, 1600, "#66b9c5", 1.2, false);
    trace(c, w, h, f => [f, 0.74 - m * Math.sin(2 * Math.PI * 50 * (tScroll + f * span)) * 0.2], 300, "#ffc83d", 2.4);
    label(c, [["ref", "#c9ef63"], ["carrier", "rgba(244,242,234,.6)"], ["H-bridge out", "#66b9c5"], ["after LC filter", "#ffc83d"]], w);
    setReadout([[fmt(vdc, 0) + " V", "DC link"], ["0.85", "Modulation index"], ["1.05 kHz", "Carrier (display)"], ["Unipolar", "SPWM scheme"]]);
  } else if (tab === "iv") {
    const m = cfg.array.module, sd = S.stringDesign(cfg), g = Math.max(r.poa || 0, 0);
    const iv = S.ivCurve(m, Math.max(g, 1), r.tc || 25), ref = S.ivCurve(m, 1000, 25);
    const Vs = sd.series, Is = sd.strings, vmax = ref.voc * Vs * 1.05, imax = ref.isc * Is * 1.1, pmax = ref.pmp * Vs * Is * 1.1;
    scopeGrid(c, w, h, "V →", "I / P");
    const pad = (x, y) => [0.06 + x * 0.9, 0.92 - y * 0.82];
    trace(c, w, h, f => { const p = ref.pts[Math.round(f * (ref.pts.length - 1))]; return pad(p[0] * Vs / vmax, p[1] * Is / imax); }, ref.pts.length - 1, "rgba(244,242,234,.3)", 1, false);
    if (g > 1) {
      trace(c, w, h, f => { const p = iv.pts[Math.round(f * (iv.pts.length - 1))]; return pad(p[0] * Vs / vmax, p[1] * Is / imax); }, iv.pts.length - 1, "#66b9c5");
      trace(c, w, h, f => { const p = iv.pts[Math.round(f * (iv.pts.length - 1))]; return pad(p[0] * Vs / vmax, p[0] * p[1] * Vs * Is / pmax); }, iv.pts.length - 1, "#ffc83d");
      const [mx, my] = pad(iv.vmp * Vs / vmax, iv.imp * Is / imax);
      c.fillStyle = "#c9ef63"; c.beginPath(); c.arc(mx * w, my * h, 6, 0, 7); c.fill();
      c.fillStyle = "#c9ef63"; c.font = "12px JetBrains Mono"; c.fillText("MPP", mx * w + 9, my * h - 6);
    } else { c.fillStyle = "rgba(244,242,234,.6)"; c.font = "14px JetBrains Mono"; c.fillText("Night: no irradiance", w / 2 - 80, h / 2); }
    label(c, [["I–V now", "#66b9c5"], ["P–V now", "#ffc83d"], ["STC 1000 W/m²", "rgba(244,242,234,.5)"]], w);
    setReadout([[fmt(iv.vmp * Vs, 0) + " V", `Vmp (${Vs} in series)`], [fmt(iv.imp * Is, 1) + " A", `Imp (${Is} string${Is > 1 ? "s" : ""})`], [fmt(g > 1 ? iv.pmp * Vs * Is / 1000 : 0, 2) + " kW", "DC power at MPP"], [fmt(r.tc, 0) + " °C", "Cell temperature"]]);
  } else if (tab === "day") {
    const max = Math.max(1, ...day.map(d => Math.max(d.pv, d.load, Math.abs(d.grid), Math.abs(d.bat)))) * 1.1;
    scopeGrid(c, w, h, "0–24 h", fmt(max, 1) + " kW full scale");
    const y = v => 0.5 - v / max * 0.45;
    const series = [["pv", "#ffc83d", "PV"], ["load", "#f4f2ea", "Load"], ["grid", "#e66c55", "Grid (+import)"]];
    if (cfg.mode !== "ongrid") series.push(["bat", "#66b9c5", "Battery (+discharge)"]);
    series.forEach(([k, col]) => trace(c, w, h, f => { const d = day[Math.min(day.length - 1, Math.round(f * (day.length - 1)))]; return [f, y(d[k])]; }, day.length - 1, col, 1.8, false));
    const cx = tHour / 24 * w; c.strokeStyle = "#c9ef63"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, h); c.stroke(); c.setLineDash([]);
    label(c, series.map(s => [s[2], s[1]]), w);
    const E = k => day.reduce((a, d) => a + Math.max(0, d[k]) / SPH, 0);
    setReadout([[fmt(E("pv"), 1) + " kWh", "PV today"], [fmt(E("load"), 1) + " kWh", "Load today"], [fmt(E("grid"), 1) + " kWh", "Grid import"], [fmt(day.reduce((a, d) => a + Math.max(0, -d.grid) / SPH, 0), 1) + " kWh", "Grid export"]]);
  } else if (tab === "soc") {
    scopeGrid(c, w, h, "0–24 h", "SOC 0–100%");
    if (cfg.mode === "ongrid") { c.fillStyle = "rgba(244,242,234,.6)"; c.font = "14px JetBrains Mono"; c.fillText("No battery in a grid-tie system. Switch to Off-grid or Hybrid.", 20, h / 2); setReadout([["–", "SOC"], ["–", "Battery power"], ["–", "Min SOC today"], ["–", "Throughput"]]); return; }
    trace(c, w, h, f => { const d = day[Math.min(day.length - 1, Math.round(f * (day.length - 1)))]; return [f, 0.95 - d.soc * 0.9]; }, day.length - 1, "#9b8cf0", 2.4);
    const bm = Math.max(0.5, cfg.battery.kWh * cfg.battery.cRate);
    trace(c, w, h, f => { const d = day[Math.min(day.length - 1, Math.round(f * (day.length - 1)))]; return [f, 0.5 - d.bat / bm * 0.4]; }, day.length - 1, "#66b9c5", 1.4, false);
    const fl = 0.95 - (1 - cfg.battery.dod) * 0.9; c.strokeStyle = "#e66c55"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(0, fl * h); c.lineTo(w, fl * h); c.stroke(); c.setLineDash([]);
    const cx = tHour / 24 * w; c.strokeStyle = "#c9ef63"; c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, h); c.stroke();
    label(c, [["SOC", "#9b8cf0"], ["power (+discharge)", "#66b9c5"], ["DoD limit", "#e66c55"]], w);
    setReadout([[fmt((r.soc || 0) * 100, 0) + "%", "State of charge"], [fmt(r.bat, 2) + " kW", r.bat > 0 ? "Discharging" : r.bat < 0 ? "Charging" : "Idle"], [fmt(Math.min(...day.map(d => d.soc)) * 100, 0) + "%", "Min SOC today"], [fmt(day.reduce((a, d) => a + Math.abs(d.bat) / SPH, 0), 1) + " kWh", "Throughput today"]]);
  }
}
$("tabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; tab = b.dataset.t; [...$("tabs").children].forEach(x => x.setAttribute("aria-selected", x === b)); };
$("play").onclick = () => { playing = !playing; $("play").textContent = playing ? "❚❚" : "▶"; };
$("time").oninput = e => { tHour = +e.target.value; };
$("speed").onchange = e => speed = +e.target.value;
$("month").onchange = () => recomputeDay();
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (still) { playing = false; $("play").textContent = "▶"; }
function frame(ts) {
  const dt = lastTs ? Math.min(100, ts - lastTs) : 16; lastTs = ts;
  if (playing) { tHour = (tHour + dt / 1000 * speed * 0.6) % 24; $("time").value = tHour; }
  const hh = Math.floor(tHour), mm = Math.floor((tHour - hh) * 60);
  $("clock").textContent = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
  const r = sampleAt(tHour); updateFlow(r, ts); drawScope(r, playing ? ts : 0);
  requestAnimationFrame(frame);
}

/* ---------------- charts (annual) ---------------- */
function barChart(cv, groups, series, opts = {}) {
  const [w, h, c] = sizeCanvas(cv); c.clearRect(0, 0, w, h);
  const L = 46, Bm = 24, T = 8, max = Math.max(1, ...groups.flatMap(g => series.map(s => s.get(g)))) * 1.08;
  c.font = "11px Inter"; c.fillStyle = "#5a6b64"; c.strokeStyle = "rgba(20,34,29,.1)";
  for (let i = 0; i <= 4; i++) { const y = T + (h - T - Bm) * (1 - i / 4); c.beginPath(); c.moveTo(L, y); c.lineTo(w, y); c.stroke(); c.fillText(fmt(max * i / 4, 0), 2, y + 4); }
  const gw = (w - L) / groups.length, bw = Math.min(16, gw / (series.length + 1));
  groups.forEach((g, i) => {
    series.forEach((s, j) => { const v = s.get(g), bh = (h - T - Bm) * v / max; c.fillStyle = s.color; c.fillRect(L + i * gw + (gw - bw * series.length) / 2 + j * bw, h - Bm - bh, bw - 1, bh); });
    c.fillStyle = "#5a6b64"; c.fillText(opts.labels[i], L + i * gw + gw / 2 - 9, h - 8);
  });
}
function lineChart(cv, ys, color, opts = {}) {
  const [w, h, c] = sizeCanvas(cv); c.clearRect(0, 0, w, h);
  const L = 62, Bm = 24, T = 8, mn = Math.min(0, ...ys), mx = Math.max(...ys) * 1.05, sy = v => T + (h - T - Bm) * (1 - (v - mn) / (mx - mn || 1));
  c.font = "11px Inter"; c.fillStyle = "#5a6b64"; c.strokeStyle = "rgba(20,34,29,.1)";
  for (let i = 0; i <= 4; i++) { const v = mn + (mx - mn) * i / 4, y = sy(v); c.beginPath(); c.moveTo(L, y); c.lineTo(w, y); c.stroke(); c.fillText(opts.fmt ? opts.fmt(v) : fmt(v), 2, y + 4); }
  c.strokeStyle = "#14221d"; c.beginPath(); c.moveTo(L, sy(0)); c.lineTo(w, sy(0)); c.stroke();
  c.strokeStyle = color; c.lineWidth = 2.5; c.beginPath();
  ys.forEach((v, i) => { const x = L + (w - L) * i / (ys.length - 1); i ? c.lineTo(x, sy(v)) : c.moveTo(x, sy(v)); }); c.stroke(); c.lineWidth = 1;
  (opts.xl || []).forEach(([i, t]) => { c.fillStyle = "#5a6b64"; c.fillText(t, L + (w - L) * i / (ys.length - 1) - 8, h - 8); });
}

function renderAnalysis(res) {
  const T = res.totals, F = res.finance, off = cfg.mode === "offgrid";
  const kp = [
    [fmt(T.pv, 0) + " kWh", "AC energy per year", true], [fmt(res.specificYield, 0), "kWh per kWp per year"], [fmt(res.pr * 100, 1) + "%", "Performance ratio"],
    [fmt(res.cuf * 100, 1) + "%", "Capacity utilisation factor"],
    off ? [fmt(res.lolp * 100, 1) + "%", "Loss-of-load probability"] : [fmt(res.selfConsumption * 100, 0) + "%", "Self-consumption"],
    [fmt(res.solarFraction * 100, 0) + "%", off ? "Load met by solar" : "Solar fraction of load"],
    [rupee(F.capex), "Net investment"], [rupee(F.savingsY1), "Savings in year 1", true], [F.payback ? fmt(F.payback, 1) + " yrs" : "> 25 yrs", "Simple payback"],
    [rupee(F.npv), "25-year NPV @ " + cfg.finance.discount + "%"], ["₹" + fmt(F.lcoe, 2), "LCOE per kWh"], [fmt(F.co2, 1) + " t", "CO₂ avoided per year"]
  ];
  if (cfg.mode !== "ongrid") kp.splice(6, 0, [fmt(res.batCycles, 0), "Battery cycles per year"]);
  const rows = res.monthly.map((m, i) => `<tr><td>${MONTHS[i]}</td><td class="num">${fmt(m.poa, 0)}</td><td class="num">${fmt(m.pv, 0)}</td><td class="num">${fmt(m.load, 0)}</td>${off ? `<td class="num">${fmt(m.unmet, 1)}</td><td class="num">${fmt(m.curtail, 0)}</td>` : `<td class="num">${fmt(m.imp, 0)}</td><td class="num">${fmt(m.exp, 0)}</td>`}</tr>`).join("");
  $("analysis").innerHTML = `<div class="kpis">${kp.map(([v, k, hl]) => `<div class="kpi${hl ? " hl" : ""}"><b>${v}</b><small>${k}</small></div>`).join("")}</div>
  <div class="grid2">
    <div class="chart"><h3>Monthly energy (kWh)</h3><canvas id="cMonth"></canvas><div class="legend"><span><i style="background:${C.pv}"></i>PV</span><span><i style="background:${C.load}"></i>Load</span>${off ? `<span><i style="background:${C.grid}"></i>Unmet</span>` : `<span><i style="background:${C.grid}"></i>Import</span><span><i style="background:${C.exp}"></i>Export</span>`}</div></div>
    <div class="chart"><h3>Cumulative cash flow (₹)</h3><canvas id="cCash"></canvas><div class="legend"><span>Breaks even after ${F.payback ? fmt(F.payback, 1) + " years" : "more than 25 years"} · ${fmt(cfg.finance.degradation, 1)}% degradation and ${fmt(cfg.finance.escalation, 1)}% tariff rise per year${cfg.mode !== "ongrid" ? ` · battery replaced in year ${cfg.finance.batteryLife}` : ""}</span></div></div>
    ${cfg.mode !== "ongrid" ? `<div class="chart"><h3>Battery state of charge, end of each day</h3><canvas id="cSoc"></canvas></div>` : ""}
    <div class="chart" style="overflow-x:auto"><h3>Monthly table</h3><table><tr><th>Month</th><th>Sun kWh/m²</th><th>PV kWh</th><th>Load kWh</th>${off ? "<th>Unmet kWh</th><th>Curtailed kWh</th>" : "<th>Import kWh</th><th>Export kWh</th>"}</tr>${rows}</table></div>
  </div>`;
  const ser = [{ color: C.pv, get: i => res.monthly[i].pv }, { color: C.load, get: i => res.monthly[i].load }];
  if (off) ser.push({ color: C.grid, get: i => res.monthly[i].unmet }); else ser.push({ color: C.grid, get: i => res.monthly[i].imp }, { color: C.exp, get: i => res.monthly[i].exp });
  barChart($("cMonth"), [...Array(12).keys()], ser, { labels: MONTHS });
  lineChart($("cCash"), [-F.capex, ...F.cash], "#2e7d32", { fmt: v => (v / 100000).toFixed(1) + "L", xl: [5, 10, 15, 20, 25].map(y => [y, "Y" + y]) });
  if ($("cSoc")) lineChart($("cSoc"), res.socDaily.map(x => x * 100), C.soc, { fmt: v => fmt(v, 0) + "%", xl: [0, 59, 120, 181, 243, 304].map((d, i) => [d, MONTHS[i * 2]]) });
}

/* ---------------- credit-gated actions ---------------- */
$("runYear").onclick = async () => {
  if (!(await B.spend("simulation"))) return;
  $("runYear").disabled = true; $("runYear").firstChild.textContent = "Simulating… ";
  setTimeout(() => {
    lastYear = S.simulateYear(cfg); renderAnalysis(lastYear);
    $("report").disabled = false; $("runYear").disabled = false; $("runYear").firstChild.textContent = "Run 8,760-hour simulation";
    toast("Year simulated: 8,760 hourly steps.");
  }, 30);
};
$("report").onclick = async () => { if (!lastYear) return; if (!(await B.spend("report"))) return; makeReport(lastYear); };
$("save").onclick = async () => {
  const title = `${modeName()} · ${fmt(cfg.array.nModules * cfg.array.module.p / 1000, 2)} kWp · ${cfg.city}`;
  const ok = await B.saveProject(title, cfg); if (ok) { toast("Project saved."); listProjects(); }
};
function modeName() { return { ongrid: "Rooftop on-grid", offgrid: "Off-grid", hybrid: "Hybrid" }[cfg.mode]; }
async function listProjects() {
  const list = await B.listProjects(); if (!list) { $("projPanel").hidden = true; return; }
  $("projPanel").hidden = false;
  $("projects").innerHTML = list.length ? list.map(p => `<div class="proj"><span><b></b><br><small></small></span><button class="btn mini" data-open="${p.id}">Open</button></div>`).join("") : `<p class="hint">No saved projects yet.</p>`;
  [...$("projects").querySelectorAll(".proj")].forEach((el, i) => { el.querySelector("b").textContent = list[i].title; el.querySelector("small").textContent = new Date(list[i].created_at).toLocaleString(); });
  $("projects").onclick = e => { const id = e.target.dataset.open; if (!id) return; const p = list.find(x => x.id == id); if (p) { cfg = mergeDeep(JSON.parse(JSON.stringify(DEF)), p.data); toInputs(); invalidate(); scrollTo({ top: 0, behavior: "smooth" }); toast("Project opened."); } };
}
function mergeDeep(a, b) { for (const k in b) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k]) mergeDeep(a[k], b[k]); else a[k] = b[k]; } return a; }
B.onChange(() => listProjects());

/* ---------------- PDF report ---------------- */
function chartImage(draw, w = 900, h = 380) { const cv = document.createElement("canvas"); cv.style.width = w + "px"; cv.style.height = h + "px"; document.body.appendChild(cv); draw(cv); const url = cv.toDataURL("image/png"); cv.remove(); return url; }
function makeReport(res) {
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: "mm", format: "a4" });
  const T = res.totals, F = res.finance, sd = S.stringDesign(cfg), kWp = res.kWp; let y = 18;
  const H = (t) => { doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(t, 15, y); y += 7; doc.setFont("helvetica", "normal"); doc.setFontSize(10); };
  const row = (k, v) => { doc.text(k, 15, y); doc.text(String(v), 120, y); y += 5.5; };
  doc.setFillColor(20, 34, 29); doc.rect(0, 0, 210, 12, "F"); doc.setTextColor(201, 239, 99); doc.setFontSize(10); doc.text("SolarLab · by Dr. J. P. Desai · djignesh02.github.io", 15, 8); doc.setTextColor(20, 34, 29);
  y = 24; doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.text(`${modeName()} PV system: ${fmt(kWp, 2)} kWp`, 15, y); y += 7;
  doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.text(`${cfg.city} (${cfg.site.lat}°N) · tilt ${cfg.site.tilt}° · azimuth ${cfg.site.azim}° · ${new Date().toLocaleDateString()}`, 15, y); y += 9;
  H("1. Key results");
  row("Annual AC energy", fmt(T.pv, 0) + " kWh"); row("Specific yield / PR / CUF", `${fmt(res.specificYield, 0)} kWh/kWp · ${fmt(res.pr * 100, 1)}% · ${fmt(res.cuf * 100, 1)}%`);
  row("Annual load", fmt(T.load, 0) + " kWh");
  if (cfg.mode === "offgrid") { row("Load met by solar", fmt(res.solarFraction * 100, 1) + "%"); row("Loss-of-load probability", fmt(res.lolp * 100, 2) + "%"); }
  else { row("Grid import / export", `${fmt(T.imp, 0)} / ${fmt(T.exp, 0)} kWh`); row("Self-consumption", fmt(res.selfConsumption * 100, 0) + "%"); }
  if (cfg.mode !== "ongrid") row("Battery cycles per year", fmt(res.batCycles, 0));
  row("Net investment", rupee(F.capex)); row("Year-1 savings", rupee(F.savingsY1)); row("Simple payback", F.payback ? fmt(F.payback, 1) + " years" : "> 25 years");
  row("25-year NPV / LCOE", `${rupee(F.npv)} / ₹${fmt(F.lcoe, 2)} per kWh`.replace(/₹/g, "Rs ")); row("CO2 avoided", fmt(F.co2, 1) + " t/yr");
  y += 3; H("2. Monthly energy");
  const img = chartImage(cv => barChart(cv, [...Array(12).keys()], [{ color: C.pv, get: i => res.monthly[i].pv }, { color: C.load, get: i => res.monthly[i].load }, { color: C.grid, get: i => cfg.mode === "offgrid" ? res.monthly[i].unmet : res.monthly[i].imp }], { labels: MONTHS }));
  doc.addImage(img, "PNG", 15, y, 180, 76); y += 80; doc.setFontSize(8); doc.text("Yellow: PV · Dark: load · Red: " + (cfg.mode === "offgrid" ? "unmet load" : "grid import"), 15, y); y += 8;
  doc.addPage(); y = 18;
  H("3. Equipment & bill of materials");
  const bom = [["PV modules", `${cfg.array.nModules} × ${cfg.moduleName}`], ["Inverter", `${cfg.inverter.kW} kW ${modeName().toLowerCase()} inverter`],
    ["String design", `${sd.series} in series × ${sd.strings} strings, Voc(cold) ${fmt(sd.stringVocCold, 0)} V`], ["Mounting", `${cfg.roof.mount === "flush" ? "Flush" : "Tilted"} structure, ${cfg.site.tilt}° tilt`],
    ["DC protection", `gPV fuse ${sd.fuseA} A per string, DC SPD Type II, DC isolator`], ["AC protection", "MCB/RCCB, AC SPD Type II, ACDB"], ["Earthing", "Separate DC and AC earth pits, lightning arrester"]];
  if (cfg.mode !== "ongrid") bom.push(["Battery", `${cfg.battery.kWh} kWh @ ${cfg.battery.voltage} V (${fmt(cfg.battery.kWh * 1000 / cfg.battery.voltage, 0)} Ah), DoD ${cfg.battery.dod * 100}%`]);
  if (cfg.mode !== "offgrid") bom.push(["Metering", cfg.finance.netMetering ? "Bi-directional net meter" : "Export meter"]);
  bom.forEach(([k, v]) => row(k, v));
  y += 4; H("4. Single-line diagram");
  const sx = 15, sy = y + 4; doc.setDrawColor(20, 34, 29); doc.setLineWidth(.5);
  const box = (x, yy, w, h, t) => { doc.rect(x, yy, w, h); doc.setFontSize(8); doc.text(t, x + w / 2, yy + h / 2 + 1, { align: "center" }); };
  box(sx, sy, 30, 14, "PV array"); box(sx + 40, sy, 24, 14, "DCDB"); box(sx + 74, sy, 30, 14, "Inverter"); box(sx + 114, sy, 24, 14, "ACDB"); box(sx + 148, sy, 30, 14, cfg.mode === "offgrid" ? "Loads" : "Net meter");
  [[30, 40], [64, 74], [104, 114], [138, 148]].forEach(([a, b]) => doc.line(sx + a, sy + 7, sx + b, sy + 7));
  if (cfg.mode !== "ongrid") { box(sx + 74, sy + 26, 30, 12, "Battery"); doc.line(sx + 89, sy + 14, sx + 89, sy + 26); }
  if (cfg.mode !== "offgrid") { box(sx + 148, sy + 26, 30, 12, "Loads / grid"); doc.line(sx + 163, sy + 14, sx + 163, sy + 26); }
  y = sy + 48;
  H("5. Assumptions");
  doc.setFontSize(9);
  [`Climate: ${cfg.climateName} (cloudiness scale ${cfg.climate.scale}); clear-sky irradiance model; shading ${cfg.site.shading}%; system losses ${cfg.array.losses}%.`,
   `Tariff Rs ${cfg.finance.tariff}/kWh, ${cfg.finance.netMetering ? "net metering" : "export Rs " + cfg.finance.exportRate + "/kWh"}; PV Rs ${fmt(cfg.finance.costPerKWp)}/kWp; battery Rs ${fmt(cfg.finance.batteryCostPerKWh)}/kWh; subsidy Rs ${fmt(cfg.finance.subsidy)}.`,
   `Degradation ${cfg.finance.degradation}%/yr, tariff escalation ${cfg.finance.escalation}%/yr, discount rate ${cfg.finance.discount}%, O&M ${cfg.finance.omPct}%/yr.`,
   "Preliminary engineering estimate. Verify with site survey, measured irradiance data, structural check and local DISCOM / CEA regulations."].forEach(t => { const l = doc.splitTextToSize(t, 180); doc.text(l, 15, y); y += l.length * 4.6 + 1; });
  doc.save(`SolarLab-${cfg.mode}-${fmt(kWp, 1)}kWp.pdf`);
  toast("Report downloaded.");
}

/* ---------------- misc ---------------- */
let toastT; function toast(t) { const e = $("toast"); e.textContent = t; e.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(() => e.style.display = "none", 3500); }
window.SolarToast = toast;
let inv = 0;
function invalidate() {
  clearTimeout(inv); inv = setTimeout(() => {
    recomputeDay(); flowSVG(); drawRoof(); drawSizing();
    if (lastYear) { lastYear = null; $("report").disabled = true; $("analysis").innerHTML = `<div class="locked"><h3>The design has changed</h3><p>Run the annual simulation again to update the results.</p></div>`; }
  }, 60);
}
document.querySelector("aside").addEventListener("input", onInput);
toInputs(); recomputeDay(); flowSVG(); drawRoof(); drawSizing();
requestAnimationFrame(frame);
})();
