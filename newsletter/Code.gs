/**
 * Registrations + regular blog updates for djignesh02.github.io
 * Runs free in your own Google account (Google Apps Script + Google Sheet + Gmail).
 * Setup steps: newsletter/SETUP.md
 */
var CONFIG = {
  OWNER_EMAIL: "jpd.fetr@gmail.com",            // you get a copy of every registration
  SENDER_NAME: "Dr. Jigneshkumar P. Desai",
  SITE: "https://djignesh02.github.io",
  BLOG_JSON: "https://djignesh02.github.io/data/blog.json",
  EVERY_DAYS: 7,                                 // how often each subscriber gets a blog update
  MAX_POSTS: 7,                                  // most digest days in one email
  SHEET: "Registrations"
};
var COLS = ["Timestamp", "Name", "Email", "WhatsApp", "Organisation", "Program", "Role", "Message", "Status", "Token", "LastPostSent", "LastEmailAt", "Page"];

/* ---------- run once ---------- */
function setup() {
  var sh = sheet_();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "sendBlogUpdates") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("sendBlogUpdates").timeBased().everyDays(1).atHour(8).inTimezone("Asia/Kolkata").create();
  Logger.log("Ready. Sheet: " + sh.getParent().getUrl());
}

/* ---------- website form posts here ---------- */
function doPost(e) {
  var p = (e && e.parameter) || {};
  var email = String(p.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !p.name || p.consent !== "yes" || p._honey) return json_({ ok: false });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = sheet_(), rows = sh.getDataRange().getValues(), row = -1;
    for (var i = 1; i < rows.length; i++) if (String(rows[i][2]).toLowerCase() === email) { row = i + 1; break; }
    var latest = latestPostDate_();
    var token = row > 0 ? rows[row - 1][9] : Utilities.getUuid();
    var programs = row > 0 && rows[row - 1][5] && String(rows[row - 1][5]).indexOf(p.program) < 0 ? rows[row - 1][5] + "; " + p.program : (p.program || "");
    var values = [new Date(), clean_(p.name), email, clean_(p.whatsapp), clean_(p.organisation), clean_(programs), clean_(p.role),
                  clean_(p.message), "active", token, latest, new Date(), clean_(p.page)];
    if (row > 0) sh.getRange(row, 1, 1, COLS.length).setValues([values]); else sh.appendRow(values);
    welcome_(p, email, token);
    MailApp.sendEmail({
      to: CONFIG.OWNER_EMAIL, replyTo: email,
      subject: "New registration: " + (p.program || "") + " – " + p.name,
      htmlBody: "<p><b>" + esc_(p.name) + "</b> (" + esc_(email) + ") registered for <b>" + esc_(p.program) + "</b>.</p><p>WhatsApp: " + esc_(p.whatsapp || "–") +
        "<br>Organisation: " + esc_(p.organisation || "–") + "<br>Role: " + esc_(p.role || "–") + "<br>Message: " + esc_(p.message || "–") +
        "</p><p><a href=\"" + sh.getParent().getUrl() + "\">Open the registrations sheet</a></p>"
    });
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}

/* ---------- one-click unsubscribe ---------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === "unsubscribe" && p.token) {
    var sh = sheet_(), rows = sh.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) if (rows[i][9] === p.token) { sh.getRange(i + 1, 9).setValue("unsubscribed"); break; }
    return page_("You're unsubscribed", "You won't get any more blog updates. You can register again any time on the website.");
  }
  return page_("Registrations", "This address receives registrations from the website.");
}

/* ---------- daily: send blog updates to anyone due ---------- */
function sendBlogUpdates() {
  var posts = JSON.parse(UrlFetchApp.fetch(CONFIG.BLOG_JSON, { muteHttpExceptions: true }).getContentText() || "[]");
  if (!posts.length) return;
  var newest = posts[0].date, sh = sheet_(), rows = sh.getDataRange().getValues(), now = new Date(), sent = 0;
  for (var i = 1; i < rows.length; i++) {
    if (MailApp.getRemainingDailyQuota() < 3) break;           // Gmail limit: the rest go tomorrow
    var r = rows[i];
    if (r[8] !== "active") continue;
    var lastPost = r[10] ? new Date(r[10]) : new Date(0);
    var lastMail = r[11] ? new Date(r[11]) : new Date(0);
    if ((now - lastMail) / 864e5 < CONFIG.EVERY_DAYS - 0.5) continue;
    var fresh = posts.filter(function (d) { return new Date(d.date) > lastPost; }).slice(0, CONFIG.MAX_POSTS);
    if (!fresh.length) continue;
    var unsub = ScriptApp.getService().getUrl() + "?action=unsubscribe&token=" + r[9];
    MailApp.sendEmail({
      to: r[2], name: CONFIG.SENDER_NAME, replyTo: CONFIG.OWNER_EMAIL,
      subject: "New on my blog: " + fresh[0].papers[0].title.slice(0, 70) + (fresh.length > 1 ? " and more" : ""),
      htmlBody: digest_(r[1], fresh, unsub)
    });
    sh.getRange(i + 1, 11, 1, 2).setValues([[newest, now]]);
    sent++;
  }
  Logger.log("Blog updates sent: " + sent);
}

/* ---------- emails ---------- */
function welcome_(p, email, token) {
  var unsub = ScriptApp.getService().getUrl() + "?action=unsubscribe&token=" + token;
  var posts = [];
  try { posts = JSON.parse(UrlFetchApp.fetch(CONFIG.BLOG_JSON).getContentText()).slice(0, 1); } catch (err) {}
  var html = "<p>Dear " + esc_(p.name) + ",</p><p>Thank you for registering for <b>" + esc_(p.program) + "</b>. I'll email you the date, joining link and any fee details before it starts. " +
    "If you have a question meanwhile, just reply to this email or message me on <a href=\"https://wa.me/919427630486\">WhatsApp</a>.</p>" +
    "<p>You'll also receive my blog updates on AI and power electronics.</p>" +
    (posts.length ? "<h3 style=\"font-family:Arial\">Latest on the blog</h3>" + postsHtml_(posts) : "") + sign_(unsub);
  MailApp.sendEmail({ to: email, name: CONFIG.SENDER_NAME, replyTo: CONFIG.OWNER_EMAIL, subject: "You're registered: " + p.program, htmlBody: wrap_(html) });
}
function digest_(name, days, unsub) {
  return wrap_("<p>Dear " + esc_(name) + ",</p><p>Here is what's new on my blog since my last update.</p>" + postsHtml_(days) +
    "<p><a href=\"" + CONFIG.SITE + "/blog.html\" style=\"background:#172722;color:#fff;padding:10px 16px;text-decoration:none;border-radius:4px\">Read the blog</a></p>" + sign_(unsub));
}
function postsHtml_(days) {
  return days.map(function (d) {
    return "<p style=\"margin:18px 0 6px;color:#52635c;font:bold 12px Arial;text-transform:uppercase\">Research digest, " + esc_(d.date) + "</p>" +
      d.papers.map(function (q) {
        return "<p style=\"margin:0 0 12px\"><a href=\"" + q.link + "\" style=\"color:#167c79;font-weight:bold\">" + esc_(q.title) + "</a><br><span style=\"color:#52635c;font-size:13px\">" + esc_(q.authors) + "</span><br>" + esc_(q.excerpt) + "</p>";
      }).join("");
  }).join("");
}
function sign_(unsub) {
  return "<p>Regards,<br><b>Dr. Jigneshkumar P. Desai</b><br>IEEE Senior Member · Associate Professor<br><a href=\"" + CONFIG.SITE + "\">" + CONFIG.SITE.replace("https://", "") + "</a></p>" +
    "<p style=\"color:#888;font-size:12px\">You get this because you registered on my website. <a href=\"" + unsub + "\">Unsubscribe</a></p>";
}
function wrap_(h) { return "<div style=\"font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#172722;max-width:620px\">" + h + "</div>"; }

/* ---------- helpers ---------- */
function sheet_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty("SHEET_ID"), ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else { ss = SpreadsheetApp.create("Website registrations (seminars, classes, blog updates)"); props.setProperty("SHEET_ID", ss.getId()); }
  var sh = ss.getSheetByName(CONFIG.SHEET);
  if (!sh) { sh = ss.getSheets()[0]; sh.setName(CONFIG.SHEET); sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight("bold"); sh.setFrozenRows(1); }
  return sh;
}
function latestPostDate_() {
  try { var d = JSON.parse(UrlFetchApp.fetch(CONFIG.BLOG_JSON).getContentText()); return d.length ? d[0].date : ""; } catch (e) { return ""; }
}
function clean_(v) { v = String(v || "").slice(0, 1000); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function esc_(v) { return String(v || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function page_(t, m) {
  return HtmlService.createHtmlOutput("<div style=\"font-family:Arial;max-width:520px;margin:60px auto;padding:0 20px\"><h2>" + t + "</h2><p>" + m +
    "</p><p><a href=\"" + CONFIG.SITE + "\">Back to the website</a></p></div>").setTitle(t);
}
