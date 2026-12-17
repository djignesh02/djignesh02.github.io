/* Click-to-open details for the home page.
   Any element with data-detail="id" opens DETAILS[id] in a pop-up. The pop-up has its own link
   (index.html#detail-id) so a single achievement can be shared. Edit DETAILS to change the text. */
(function () {
  var LI = "https://www.linkedin.com/feed/update/";
  var DETAILS = {
    "tai-2026": {
      tag: "2026 · Journal paper", title: "Single-author paper on EV load forecasting",
      body: [
        "A single-author research article on forecasting the charging load of electric vehicles, published in <b>IEEE Transactions on Artificial Intelligence</b>.",
        "Accurate EV load forecasts help utilities plan charging infrastructure, schedule storage and keep distribution networks within limits as EV adoption grows."
      ],
      facts: [["Journal", "IEEE Transactions on Artificial Intelligence"], ["Year", "2026"], ["Authorship", "Single author"], ["Area", "AI for power systems, EV integration"]],
      links: [["All publications with DOI links", "#publications"], ["ORCID record", "https://orcid.org/0000-0002-4985-1960"]]
    },
    "icci-2025": {
      tag: "Best Paper · ICCI 2025", title: "Best Paper Award, ICCI 2025",
      body: [
        "Best Paper Award at the ICCI 2025 conference, held at <b>SVNIT Surat</b>.",
        "The paper studies the performance of fuel cell–battery hybrid electric vehicles and proposes an energy management strategy that shares power between the fuel cell and the battery."
      ],
      facts: [["Paper", "Performance investigation and energy management strategy for fuel cell–battery hybrid electric vehicles"], ["Published in", "Springer, ICCI 2025 proceedings"], ["Venue", "SVNIT Surat"]],
      links: [["Open the paper (DOI)", "https://doi.org/10.1007/978-3-032-31526-7_35"], ["Award post on LinkedIn", LI + "urn:li:share:7427326802911485952"]]
    },
    "talks": {
      tag: "2024–2026 · Invited speaker", title: "15 expert talks",
      body: ["Invited lectures, STTPs and faculty development programmes at IITs, SVNIT and government and private universities, on EVs, grid-forming inverters, renewable integration and machine learning in MATLAB."],
      list: [
        "Renewable integration issues and hybrid energy systems · SKP University (Jul 2026)",
        "AI for sustainability, with hands-on · International summer school (Jul 2026)",
        "Smart and sustainable power systems · STTP, Ganpat University (Jun 2026)",
        "Electric machines and design of electric and hybrid vehicles · SPCE, SPU (Feb 2026)",
        "Machine learning algorithms and their MATLAB implementation · FDP, Parul University (Jan 2026)",
        "Advanced battery and thermal management in EVs · STTP, GIDC Degree Engineering College (Mar 2025)",
        "Inverter-based resources: modelling, stability and grid impact · STTP, SVNIT (Sep 2024)"
      ],
      links: [["See every talk with photos", "talks.html"], ["Invite me to speak", "enquiry.html"]]
    },
    "turing-2025": {
      tag: "2025 · Award", title: "Alan Turing Excellence Award in Research and Development",
      body: ["Awarded at the IEARG Awards, organised by the Math Think Foundation with Sharda University, in the Research and Development category."],
      facts: [["Awarded by", "IEARG Awards (Math Think Foundation with Sharda University)"], ["Category", "Research and Development"], ["Year", "2025"]],
      links: [["Award photos on LinkedIn", LI + "urn:li:ugcPost:7301605193589137409"]]
    },
    "books-2025": {
      tag: "2025 · Books", title: "Two new books: CRC Press and ANE",
      body: ["Two books published in 2025, one on applying AI to power system protection and one that connects power electronics theory, simulation and PCB design."],
      list: [
        "<b>Power System Protection with Artificial Intelligence Applications</b> · CRC Press (Taylor &amp; Francis), first author · ISBN 9781032513966",
        "<b>Power Electronics: Principles, Simulations, and PCB</b> · ANE Publications, single author"
      ],
      links: [["CRC Press book (DOI)", "https://doi.org/10.1201/9781003614937"], ["CRC book post on LinkedIn", LI + "urn:li:ugcPost:7368468824200867840"], ["ANE book post on LinkedIn", LI + "urn:li:share:7403635614971105280"], ["All books", "#books"]]
    },
    "kcg-2025": {
      tag: "2025 · Funding", title: "Research funding from KCG, Government of Gujarat",
      body: ["Principal Investigator on an active microgrid research project funded by the Knowledge Consortium of Gujarat (KCG), Government of Gujarat."],
      facts: [["Grant", "₹1,75,000"], ["Role", "Principal Investigator"], ["Status", "Active"]],
      list: [
        "Microgrid research project · KCG, Government of Gujarat (2025) · ₹1,75,000 · Active",
        "Microgrid research project · Ganpat University (2024) · ₹5,87,450 · Completed",
        "Robofest 3.0 robot development · GUJCOST, Government of Gujarat (2023) · ₹50,000 · Completed"
      ],
      links: [["Research and grants", "#research"], ["Collaborate on research", "collaboration.html"]]
    },
    "spert-2025": {
      tag: "2025 · IEEE", title: "Session Chair, IEEE SPERT 2025",
      body: ["Chaired a technical session at IEEE SPERT 2025, SVNIT Surat, and presented two papers at the conference."],
      list: [
        "Enhanced modified particle swarm optimization for optimal battery energy storage scheduling in PV-integrated microgrids",
        "Application of AI for solar generation prediction in hybrid microgrid"
      ],
      links: [["BESS scheduling paper (DOI)", "https://doi.org/10.1109/spert67079.2025.11469368"], ["Solar prediction paper (DOI)", "https://doi.org/10.1109/spert67079.2025.11469651"], ["Post on LinkedIn", LI + "urn:li:share:7410208134708912128"]]
    },
    "nptel-2025": {
      tag: "2025 · Certification", title: "Elite certification in collaborative robots",
      body: ["NPTEL Elite certificate in <b>Collaborative Robots: Theory and Practice</b> from IIT Kharagpur, part of continuous learning that feeds into robotics teaching and projects."],
      list: [
        "Elite: Collaborative Robots: Theory and Practice · IIT Kharagpur (NPTEL)",
        "Elite: Advanced Distribution System Analysis and Operation · IIT Roorkee (NPTEL)",
        "Elite: Digital Power System Protection · IIT Roorkee (NPTEL)",
        "An Introduction to Large Language Models · IIT Madras",
        "Sequences, Time Series, and Prediction · DeepLearning.AI",
        "27+ STTPs, FDPs and workshops"
      ],
      links: [["Robotics services", "#services"], ["Full CV", "cv.html"]]
    },
    "wiley-2024": {
      tag: "2024 · Editor", title: "Editor-in-chief, Special Electrical Machinery",
      body: ["Editor-in-chief of <b>Special Electrical Machinery</b>, a book published by John Wiley &amp; Sons."],
      facts: [["Publisher", "John Wiley & Sons"], ["Role", "Editor-in-chief"], ["ISBN", "9781394193615"]],
      links: [["Open the book (DOI)", "https://doi.org/10.1002/9781394193912"], ["Buy from Wiley", "https://www.wiley.com/en-us/Special+Electrical+Machinery-p-9781394193615"]]
    },
    "ieee": {
      tag: "Ongoing · Service", title: "IEEE Senior Member, editor and reviewer",
      list: [
        "Senior Member, IEEE (No. 97515957), IEEE Power &amp; Energy Society",
        "Guest Editor, PLOS journal",
        "Reviewer, IEEE Transactions on Power Systems and IEEE Transactions on Power Delivery",
        "Reviewer, IEEE Access, IET Generation, Transmission &amp; Distribution, Electric Power Components and Systems and others"
      ],
      links: [["ORCID record", "https://orcid.org/0000-0002-4985-1960"], ["Full CV", "cv.html"]]
    },
    "patents": {
      tag: "Patents · Indian Patent Office", title: "Patents",
      body: ["Two granted patents and one filed application, from protection research and robotics projects."],
      list: [
        "<b>Protective relay for out-of-step protection in power systems</b> · Granted · Utility patent No. 514190 (Application 202221018194), 2022",
        "<b>Transformer</b> · Granted · Design patent 373274-001 (CBR 207787)",
        "<b>Soil testing, surveying and weed remover autonomous robot</b> · Filed · Application 202321089942, 2023"
      ],
      links: [["Research and innovation", "#research"]]
    },
    "phd": {
      tag: "Research · Ph.D.", title: "Ph.D. on blackout prevention",
      body: ["Ph.D. from Gujarat Technological University (2022): <b>Blackout prevention by power swing detection and generator out-of-step protection</b>. The work led to a granted out-of-step relay patent, Q1 journal papers and a Springer Nature book."],
      links: [["Springer book (DOI)", "https://doi.org/10.1007/978-981-19-9546-0"], ["Code &amp; data", "research.html"]]
    }
  };

  /* ---------- pop-up ---------- */
  var dlg = document.createElement("dialog");
  dlg.className = "detail-dlg";
  dlg.setAttribute("aria-labelledby", "detail-title");
  document.body.appendChild(dlg);
  var lastFocus = null;
  function esc(s) { return String(s).replace(/&(?!amp;|lt;|gt;)/g, "&amp;"); }
  function render(id) {
    var d = DETAILS[id]; if (!d) return false;
    var h = '<button class="detail-x" type="button" aria-label="Close">×</button>';
    h += '<span class="detail-tag">' + d.tag + "</span><h3 id=\"detail-title\">" + d.title + "</h3>";
    (d.body || []).forEach(function (p) { h += "<p>" + p + "</p>"; });
    if (d.facts) { h += "<dl>"; d.facts.forEach(function (f) { h += "<dt>" + f[0] + "</dt><dd>" + esc(f[1]) + "</dd>"; }); h += "</dl>"; }
    if (d.list) { h += "<ul>"; d.list.forEach(function (l) { h += "<li>" + l + "</li>"; }); h += "</ul>"; }
    h += '<div class="detail-links">';
    (d.links || []).forEach(function (l, i) {
      var ext = /^https?:/.test(l[1]);
      h += '<a class="btn ' + (i ? "ghost" : "primary") + '" href="' + l[1] + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + l[0] + (ext ? " ↗" : "") + "</a>";
    });
    h += '<button type="button" class="btn ghost detail-share">Copy link</button></div>';
    dlg.innerHTML = h;
    dlg.querySelector(".detail-x").onclick = close;
    dlg.querySelector(".detail-share").onclick = function () {
      var b = this, url = location.origin + location.pathname + "#detail-" + id;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { b.textContent = "Link copied"; }, function () { prompt("Copy this link", url); });
    };
    dlg.querySelectorAll('.detail-links a[href^="#"]').forEach(function (a) { a.addEventListener("click", close); });
    return true;
  }
  function open(id) {
    if (!render(id)) return;
    lastFocus = document.activeElement;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    history.replaceState(null, "", "#detail-" + id);
  }
  function close() {
    if (dlg.open) { dlg.close ? dlg.close() : dlg.removeAttribute("open"); }
  }
  dlg.addEventListener("close", function () {
    if (location.hash.indexOf("#detail-") === 0) history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus) lastFocus.focus();
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });

  document.querySelectorAll("[data-detail]").forEach(function (el) {
    if (!DETAILS[el.getAttribute("data-detail")]) return;
    el.classList.add("clickable");
    if (!/^(A|BUTTON)$/.test(el.tagName)) { el.tabIndex = 0; el.setAttribute("role", "button"); }
    if (el.tagName !== "A" && !el.querySelector(".more")) { var m = document.createElement("span"); m.className = "more"; m.textContent = "View details →"; el.appendChild(m); }
    el.addEventListener("click", function (e) { var a = e.target.closest("a"); if (a && a !== el) return; e.preventDefault(); open(el.getAttribute("data-detail")); });
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(el.getAttribute("data-detail")); } });
  });
  if (location.hash.indexOf("#detail-") === 0) open(location.hash.slice(8));
  addEventListener("hashchange", function () { if (location.hash.indexOf("#detail-") === 0 && !dlg.open) open(location.hash.slice(8)); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#detail-"]');
    if (a && !a.hasAttribute("data-detail")) { e.preventDefault(); open(a.getAttribute("href").slice(8)); }
  });

  /* ---------- achievements filter ---------- */
  var grid = document.querySelector("#achievements .grid");
  if (grid) {
    var years = [];
    grid.querySelectorAll(".tag").forEach(function (t) { var y = t.textContent.trim(); if (years.indexOf(y) < 0) years.push(y); });
    var bar = document.createElement("div"); bar.className = "filter"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Filter achievements by year");
    ["All"].concat(years).forEach(function (y, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = y; b.setAttribute("aria-pressed", i ? "false" : "true");
      b.onclick = function () {
        bar.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        grid.querySelectorAll(".card").forEach(function (c) { var t = c.querySelector(".tag"); c.hidden = y !== "All" && (!t || t.textContent.trim() !== y); });
      };
      bar.appendChild(b);
    });
    grid.parentNode.insertBefore(bar, grid);
  }
})();
