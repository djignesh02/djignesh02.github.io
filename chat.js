/* Small help chat for djignesh02.github.io. Answers common questions from a fixed list;
   it is not a live person or an AI model. Edit the ANSWERS list below to change replies. */
(function () {
  var ANSWERS = [
    { k: ["pcb", "board", "layout", "gerber", "schematic", "prototype"],
      a: "I design custom PCBs from schematic to tested prototype: multi-layer layout, power-stage layout with proper creepage and clearance, fabrication files (Gerber, BOM) and a test report for every board. Share your requirement on the <a href='enquiry.html'>enquiry page</a> for a quote." },
    { k: ["power electronics", "converter", "buck", "boost", "inverter", "rectifier", "dc-dc", "bms", "battery", "ev"],
      a: "Power electronics work covers DC-DC buck, boost and high-gain converters, rectifier and inverter cards, battery management and EV subsystems, with FPGA-based PWM and hardware-in-the-loop testing. Tell me your ratings on the <a href='enquiry.html'>enquiry page</a>." },
    { k: ["robot", "robotics", "arduino", "kids", "school", "child"],
      a: "Robotics: motor drives, autonomous field robots (patent filed for a soil-testing and weed-removing robot), and robotics training for school students with mBlock and Arduino. See photos in the <a href='gallery.html'>gallery</a>." },
    { k: ["train", "workshop", "course", "teach", "class", "fdp", "sttp", "lecture"],
      a: "I run workshops and courses on power electronics with PCB design, power system protection, microgrids, MATLAB/Simulink and robotics, for students, faculty and industry teams. Lessons are also on my <a href='videos.html'>videos page</a>." },
    { k: ["paper", "publication", "doi", "journal", "research", "scholar", "orcid"],
      a: "All my papers with DOI links are in the <a href='index.html#publications'>publications list</a>, updated automatically from ORCID. My full <a href='cv.html'>CV</a> is also available." },
    { k: ["book"],
      a: "Books include <i>Power System Protection with AI Applications</i> (CRC Press), <i>Special Electrical Machinery</i> (Wiley) and <i>Power Swing Detection and Generator Out-of-Step Protection</i> (Springer). See <a href='index.html#books'>Books</a>." },
    { k: ["cv", "resume", "biodata", "download"],
      a: "You can view and download my CV as a PDF here: <a href='cv.html'>cv.html</a>." },
    { k: ["phd", "ph.d", "guide", "supervis", "student", "m.tech", "mtech", "thesis"],
      a: "I supervise Ph.D. and M.Tech research in protection, microgrids, EVs and power converters. See <a href='index.html#students'>my students</a>, and write to me through the <a href='enquiry.html'>enquiry page</a> about supervision." },
    { k: ["collaborat", "consult", "project", "industry", "fund"],
      a: "I'm open to research collaboration and consulting projects. Please describe the idea on the <a href='enquiry.html'>enquiry page</a>." },
    { k: ["price", "cost", "quote", "charge", "fee", "rate"],
      a: "Costs depend on the board or system, quantity and timeline. Send the details on the <a href='enquiry.html'>enquiry page</a> and I'll reply with a quote." },
    { k: ["contact", "email", "phone", "call", "whatsapp", "reach", "address"],
      a: "Email <a href='mailto:jpd.fetr@gmail.com'>jpd.fetr@gmail.com</a>, phone <a href='tel:+919427630486'>+91 94276 30486</a>, or use the <a href='enquiry.html'>enquiry page</a>. I'm based in Vadodara, Gujarat." },
    { k: ["youtube", "video", "channel"],
      a: "My video lessons are on the <a href='videos.html'>videos page</a> and on <a href='https://www.youtube.com/@JIGNESHDESAIjm' target='_blank' rel='noopener'>YouTube</a>." },
    { k: ["hi", "hello", "namaste", "hey"],
      a: "Hello! Ask me about PCB design, power electronics, robotics, training, publications or how to get in touch." }
  ];
  var CHIPS = ["PCB design", "Power electronics", "Training", "Publications", "Download CV", "Contact"];
  var FALLBACK = "I'm a simple help assistant and don't have an answer for that. Please send your question on the <a href='enquiry.html'>enquiry page</a> and Dr. Desai will reply by email.";

  function answer(q) {
    q = q.toLowerCase();
    for (var i = 0; i < ANSWERS.length; i++) {
      for (var j = 0; j < ANSWERS[i].k.length; j++) {
        var key = ANSWERS[i].k[j];
        var hit = key.length <= 3 ? new RegExp("\\b" + key + "\\b").test(q) : q.indexOf(key) !== -1;
        if (hit) return ANSWERS[i].a;
      }
    }
    return FALLBACK;
  }

  var css = "#chat-root{position:fixed;right:16px;bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:9999;font-family:Inter,system-ui,sans-serif;font-size:14px}" +
    "#chat-btn{background:#e0a458;color:#1a1206;border:0;border-radius:999px;padding:12px 18px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}" +
    "#chat-box{display:none;width:330px;max-width:calc(100vw - 36px);height:440px;max-height:70vh;background:#13231d;color:#e8efe9;border:1px solid #1f3a30;border-radius:14px;overflow:hidden;flex-direction:column;box-shadow:0 8px 30px rgba(0,0,0,.45);margin-bottom:10px}" +
    "#chat-root.open #chat-box{display:flex}" +
    "#chat-head{background:#0f1c17;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1f3a30}" +
    "#chat-head b{font-size:14px}#chat-head small{display:block;color:#9db3a8;font-size:11.5px}" +
    "#chat-x{background:none;border:0;color:#9db3a8;font-size:20px;cursor:pointer}" +
    "#chat-log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}" +
    ".cm{max-width:88%;padding:8px 11px;border-radius:12px;line-height:1.45}.cm a{color:#f3c98b}" +
    ".cm.bot{background:#0f1c17;border:1px solid #1f3a30;align-self:flex-start}.cm.me{background:#e0a458;color:#1a1206;align-self:flex-end}" +
    "#chat-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px}" +
    "#chat-chips button{background:none;border:1px solid #3ddc97;color:#3ddc97;border-radius:999px;padding:4px 10px;font-size:12px;cursor:pointer}" +
    "#chat-form{display:flex;border-top:1px solid #1f3a30}" +
    "#chat-in{flex:1;background:#0b1411;color:#e8efe9;border:0;padding:12px;font-size:14px;outline:none}" +
    "#chat-send{background:#e0a458;border:0;color:#1a1206;font-weight:600;padding:0 16px;cursor:pointer}" +
    "@media print{#chat-root{display:none}}";

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    for (var a in attrs) n.setAttribute(a, attrs[a]);
    if (html) n.innerHTML = html;
    return n;
  }

  function init() {
    var st = el("style"); st.textContent = css; document.head.appendChild(st);
    var root = el("div", { id: "chat-root" });
    root.innerHTML =
      '<div id="chat-box" role="dialog" aria-label="Help chat">' +
      '<div id="chat-head"><div><b>Ask about my work</b><small>Automated help · replies instantly</small></div><button id="chat-x" aria-label="Close chat">×</button></div>' +
      '<div id="chat-log" aria-live="polite"></div><div id="chat-chips"></div>' +
      '<form id="chat-form"><input id="chat-in" placeholder="Type a question…" aria-label="Your question" autocomplete="off"><button id="chat-send" type="submit">Send</button></form></div>' +
      '<button id="chat-btn" aria-label="Open help chat">💬 Ask me</button>';
    document.body.appendChild(root);
    var log = root.querySelector("#chat-log");
    function say(text, who) { var m = el("div", { "class": "cm " + who }, text); log.appendChild(m); log.scrollTop = log.scrollHeight; }
    function ask(q) {
      if (!q.trim()) return;
      var safe = q.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; });
      say(safe, "me");
      setTimeout(function () { say(answer(q), "bot"); }, 250);
    }
    var chips = root.querySelector("#chat-chips");
    CHIPS.forEach(function (c) { var b = el("button", { type: "button" }, c); b.onclick = function () { ask(c); }; chips.appendChild(b); });
    root.querySelector("#chat-btn").onclick = function () {
      root.classList.toggle("open");
      if (!log.childNodes.length) say("Hi, I'm Dr. Desai's help assistant. Ask about PCB design, power electronics, robotics, training or publications.", "bot");
      if (root.classList.contains("open")) root.querySelector("#chat-in").focus();
    };
    root.querySelector("#chat-x").onclick = function () { root.classList.remove("open"); };
    root.querySelector("#chat-form").onsubmit = function (ev) { ev.preventDefault(); var i = root.querySelector("#chat-in"); ask(i.value); i.value = ""; };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
