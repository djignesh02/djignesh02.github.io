/* Registration for live seminars and online classes.
   SCRIPT_URL: paste the Google Apps Script web-app URL here (see newsletter/SETUP.md).
   With it, each registration is saved in your Google Sheet, the learner gets a welcome email,
   and regular blog-update emails go out automatically.
   Without it, registrations are emailed to you through FormSubmit, like the enquiry form. */
var REGISTER_CFG = {
  SCRIPT_URL: "",
  NOTIFY_EMAIL: "jpd.fetr@gmail.com"
};
(function () {
  var f = document.getElementById("register"); if (!f) return;
  var box = document.getElementById("sent");
  var q = new URLSearchParams(location.search).get("program");
  if (q) { var sel = f.program; for (var i = 0; i < sel.options.length; i++) if (sel.options[i].text === q) sel.selectedIndex = i; }

  function bad(el) {
    if (el.type === "checkbox") return !el.checked;
    return !el.value.trim() || (el.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim()));
  }
  function showErr(el, on) {
    var e = el.id === "consent" ? document.getElementById("consent-err") : el.parentNode.querySelector(".err");
    if (e) e.style.display = on ? "block" : "none";
  }
  f.querySelectorAll("[required]").forEach(function (el) {
    el.addEventListener(el.type === "checkbox" ? "change" : "input", function () { showErr(el, false); });
  });

  f.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var ok = true, first = null;
    f.querySelectorAll("[required]").forEach(function (el) { var b = bad(el); showErr(el, b); if (b) { ok = false; first = first || el; } });
    if (!ok) { first.focus(); return; }
    if (f._honey.value) return;
    var btn = f.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Registering…";
    var data = {
      name: f.name.value.trim(), email: f.email.value.trim(), whatsapp: f.whatsapp.value.trim(),
      organisation: f.organisation.value.trim(), program: f.program.value, role: f.role.value,
      message: f.message.value.trim(), consent: "yes", page: location.href
    };
    var send;
    if (REGISTER_CFG.SCRIPT_URL) {
      // Apps Script web apps don't return CORS headers, so the reply can't be read: a sent request counts as success.
      send = fetch(REGISTER_CFG.SCRIPT_URL, { method: "POST", mode: "no-cors", body: new URLSearchParams(data) });
    } else {
      var fs = Object.assign({ _subject: "New registration: " + data.program, _template: "table", _captcha: "false" }, data);
      send = fetch("https://formsubmit.co/ajax/" + REGISTER_CFG.NOTIFY_EMAIL, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(fs)
      }).then(function (r) { if (!r.ok) throw new Error(r.status); });
    }
    send.then(function () {
      var wa = "https://wa.me/919427630486?text=" + encodeURIComponent("Hello, I registered for: " + data.program + ". Name: " + data.name);
      box.innerHTML = "<b>You're registered, " + data.name.replace(/[<>&]/g, "") + ".</b> I'll email the details for <b>" +
        data.program.replace(/[<>&]/g, "") + "</b> to " + data.email.replace(/[<>&]/g, "") +
        ". You'll also get my blog updates. <br><a class=\"btn primary\" style=\"margin-top:12px\" href=\"" + wa + "\" target=\"_blank\" rel=\"noopener\">Confirm on WhatsApp (optional)</a> <a class=\"btn ghost\" style=\"margin-top:12px\" href=\"blog.html\">Read the blog</a>";
      box.style.display = "block"; f.style.display = "none"; box.focus();
    }).catch(function () {
      btn.disabled = false; btn.textContent = "Register";
      alert("Sorry, the registration didn't go through. Please try again, or message me on WhatsApp at +91 94276 30486.");
    });
  });
})();
