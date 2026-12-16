/* leads.js — opt-in "Get a call back" card for djignesh02.github.io.
   Shows once a visitor has read part of a page. Nothing is collected unless the visitor fills the form,
   ticks consent and presses a button.
   - Works now: "Send on WhatsApp" opens the visitor's WhatsApp with their details typed to your business number.
   - After setup (see solar/backend/LEADS-SETUP.md): "Call me back" also saves the lead and sends you a WhatsApp alert. */
(function () {
  var CFG = {
    WHATSAPP: "919427630486",        // your WhatsApp Business number, country code, no +
    SUPABASE_URL: "",                // same project as SolarLab, e.g. "https://abcd.supabase.co"
    SUPABASE_ANON_KEY: "",           // anon public key
    SHOW_AFTER_SCROLL: 0.45,         // fraction of the page scrolled
    SHOW_AFTER_SECONDS: 35,          // or time on page
    SNOOZE_DAYS: 7                   // don't show again for this long after close or submit
  };
  var page = location.pathname.split("/").pop() || "index.html";
  if (/enquiry|privacy/.test(page)) return;
  var KEY = "jd_lead_snooze";
  try { var t = +localStorage.getItem(KEY); if (t && Date.now() < t) return; } catch (e) {}
  var backend = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  var interestByPage = { "courses.html": "Online course", "consultancy.html": "Consultancy", "products.html": "Products / PCB", "talks.html": "Expert talk / FDP", "collaboration.html": "Research collaboration" };

  var css = "\
.jdl{position:fixed;left:16px;bottom:76px;z-index:2147483000;width:min(360px,calc(100% - 32px));background:#fffdf7;color:#14221d;border:2px solid #14221d;border-radius:16px;box-shadow:8px 8px 0 #14221d;font:15px/1.45 Inter,Arial,sans-serif;transform:translateY(20px);opacity:0;transition:transform .35s,opacity .35s}\
.jdl.on{transform:none;opacity:1}\
.jdl *{box-sizing:border-box}\
.jdl h3{font:700 19px/1.2 'Space Grotesk',Arial,sans-serif;margin:0 0 4px;letter-spacing:-.02em}\
.jdl p{margin:0 0 10px;color:#4b5b54;font-size:13.5px}\
.jdl .in{padding:16px 16px 14px}\
.jdl .x{position:absolute;right:8px;top:8px;border:0;background:none;font-size:20px;cursor:pointer;width:36px;height:36px;color:#14221d}\
.jdl label{display:block;font-size:12px;font-weight:600;color:#4b5b54;margin:6px 0 2px}\
.jdl input,.jdl select,.jdl textarea{width:100%;border:1.5px solid rgba(20,34,29,.2);border-radius:8px;padding:8px 10px;font:16px Inter,Arial,sans-serif;background:#fff;color:#14221d}\
.jdl input:focus,.jdl select:focus,.jdl textarea:focus,.jdl button:focus-visible{outline:2px solid #66b9c5;outline-offset:1px}\
.jdl .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}\
.jdl .ok{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:#14221d;margin:10px 0 4px;font-weight:500}\
.jdl .ok input{width:18px;height:18px;flex:none;margin-top:1px;accent-color:#14221d}\
.jdl .btns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}\
.jdl .b{flex:1;min-height:44px;border-radius:10px;border:0;font:600 14px Inter,Arial,sans-serif;cursor:pointer}\
.jdl .jwa{background:#25d366;color:#fff}.jdl .jcb{background:#14221d;color:#c9ef63}\
.jdl .err{color:#c0392b;font-size:12.5px;min-height:16px;margin-top:6px}\
.jdl small{display:block;color:#6b7a73;font-size:11.5px;margin-top:8px}.jdl small a{color:inherit}\
@media(max-width:600px){.jdl{left:8px;right:8px;width:auto;bottom:8px;box-shadow:0 -6px 30px rgba(0,0,0,.25);max-height:calc(100vh - 16px);overflow-y:auto}.jdl .in{padding:14px}.jdl textarea{display:none}.jdl label[for=jdl-t]{display:none}}\
@media(prefers-reduced-motion:reduce){.jdl{transition:none}}";

  var shown = false;
  function show() {
    if (shown) return; shown = true;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var box = document.createElement("aside"); box.className = "jdl"; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "jdl-h");
    var interest = interestByPage[page] || "";
    box.innerHTML = '<button class="x" aria-label="Close">×</button><div class="in">' +
      '<h3 id="jdl-h">Want me to call you?</h3>' +
      '<p>Leave your number and I will contact you personally about your project, course or research.</p>' +
      '<form novalidate>' +
      '<div class="row"><div><label for="jdl-n">Name</label><input id="jdl-n" name="name" autocomplete="name" maxlength="60" required></div>' +
      '<div><label for="jdl-c">City</label><input id="jdl-c" name="city" autocomplete="address-level2" maxlength="40"></div></div>' +
      '<label for="jdl-m">Mobile (WhatsApp)</label><input id="jdl-m" name="mobile" type="tel" inputmode="tel" autocomplete="tel" placeholder="98765 43210" maxlength="16" required>' +
      '<label for="jdl-i">Interested in</label><select id="jdl-i" name="interest">' +
      ["SolarLab software", "Online course", "Consultancy", "PCB / power electronics project", "Research or thesis support", "Expert talk / FDP", "Research collaboration", "Products / PCB", "Other"].map(function (o) { return "<option" + (o === interest ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select>" +
      '<label for="jdl-t">Message (optional)</label><textarea id="jdl-t" name="msg" rows="2" maxlength="300"></textarea>' +
      '<label class="ok"><input type="checkbox" name="consent" required> I agree to be contacted by Dr. J. P. Desai on this number by call or WhatsApp.</label>' +
      '<div class="err" aria-live="polite"></div>' +
      '<div class="btns"><button class="b jwa" type="submit" value="wa">Send on WhatsApp</button>' + (backend ? '<button class="b jcb" type="submit" value="cb">Call me back</button>' : "") + '</div>' +
      '<small>Used only to reply to you. Never shared or sold. <a href="privacy.html">Privacy</a></small>' +
      '</form></div>';
    document.body.appendChild(box);
    requestAnimationFrame(function () { box.classList.add("on"); });
    var f = box.querySelector("form"), err = box.querySelector(".err"), how = "wa";
    box.querySelectorAll("button[type=submit]").forEach(function (b) { b.addEventListener("click", function () { how = b.value; }); });
    box.querySelector(".x").onclick = function () { snooze(); box.remove(); };
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = { name: f.elements["name"].value.trim(), city: f.elements["city"].value.trim(), mobile: f.elements["mobile"].value.replace(/[^\d+]/g, ""), interest: f.elements["interest"].value, msg: f.elements["msg"].value.trim(), page: location.href.split("#")[0] };
      var digits = d.mobile.replace(/\D/g, "");
      if (!d.name) return (err.textContent = "Please enter your name.");
      if (digits.length < 10 || digits.length > 13) return (err.textContent = "Please enter a valid mobile number.");
      if (!f.elements["consent"].checked) return (err.textContent = "Please tick the box so I may contact you.");
      err.textContent = "";
      if (how === "cb" && backend) {
        var btn = f.querySelector(".jcb"); btn.disabled = true; btn.textContent = "Sending…";
        fetch(CFG.SUPABASE_URL + "/functions/v1/new-lead", { method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.SUPABASE_ANON_KEY, Authorization: "Bearer " + CFG.SUPABASE_ANON_KEY }, body: JSON.stringify(Object.assign({ consent: true }, d)) })
          .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || "failed"); }); })
          .then(function () { done(box, "Thank you, " + esc(d.name) + "! I will call you soon on " + esc(d.mobile) + "."); })
          .catch(function () { btn.disabled = false; btn.textContent = "Call me back"; err.textContent = "Could not send. Please use Send on WhatsApp."; });
      } else {
        var text = "Hello Dr. Desai, I'm " + d.name + (d.city ? " from " + d.city : "") + ".\nInterested in: " + d.interest + (d.msg ? "\n" + d.msg : "") + "\nMobile: " + d.mobile + "\n(Sent from your website: " + d.page + ")";
        window.open("https://wa.me/" + CFG.WHATSAPP + "?text=" + encodeURIComponent(text), "_blank", "noopener");
        done(box, "WhatsApp opened with your message. Press send there and I will reply soon.");
      }
    });
  }
  function done(box, msg) { snooze(); box.querySelector(".in").innerHTML = '<h3>Thank you!</h3><p style="margin:0">' + msg + "</p>"; setTimeout(function () { box.classList.remove("on"); setTimeout(function () { box.remove(); }, 400); }, 6000); }
  function snooze() { try { localStorage.setItem(KEY, String(Date.now() + CFG.SNOOZE_DAYS * 864e5)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function onScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0 && scrollY / max >= CFG.SHOW_AFTER_SCROLL) { removeEventListener("scroll", onScroll); show(); }
  }
  addEventListener("scroll", onScroll, { passive: true });
  setTimeout(show, CFG.SHOW_AFTER_SECONDS * 1000);
})();
