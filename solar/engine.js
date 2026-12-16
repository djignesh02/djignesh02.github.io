/* SolarEngine — physics + dispatch + finance for rooftop (on-grid), off-grid and hybrid PV.
   Preliminary-design models (clear-sky + cloudiness factor). Verify bankable designs with measured
   irradiance data (e.g. NASA POWER / PVsyst). Dr. J. P. Desai — djignesh02.github.io */
(function (root) {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MID_DOY = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];

  /* ---------------- presets (editable estimates) ---------------- */
  const CITIES = {
    "Navsari": 20.95, "Surat": 21.17, "Ahmedabad": 23.02, "Vadodara": 22.31, "Rajkot": 22.30,
    "Gandhinagar": 23.22, "Mumbai": 19.08, "Pune": 18.52, "Delhi": 28.61, "Jaipur": 26.91,
    "Bengaluru": 12.97, "Chennai": 13.08, "Hyderabad": 17.39, "Kolkata": 22.57, "Lucknow": 26.85
  };
  // monthly sky clearness (0–1) and mean ambient °C — generic estimates, user-editable
  const CLIMATES = {
    "India – monsoon (west/central)": { k: [.80, .82, .82, .80, .76, .56, .45, .47, .60, .76, .80, .80], t: [21, 23, 28, 32, 33, 31, 29, 28, 29, 29, 26, 22] },
    "India – south": { k: [.76, .80, .80, .76, .72, .60, .55, .57, .62, .64, .64, .70], t: [24, 26, 28, 30, 30, 28, 27, 27, 27, 26, 25, 24] },
    "India – north": { k: [.62, .70, .74, .78, .78, .70, .55, .55, .66, .78, .74, .64], t: [14, 17, 23, 29, 33, 34, 31, 30, 29, 26, 20, 15] },
    "Dry / desert": { k: [.82, .84, .84, .84, .82, .78, .70, .70, .78, .84, .82, .82], t: [17, 20, 26, 31, 35, 35, 32, 30, 30, 28, 23, 18] }
  };
  const MODULES = {
    "540 Wp mono PERC": { p: 540, voc: 49.5, isc: 13.85, vmp: 41.6, imp: 12.98, gp: -0.35, bv: -0.27, ai: 0.048, noct: 45, l: 2.256, w: 1.133 },
    "440 Wp TOPCon": { p: 440, voc: 39.8, isc: 13.9, vmp: 33.2, imp: 13.25, gp: -0.30, bv: -0.25, ai: 0.046, noct: 43, l: 1.722, w: 1.134 },
    "335 Wp poly": { p: 335, voc: 46.0, isc: 9.3, vmp: 37.6, imp: 8.91, gp: -0.39, bv: -0.31, ai: 0.05, noct: 45, l: 1.956, w: 0.992 }
  };
  const LOAD_SHAPES = { // relative hourly shape, 0..23
    residential: [.35, .3, .28, .28, .3, .45, .7, .8, .65, .5, .45, .45, .5, .5, .48, .5, .6, .8, 1, 1, .95, .85, .65, .45],
    commercial: [.15, .15, .15, .15, .15, .2, .3, .55, .85, 1, 1, 1, .9, 1, 1, .95, .85, .6, .35, .25, .2, .18, .15, .15],
    pump: [0, 0, 0, 0, 0, 0, 0, .2, .8, 1, 1, 1, 1, 1, 1, 1, .7, .2, 0, 0, 0, 0, 0, 0],
    flat: Array(24).fill(1)
  };

  /* ---------------- seeded random ---------------- */
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ---------------- solar geometry & irradiance ---------------- */
  function sunPos(lat, doy, hour) {
    const decl = 23.45 * Math.sin(D2R * 360 / 365 * (284 + doy)) * D2R;
    const ha = (hour - 12) * 15 * D2R, phi = lat * D2R;
    const sinEl = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha);
    const el = Math.asin(Math.max(-1, Math.min(1, sinEl)));
    let cosAz = (Math.sin(decl) - Math.sin(el) * Math.sin(phi)) / (Math.cos(el) * Math.cos(phi) || 1e-9);
    cosAz = Math.max(-1, Math.min(1, cosAz));
    let az = Math.acos(cosAz) * R2D; if (ha > 0) az = 360 - az; // from north, clockwise
    return { el: el * R2D, az, decl: decl * R2D };
  }
  // clear-sky (Meinel air-mass model) scaled by clearness k
  function irradiance(lat, doy, hour, tilt, azim, k, albedo = 0.2) {
    const s = sunPos(lat, doy, hour);
    if (s.el <= 0.5) return { ghi: 0, dni: 0, dhi: 0, poa: 0, el: s.el, az: s.az };
    const z = (90 - s.el) * D2R;
    const am = 1 / (Math.cos(z) + 0.50572 * Math.pow(96.07995 - (90 - s.el), -1.6364));
    const e0 = 1361 * (1 + 0.033 * Math.cos(2 * Math.PI * doy / 365));
    const dniC = e0 * Math.pow(0.7, Math.pow(am, 0.678));
    const dhiC = 0.1 * dniC;
    const ghiC = dniC * Math.cos(z) + dhiC;
    const dni = dniC * Math.pow(k, 1.6);
    const ghi = ghiC * (0.25 + 0.75 * k);
    const dhi = Math.max(0, ghi - dni * Math.cos(z));
    const b = tilt * D2R;
    const cosAoi = Math.cos(z) * Math.cos(b) + Math.sin(z) * Math.sin(b) * Math.cos((s.az - azim) * D2R);
    const poa = Math.max(0, dni * Math.max(0, cosAoi) * iam(cosAoi) + dhi * (1 + Math.cos(b)) / 2 + ghi * albedo * (1 - Math.cos(b)) / 2);
    return { ghi, dni, dhi, poa, el: s.el, az: s.az };
  }
  const iam = c => c <= 0 ? 0 : Math.max(0, 1 - 0.05 * (1 / c - 1)); // ASHRAE b0 = 0.05

  /* ---------------- PV module electrical model ---------------- */
  function cellTemp(ta, g, noct) { return ta + (noct - 20) / 800 * g; }
  function ivCurve(m, g, tc, n = 80) {
    if (g < 1) return { pts: [[0, 0], [m.voc, 0]], vmp: 0, imp: 0, pmp: 0, voc: 0, isc: 0 };
    const isc = m.isc * g / 1000 * (1 + m.ai / 100 * (tc - 25));
    const voc = Math.max(1, m.voc * (1 + m.bv / 100 * (tc - 25)) * (1 + 0.045 * Math.log(g / 1000)));
    const c2 = (m.vmp / m.voc - 1) / Math.log(1 - m.imp / m.isc);
    const c1 = (1 - m.imp / m.isc) * Math.exp(-m.vmp / (c2 * m.voc));
    const pts = []; let best = [0, 0, 0];
    for (let i = 0; i <= n; i++) {
      const v = voc * i / n;
      const I = Math.max(0, isc * (1 - c1 * (Math.exp(v / (c2 * voc)) - 1)));
      pts.push([v, I]); if (v * I > best[2]) best = [v, I, v * I];
    }
    // scale so Pmp follows the datasheet temperature coefficient
    const pTarget = m.p * g / 1000 * (1 + m.gp / 100 * (tc - 25));
    const f = best[2] > 0 ? Math.sqrt(pTarget / best[2]) : 1;
    pts.forEach(p => { p[0] *= f; p[1] *= f; });
    return { pts, vmp: best[0] * f, imp: best[1] * f, pmp: pTarget, voc: voc * f, isc: isc * f };
  }

  /* ---------------- inverter ---------------- */
  function invEff(p, etaMax) { // p = per-unit loading
    if (p <= 0.005) return 0;
    return Math.max(0, etaMax - 0.012 / p * 0.25 - 0.01 * p);
  }

  /* ---------------- load model ---------------- */
  function loadAt(cfg, hour, month) {
    const L = cfg.load;
    let base;
    if (L.mode === "appliances") base = applianceProfile(L.appliances)[Math.floor(hour) % 24];
    else if (L.mode === "custom") base = (L.custom[Math.floor(hour) % 24] || 0);
    else {
      const shape = LOAD_SHAPES[L.shape] || LOAD_SHAPES.residential;
      const sum = shape.reduce((a, b) => a + b, 0);
      base = L.dailyKWh * shape[Math.floor(hour) % 24] / sum;
    }
    const summer = [0.85, 0.9, 1.0, 1.12, 1.2, 1.15, 1.0, 0.98, 1.0, 1.02, 0.95, 0.85][month];
    return base * (L.seasonal ? summer : 1); // kW (hourly mean)
  }
  const SLOTS = { allday: [0, 24], day: [9, 17], morning: [6, 9], evening: [18, 23], night: [22, 30] };
  function applianceProfile(list) {
    const p = Array(24).fill(0);
    (list || []).forEach(a => {
      const kw = a.w * a.qty / 1000; let hrs = a.h; const [s, e] = SLOTS[a.when] || SLOTS.allday;
      const span = e - s, per = Math.min(1, hrs / span);
      for (let h = s; h < e && hrs > 0; h++) { p[h % 24] += kw * per; }
    });
    return p;
  }
  function peakLoadKW(cfg) {
    if (cfg.load.mode === "appliances") return (cfg.load.appliances || []).reduce((a, x) => a + x.w * x.qty, 0) / 1000;
    let m = 0; for (let h = 0; h < 24; h++) m = Math.max(m, loadAt(cfg, h, 4)); return m * 1.6;
  }

  /* ---------------- PV array power at an instant ---------------- */
  function pvAt(cfg, doy, hour, k, month) {
    const s = cfg.site, a = cfg.array;
    const ir = irradiance(s.lat, doy, hour, s.tilt, s.azim, k, s.albedo);
    const ta = cfg.climate.t[month] + 5 * Math.sin((hour - 9) / 24 * 2 * Math.PI);
    const tc = cellTemp(ta, ir.poa, a.module.noct);
    const dcSTC = a.nModules * a.module.p / 1000; // kWp
    let pdc = dcSTC * ir.poa / 1000 * (1 + a.module.gp / 100 * (tc - 25));
    pdc *= (1 - a.losses / 100) * (1 - s.shading / 100);
    pdc = Math.max(0, pdc);
    return { pdc, ir, tc, ta };
  }

  /* ---------------- one time step of dispatch ---------------- */
  function step(cfg, st, pdc, load, dtH, hour, outage) {
    const inv = cfg.inverter, b = cfg.battery, mode = cfg.mode;
    const hasBat = mode !== "ongrid" && b.kWh > 0;
    const usable = hasBat ? b.kWh : 0;
    const etaC = Math.sqrt(b.rte), etaD = Math.sqrt(b.rte);
    const pBatMax = hasBat ? b.kWh * b.cRate : 0;
    const minSoc = mode === "hybrid" ? Math.max(1 - b.dod, b.reserve / 100) : 1 - b.dod;
    const floorSoc = mode === "hybrid" && outage ? 1 - b.dod : minSoc;
    const gridOn = mode !== "offgrid" && !outage;
    // inverter AC output from PV (clipping)
    let pvAC = Math.min(pdc * invEff(Math.min(1, pdc / inv.kW), inv.eta), inv.kW);
    const r = { pv: pvAC, pdc, load, bat: 0, grid: 0, unmet: 0, curtail: 0, soc: st.soc };
    let net = pvAC - load;
    if (net >= 0) { // surplus
      if (hasBat) {
        const room = (1 - st.soc) * usable / etaC / dtH;
        const ch = Math.min(net, pBatMax, room);
        st.soc += ch * etaC * dtH / usable; net -= ch; r.bat = -ch;
      }
      if (net > 0) {
        if (gridOn && cfg.grid.export) r.grid = -Math.min(net, cfg.grid.exportLimit || 1e9), net += r.grid;
        r.curtail = Math.max(0, net); r.pv -= r.curtail;
      }
    } else { // deficit
      let need = -net;
      const touHold = mode === "hybrid" && cfg.battery.strategy === "tou" && !outage && !(hour >= cfg.grid.peakStart && hour < cfg.grid.peakEnd);
      if (hasBat && !touHold) {
        const avail = Math.max(0, (st.soc - floorSoc) * usable * etaD / dtH);
        const pInvLeft = Math.max(0, inv.kW - pvAC);
        const dis = Math.min(need, pBatMax, avail, pInvLeft);
        st.soc -= dis / etaD * dtH / usable; need -= dis; r.bat = dis;
      }
      if (need > 0) { if (gridOn) r.grid = need; else r.unmet = need; }
    }
    // hybrid: grid charging of reserve during cheap hours
    if (mode === "hybrid" && hasBat && gridOn && cfg.battery.gridCharge && st.soc < b.reserve / 100 && (hour < 6)) {
      const ch = Math.min(pBatMax, (b.reserve / 100 - st.soc) * usable / etaC / dtH);
      st.soc += ch * etaC * dtH / usable; r.grid += ch; r.bat -= ch;
    }
    r.soc = st.soc;
    return r;
  }

  function isOutage(cfg, hour) {
    const o = cfg.grid.outage; if (!o || !o.hours) return false;
    const h = hour % 24; return h >= o.start && h < o.start + o.hours;
  }

  /* ---------------- simulate one day (fine steps, for the live view) ---------------- */
  function simulateDay(cfg, doy, stepsPerHour = 4, soc0) {
    const month = monthOfDoy(doy), k = cfg.climate.k[month] * cfg.climate.scale;
    const st = { soc: soc0 ?? (cfg.mode === "ongrid" ? 0 : 0.6) };
    const out = []; const dt = 1 / stepsPerHour;
    for (let i = 0; i < 24 * stepsPerHour; i++) {
      const h = i * dt + dt / 2;
      const pv = pvAt(cfg, doy, h, Math.min(1, k), month);
      const r = step(cfg, st, pv.pdc, loadAt(cfg, h, month), dt, h, isOutage(cfg, h));
      Object.assign(r, { h, poa: pv.ir.poa, ghi: pv.ir.ghi, el: pv.ir.el, az: pv.ir.az, tc: pv.tc, ta: pv.ta, outage: isOutage(cfg, h) });
      out.push(r);
    }
    return out;
  }

  /* ---------------- simulate a full year (hourly, 8760 h) ---------------- */
  function simulateYear(cfg) {
    const R = rng(cfg.seed || 7);
    const st = { soc: cfg.mode === "ongrid" ? 0 : 0.6 };
    const M = Array.from({ length: 12 }, () => ({ pv: 0, load: 0, imp: 0, exp: 0, unmet: 0, curtail: 0, batIn: 0, batOut: 0, poa: 0, ghi: 0, lowSocH: 0 }));
    let doy = 0, hours = 0, unmetHours = 0, minSoc = 1, maxPv = 0;
    const socDaily = [];
    for (let m = 0; m < 12; m++) {
      for (let d = 0; d < DAYS_IN_MONTH[m]; d++) {
        doy++;
        const kd = Math.min(1, cfg.climate.k[m] * cfg.climate.scale * (0.72 + 0.5 * R()));
        for (let h = 0; h < 24; h++) {
          const hh = h + 0.5;
          const pv = pvAt(cfg, doy, hh, kd, m);
          const out = isOutage(cfg, hh);
          const r = step(cfg, st, pv.pdc, loadAt(cfg, hh, m), 1, hh, out);
          const x = M[m];
          x.pv += r.pv; x.load += r.load; x.unmet += r.unmet; x.curtail += r.curtail;
          x.poa += pv.ir.poa / 1000; x.ghi += pv.ir.ghi / 1000;
          if (r.grid > 0) x.imp += r.grid; else x.exp -= r.grid;
          if (r.bat > 0) x.batOut += r.bat; else x.batIn -= r.bat;
          if (r.unmet > 1e-6) unmetHours++;
          if (cfg.mode !== "ongrid" && r.soc <= 1 - cfg.battery.dod + 0.02) x.lowSocH++;
          minSoc = Math.min(minSoc, r.soc); maxPv = Math.max(maxPv, r.pv); hours++;
        }
        socDaily.push(st.soc);
      }
    }
    const T = M.reduce((a, x) => { for (const k in x) a[k] = (a[k] || 0) + x[k]; return a; }, {});
    const kWp = cfg.array.nModules * cfg.array.module.p / 1000;
    const selfUsed = T.pv - T.exp;
    const res = {
      monthly: M, totals: T, kWp, socDaily,
      specificYield: kWp ? T.pv / kWp : 0,
      pr: T.poa ? T.pv / (kWp * T.poa) : 0,
      cuf: kWp ? T.pv / (kWp * 8760) : 0,
      selfConsumption: T.pv ? selfUsed / T.pv : 0,
      solarFraction: T.load ? (T.load - T.imp - T.unmet) / T.load : 0,
      lolp: unmetHours / hours, unmetHours, minSoc, maxPv,
      batCycles: cfg.battery.kWh > 0 ? T.batOut / cfg.battery.kWh : 0
    };
    res.finance = finance(cfg, res);
    return res;
  }

  /* ---------------- finance ---------------- */
  function finance(cfg, r) {
    const f = cfg.finance, T = r.totals;
    const capexPV = r.kWp * f.costPerKWp;
    const capexBat = cfg.mode === "ongrid" ? 0 : cfg.battery.kWh * f.batteryCostPerKWh;
    const capex = Math.max(0, capexPV + capexBat - f.subsidy);
    let savingsY1;
    if (cfg.mode === "offgrid") savingsY1 = (T.load - T.unmet) * f.altCostPerKWh; // vs diesel/alternative
    else {
      const baseBill = T.load * f.tariff;
      const newBill = T.imp * f.tariff - T.exp * (f.netMetering ? f.tariff : f.exportRate);
      savingsY1 = baseBill - Math.max(f.netMetering ? 0 : -1e12, newBill);
    }
    const om = capex * f.omPct / 100;
    let cum = -capex, payback = null, npv = -capex; const cash = [];
    for (let y = 1; y <= 25; y++) {
      const deg = Math.pow(1 - f.degradation / 100, y - 1), esc = Math.pow(1 + f.escalation / 100, y - 1);
      let cf = savingsY1 * deg * esc - om * Math.pow(1.05, y - 1);
      if (cfg.mode !== "ongrid" && y === f.batteryLife && y < 25) cf -= capexBat * 0.7;
      const prev = cum; cum += cf; cash.push(cum);
      if (payback === null && cum >= 0) payback = y - 1 + (-prev) / cf;
      npv += cf / Math.pow(1 + f.discount / 100, y);
    }
    const lifetimeKWh = Array.from({ length: 25 }, (_, y) => T.pv * Math.pow(1 - f.degradation / 100, y)).reduce((a, b) => a + b, 0);
    return {
      capex, capexPV, capexBat, savingsY1, om, payback, npv, cash,
      lcoe: lifetimeKWh ? (capex + om * 25) / lifetimeKWh : 0,
      co2: (T.pv - T.curtail) * f.gridCO2 / 1000, // tonnes / yr
      roi: capex ? (cash[24] + capex) / capex : 0
    };
  }

  /* ---------------- sizing & engineering checks ---------------- */
  function roofLayout(cfg) {
    const s = cfg.site, m = cfg.array.module, r = cfg.roof;
    const portrait = r.orientation === "portrait";
    const along = portrait ? m.l : m.w, across = portrait ? m.w : m.l; // along = up the tilt
    const W = Math.max(0, r.width - 2 * r.setback), L = Math.max(0, r.length - 2 * r.setback);
    const proj = along * Math.cos(s.tilt * D2R), height = along * Math.sin(s.tilt * D2R);
    // shade-free row pitch: winter solstice 9:00 and 15:00
    const sp = sunPos(s.lat, 355, 9);
    const elev = Math.max(5, sp.el), azOff = Math.abs(180 - sp.az) * D2R;
    const shadow = r.mount === "flush" ? 0 : height / Math.tan(elev * D2R) * Math.cos(azOff);
    const pitch = proj + shadow;
    const perRow = Math.floor((W + r.gap) / (across + r.gap));
    const rows = L >= proj ? Math.floor((L - proj) / pitch) + 1 : 0;
    const maxModules = Math.max(0, perRow * rows);
    return { perRow, rows, maxModules, pitch, proj, shadow, across, along, W, L, kWpMax: maxModules * m.p / 1000, winterElev: elev };
  }
  function stringDesign(cfg) {
    const m = cfg.array.module, inv = cfg.inverter, n = cfg.array.nModules;
    const vocCold = m.voc * (1 + m.bv / 100 * (cfg.site.tMin - 25));
    const vmpHot = m.vmp * (1 + m.bv / 100 * (70 - 25));
    const maxSeries = Math.floor(inv.vdcMax / vocCold);
    const minSeries = Math.ceil(inv.mpptMin / vmpHot);
    let series = Math.min(maxSeries, Math.max(minSeries, Math.round(Math.sqrt(n * 2))));
    if (n < series) series = n;
    const strings = Math.max(1, Math.ceil(n / Math.max(1, series)));
    const ok = series >= minSeries && series <= maxSeries;
    const iscStr = m.isc * 1.25;
    return {
      vocCold, vmpHot, maxSeries, minSeries, series, strings, ok,
      stringVocCold: series * vocCold, stringVmp: series * m.vmp,
      dcac: (n * m.p / 1000) / inv.kW, fuseA: stdSize(iscStr * 1.25, [10, 12, 15, 16, 20, 25, 32]),
      iscStr
    };
  }
  function stdSize(x, list) { return list.find(v => v >= x) || list[list.length - 1]; }
  function cable(currentA, lengthM, volts, dropPct) { // copper, two-way length
    const A = 2 * lengthM * currentA * 0.0175 / (volts * dropPct / 100);
    const size = stdSize(Math.max(A, 2.5), [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95]);
    return { area: A, size, drop: 2 * lengthM * currentA * 0.0175 / size / volts * 100 };
  }
  function offgridSizing(cfg) {
    const daily = dailyLoadKWh(cfg);
    const worstK = Math.min(...cfg.climate.k) * cfg.climate.scale;
    // worst-month peak sun hours on the tilted plane
    let worst = 1e9;
    for (let m = 0; m < 12; m++) {
      let e = 0; for (let h = 0.5; h < 24; h += 1) e += irradiance(cfg.site.lat, MID_DOY[m], h, cfg.site.tilt, cfg.site.azim, cfg.climate.k[m] * cfg.climate.scale).poa / 1000;
      worst = Math.min(worst, e);
    }
    const derate = (1 - cfg.array.losses / 100) * 0.9 * cfg.inverter.eta;
    const pvKWp = daily / (worst * derate);
    const batKWh = daily * cfg.battery.autonomy / (cfg.battery.dod * cfg.battery.rte);
    const peak = peakLoadKW(cfg);
    const invKVA = peak * 1.25 / 0.8;
    const ah = batKWh * 1000 / cfg.battery.voltage;
    return { daily, worstPSH: worst, worstK, pvKWp, batKWh, batAh: ah, peak, invKVA, modules: Math.ceil(pvKWp * 1000 / cfg.array.module.p) };
  }
  function dailyLoadKWh(cfg) { let e = 0; for (let h = 0; h < 24; h++) e += loadAt(cfg, h + 0.5, 4); return e; }
  function recommendKWp(cfg) { // for on-grid: offset annual load
    let yieldPerKWp = 0;
    for (let m = 0; m < 12; m++) {
      let e = 0; for (let h = 0.5; h < 24; h++) e += irradiance(cfg.site.lat, MID_DOY[m], h, cfg.site.tilt, cfg.site.azim, cfg.climate.k[m] * cfg.climate.scale).poa / 1000;
      yieldPerKWp += e * DAYS_IN_MONTH[m] * 0.78;
    }
    let annual = 0; for (let m = 0; m < 12; m++) for (let h = 0; h < 24; h++) annual += loadAt(cfg, h + 0.5, m) * DAYS_IN_MONTH[m];
    return { annualLoad: annual, yieldPerKWp, kWp: annual / yieldPerKWp };
  }
  function monthOfDoy(doy) { let d = doy; for (let m = 0; m < 12; m++) { if (d <= DAYS_IN_MONTH[m]) return m; d -= DAYS_IN_MONTH[m]; } return 11; }

  /* ---------------- AC waveforms (for the live scope) ---------------- */
  function acWave(pKW, pf, vrms, t, thd, phaseShiftDeg = 0) {
    const w = 2 * Math.PI * 50, vpk = vrms * Math.SQRT2;
    const ipk = pKW > 0 ? pKW * 1000 / (vrms * pf) * Math.SQRT2 : 0;
    const phi = Math.acos(Math.min(1, pf)) + phaseShiftDeg * D2R;
    const v = vpk * Math.sin(w * t);
    const i = ipk * (Math.sin(w * t - phi) + thd * 0.8 * Math.sin(3 * (w * t - phi)) + thd * 0.6 * Math.sin(5 * (w * t - phi)));
    return { v, i, vpk, ipk };
  }
  function spwm(t, m, fc, vdc) { // unipolar SPWM H-bridge
    const w = 2 * Math.PI * 50, ref = m * Math.sin(w * t);
    const ph = (t * fc) % 1, tri = ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph;
    const a = ref > tri ? 1 : 0, b = -ref > tri ? 1 : 0;
    return { ref, tri, out: (a - b) * vdc };
  }

  const API = {
    CITIES, CLIMATES, MODULES, LOAD_SHAPES, DAYS_IN_MONTH, MID_DOY,
    sunPos, irradiance, ivCurve, cellTemp, invEff, loadAt, applianceProfile, peakLoadKW, dailyLoadKWh,
    pvAt, simulateDay, simulateYear, finance, roofLayout, stringDesign, cable, offgridSizing, recommendKWp,
    acWave, spwm, monthOfDoy
  };
  root.SolarEngine = API; if (typeof module !== "undefined" && module && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
