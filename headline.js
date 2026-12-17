/* Home-page headline that changes by itself every month (India time).
   Edit HEADLINES to change the wording. Each entry: kicker, title (two <span> words are coloured),
   lead (the line under the headline) and a button [label, link]. January is the first entry. */
(function () {
  var HEADLINES = [
    { k: "New year · Research, hardware and teaching",
      t: "Turning <span>research</span> into <span>working hardware</span> and better engineers.",
      p: "Power system protection, power electronics, PCB design and robotics, backed by 15 years of research, 2 granted patents and books with Wiley, CRC Press and Springer Nature.",
      a: ["See this year's achievements", "#achievements"] },
    { k: "February focus · Power electronics",
      t: "Converters and inverters, <span>simulated</span> first and <span>proven on the bench</span>.",
      p: "DC-DC, rectifier and inverter hardware designed in MATLAB/Simulink, laid out on PCB and tested for efficiency, ripple and protection.",
      a: ["Power electronics services", "#services"] },
    { k: "March focus · Grid protection research",
      t: "Keeping the grid <span>stable</span>: research that helps <span>prevent blackouts</span>.",
      p: "Ph.D. work on power swing detection and generator out-of-step protection, now a granted relay patent and a Springer Nature book.",
      a: ["Explore my research", "#research"] },
    { k: "April focus · AI in power systems",
      t: "Bringing <span>AI</span> into <span>power systems</span>, from fault diagnosis to forecasting.",
      p: "Machine learning, deep learning and quantum ML for protection, transformer diagnosis, EV load forecasting and microgrid energy management.",
      a: ["Read the publications", "#publications"] },
    { k: "May focus · EVs and microgrids",
      t: "Designing the <span>energy systems</span> behind <span>EVs and microgrids</span>.",
      p: "Funded microgrid research as Principal Investigator, EV energy management and best-paper work on fuel cell–battery hybrid vehicles.",
      a: ["See funded research", "#research"] },
    { k: "June focus · Teaching",
      t: "15 years of teaching engineers to turn <span>theory</span> into <span>tested circuits</span>.",
      p: "Associate Professor at Parul University, Ph.D. and M.Tech supervisor, NPTEL Elite certified and founder of the E-Power Club.",
      a: ["Teaching and mentoring", "#teaching"] },
    { k: "July focus · Live seminars and online classes",
      t: "Learn power systems <span>live</span>, with <span>hands-on</span> simulation.",
      p: "Live seminars and online classes in protection, MATLAB, EV technology, microgrids and AI. Register once and get my blog updates by email.",
      a: ["Register for a seminar or class", "register.html"] },
    { k: "August focus · Robotics",
      t: "Robots that work in the <span>field</span>, from <span>motor drives</span> to autonomous control.",
      p: "BLDC and PMSM drives, embedded control and a patent-filed autonomous robot for soil testing, surveying and weed removal.",
      a: ["Robotics engineering", "#services"] },
    { k: "September focus · Books",
      t: "Books with <span>Wiley</span>, <span>CRC Press</span> and Springer Nature.",
      p: "From power system protection with AI to power electronics with PCB design: books written for engineers who build.",
      a: ["Browse the books", "#books"] },
    { k: "October focus · Engineering software",
      t: "Design a solar system in your <span>browser</span>, checked like an <span>engineer</span> would.",
      p: "SolarLab sizes rooftop, off-grid and hybrid PV systems with live power flow, yearly simulation and a PDF design report.",
      a: ["Try SolarLab free", "#software"] },
    { k: "November focus · Mentoring",
      t: "Guiding <span>Ph.D. scholars</span> and <span>M.Tech engineers</span> to research that matters.",
      p: "Six Ph.D. scholars and many M.Tech projects in EV microgrids, low-inertia stability, converters and robotics.",
      a: ["Meet my students", "#students"] },
    { k: "Year in review · Inventor, author, teacher",
      t: "A year of <span>patents</span>, <span>publications</span> and hardware that works.",
      p: "IEEE Senior Member, Alan Turing Excellence Award winner, Best Paper at ICCI 2025 and Principal Investigator on funded research.",
      a: ["See all achievements", "#achievements"] }
  ];
  function istMonth() {
    try { return Number(new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", month: "numeric" }).format(new Date())) - 1; }
    catch (e) { return new Date().getMonth(); }
  }
  var m = istMonth(), h = HEADLINES[m];
  var hero = document.querySelector(".hero");
  if (!hero || !h) return;
  var k = hero.querySelector(".kicker"), t = hero.querySelector(".hero-title"), p = hero.querySelector(".lead"), a = hero.querySelector("#month-cta");
  if (k) k.textContent = h.k;
  if (t) t.innerHTML = h.t;
  if (p) p.textContent = h.p;
  if (a) { a.textContent = h.a[0]; a.href = h.a[1]; }
  hero.setAttribute("data-month", m + 1);
})();
