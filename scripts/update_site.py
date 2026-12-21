"""Rebuild the publication list and the CV page.

Sources:
  1. ORCID public API (works on record 0000-0002-4985-1960), fetched live.
     If ORCID cannot be reached, the last saved copy in data/orcid_cache.json is used.
  2. data/profile.json: everything you add by hand (books, items not on ORCID,
     students, grants, metrics, and so on).

Outputs:
  - index.html: the block between <!-- PUBS:START --> and <!-- PUBS:END -->
  - cv.html: the full CV page (Download PDF button prints it)
  - data/publications.json: the merged list, for reuse

Runs every Monday from .github/workflows/update-site.yml, or by hand:
  python scripts/update_site.py
Uses only the Python standard library.
"""
import datetime
import html
import json
import os
import re
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
e = html.escape


def load_json(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)


def fetch_orcid(orcid):
    url = f"https://pub.orcid.org/v3.0/{orcid}/works"
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "djignesh02-site-updater"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.load(r)
        with open(os.path.join(DATA, "orcid_cache.json"), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        print(f"ORCID: fetched {len(data.get('group', []))} works")
        return data, True
    except Exception as ex:  # network problem: fall back to the saved copy
        print(f"ORCID fetch failed ({ex}); using data/orcid_cache.json if present")
        if os.path.exists(os.path.join(DATA, "orcid_cache.json")):
            return load_json("orcid_cache.json"), False
        return None, False


KIND = {"journal-article": "journal", "conference-paper": "conference", "book-chapter": "chapter"}


def norm_title(t):
    return re.sub(r"[^a-z0-9]", "", t.lower())


def parse_orcid(data, overrides):
    out = []
    for g in data.get("group", []):
        s = (g.get("work-summary") or [{}])[0]
        kind = KIND.get(s.get("type"))
        if not kind:
            continue  # books and other types are kept by hand in profile.json
        title = ((s.get("title") or {}).get("title") or {}).get("value", "").strip()
        year = (((s.get("publication-date") or {}).get("year")) or {}).get("value", "")
        venue = ((s.get("journal-title") or {}) or {}).get("value", "") if s.get("journal-title") else ""
        doi = ""
        for x in ((s.get("external-ids") or {}).get("external-id") or []):
            if x.get("external-id-type") == "doi":
                doi = x.get("external-id-value", "").strip()
                break
        doi = doi.lower()
        venue = overrides.get(doi, venue)
        if title:
            out.append({"kind": kind, "year": str(year), "title": title, "venue": venue, "doi": doi, "source": "ORCID"})
    return out


def merge(orcid_items, extra):
    seen, items = set(), []
    for it in orcid_items + [{"kind": k, "year": y, "title": t, "venue": v, "doi": d.lower(), "source": "profile.json"} for k, y, t, v, d in extra]:
        tkey = it["kind"] + ":" + norm_title(it["title"])
        key = it["doi"] or tkey
        if key in seen or tkey in seen:
            continue
        seen.update({key, tkey})
        items.append(it)
    items.sort(key=lambda i: (i["year"], i["title"].lower()), reverse=True)
    return items


def doi_html(d):
    if d:
        return f'<a class="doi" href="https://doi.org/{e(d)}" target="_blank" rel="noopener">DOI: {e(d)}</a>'
    return '<span class="nodoi">No DOI</span>'


def cover_html(venue):
    covers = load_json("journal_covers.json")
    for name, url in covers.items():
        if venue.startswith(name):
            return (f'<img src="{e(url)}" alt="Cover of {e(name)}" width="56" loading="lazy" referrerpolicy="no-referrer" '
                    'onerror="this.remove()" style="float:right;margin:0 0 8px 12px;border-radius:4px">')
    return ""


def site_block(items):
    groups = [("journal", "Journal articles"), ("conference", "Conference papers"), ("chapter", "Book chapters")]
    counts = {k: sum(1 for i in items if i["kind"] == k) for k, _ in groups}
    parts = [f'<p class="lead">{counts["journal"]} journal articles, {counts["conference"]} conference papers and {counts["chapter"]} book chapters, updated automatically from ORCID. Click a DOI to open the paper at the publisher.</p>']
    for n, (k, label) in enumerate(groups):
        lis = "\n".join(
            f'<li><span class="yr">{e(i["year"])}</span><div>{cover_html(i["venue"])}<div class="t">{e(i["title"])}</div><div class="m">{e(i["venue"])}</div>{doi_html(i["doi"])}</div></li>'
            for i in items if i["kind"] == k)
        parts.append(f'<details{" open" if n == 0 else ""}><summary>{label} ({counts[k]})</summary><ul class="list">\n{lis}\n</ul></details>')
    return "\n".join(parts), counts


def cv_page(p, items, counts, stamp):
    def li(rows):
        return "".join(f"<li>{x}</li>" for x in rows)

    def pubs(kind):
        rows = [i for i in items if i["kind"] == kind]
        return "".join(
            f'<li>{e(i["title"])}. <i>{e(i["venue"])}</i>, {e(i["year"])}.'
            + (f' <a href="https://doi.org/{e(i["doi"])}">doi:{e(i["doi"])}</a>' if i["doi"] else "") + "</li>"
            for i in rows)

    m = p["metrics"]
    books = "".join(
        f'<li>{e(t)}. <i>{e(pub)}</i>, {e(y)}.' + (f' <a href="https://doi.org/{e(d)}">doi:{e(d)}</a>' if d else "") + (f" ISBN {e(isbn)}." if isbn else "") + "</li>"
        for y, t, pub, d, isbn in p["books"])
    edu = "".join(f'<tr><td class="w">{e(y)}</td><td><b>{e(d)}</b>, {e(i)}' + (f'<br><span class="s">{e(n)}</span>' if n else "") + "</td></tr>" for y, d, i, n in p["education"])
    exp = "".join(f'<tr><td class="w">{e(y)}</td><td><b>{e(r)}</b>, {e(i)}</td></tr>' for y, r, i in p["experience"])
    pat = "".join(f"<li><b>{e(t)}</b> ({e(s)}). {e(d)}.</li>" for s, t, d in p["patents"])
    gr = "".join(f"<li>{e(t)}, {e(a)}, {e(amt)} ({e(y)}, {e(st)}).</li>" for y, t, a, amt, st in p["grants"])
    phd = "".join(f"<li>{e(n)}, {e(t)}, {e(i)} (since {e(y)}).</li>" for y, n, t, i, s in p["phd_students"])
    ms = "".join(f"<li>{e(n)} ({e(y)}), {e(t)}, {e(i)}.</li>" for y, n, t, i in p["masters_students"])
    skills = "".join(f"<li><b>{e(k)}:</b> {e(v)}</li>" for k, v in p["skills"].items())
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CV | {e(p["name"])}</title>
<meta name="description" content="Curriculum vitae of {e(p["name"])}, updated automatically from ORCID.">
<style>
body{{margin:0;background:#eef1ef;font-family:Georgia,'Times New Roman',serif;color:#1c2421;line-height:1.5}}
.bar{{position:sticky;top:0;background:#0b1411;color:#e8efe9;padding:10px 20px;display:flex;gap:16px;align-items:center;justify-content:space-between;font-family:system-ui,sans-serif;font-size:14px;z-index:5}}
.bar a{{color:#f3c98b;text-decoration:none}}
.bar button{{background:#e0a458;color:#1a1206;border:0;border-radius:8px;padding:9px 16px;font-weight:600;cursor:pointer;font-size:14px}}
.page{{max-width:820px;margin:24px auto;background:#fff;padding:48px 56px;box-shadow:0 1px 3px rgba(0,0,0,.08)}}
h1{{font-size:26px;margin:0}} h2{{font-size:15px;text-transform:uppercase;letter-spacing:.08em;color:#0f6e56;border-bottom:1.5px solid #0f6e56;padding-bottom:3px;margin:22px 0 8px}}
.sub{{margin:2px 0;font-size:14px}} .contact{{font-size:13px;margin-top:8px}} .contact a{{color:#0c447c}}
.metrics{{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;margin-top:10px;font-family:system-ui,sans-serif}}
.metrics b{{color:#0f6e56}}
p,li,td{{font-size:13.5px}} ul{{margin:4px 0;padding-left:18px}} li{{margin-bottom:3px}}
table{{border-collapse:collapse;width:100%}} td{{vertical-align:top;padding:3px 0}} td.w{{width:150px;color:#555;font-family:system-ui,sans-serif;font-size:12.5px}}
.s{{color:#555;font-size:12.5px}} a{{color:#0c447c}} .stamp{{font-size:11.5px;color:#666;margin-top:24px;font-family:system-ui,sans-serif}}
@media print{{body{{background:#fff}} .bar,#chat-root{{display:none!important}} .page{{box-shadow:none;margin:0;padding:0;max-width:none}} a{{color:#1c2421;text-decoration:none}} .page{{max-width:860px}}
.page .metrics,.page td.w,.page .stamp{{font-family:Georgia,'Times New Roman',serif}}
.page h1{{font-size:30px}} .page h2{{font-size:16px;margin-top:24px}}
.page p,.page li,.page td{{font-size:15.5px;line-height:1.55}}
.page .sub,.page .contact{{font-size:15px}}
.page .metrics,.page .s,.page td.w,.page .stamp{{font-size:13.5px}}
.page .metrics{{border-top:1px solid #cfdcd6;border-bottom:1px solid #cfdcd6;padding:7px 0}}
.page td.w{{width:170px;padding-right:10px}}
@media (max-width:640px){{.page td.w{{width:92px}}}}
@page{{size:A4;margin:16mm 15mm}} h2{{break-after:avoid}} li,tr{{break-inside:avoid}}}}
@media (max-width:640px){{.page{{padding:28px 20px}} td.w{{width:100px}}}}
</style>
<link rel="stylesheet" href="pro.css" media="screen">
<style>
.page h1{{font:700 26px/1.2 Georgia,serif;color:#1c2421;margin:0;letter-spacing:0}}
.page h2{{font:700 14px/1.3 Georgia,serif;text-transform:uppercase;letter-spacing:.07em;color:#0f6e56;border-bottom:1.5px solid #0f6e56;margin:20px 0 8px;padding:0 0 3px}}
.page .contact{{background:none;color:#1c2421;padding:0;margin:8px 0 0;font-size:13px}}
@page{{size:A4;margin:15mm 15mm 17mm;@bottom-right{{content:"Page " counter(page) " of " counter(pages);font:8pt Georgia,serif;color:#555}}}}
@media print{{
html,body{{background:#fff!important;margin:0;padding:0}}
body>:not(main){{display:none!important}}
.page{{max-width:none;margin:0!important;padding:0!important;box-shadow:none}}
.page h1{{font-size:21pt}} .page h2{{font-size:12.5pt;margin:12pt 0 6pt;break-after:avoid}}
.page p,.page li,.page td,.page .sub,.page .contact{{font-size:11pt;line-height:1.4}}
.page .metrics,.page .s,.page td.w,.page .stamp{{font-size:10pt}}
.page td.w{{width:112pt}}
.page a{{color:inherit;text-decoration:none;overflow-wrap:anywhere}}
ul,ol{{margin:2pt 0;padding-left:16pt}} li,tr{{break-inside:avoid}} p{{orphans:3;widows:3}}
*{{-webkit-print-color-adjust:exact;print-color-adjust:exact;animation:none!important;transition:none!important;opacity:1!important;transform:none!important}}
}}
</style>
</head>
<body>
<div class="bar"><a href="index.html">← Back to website</a><span>Updated {stamp}</span><button onclick="window.print()">Download PDF</button></div>
<main class="page">
<h1>{e(p["name"])}</h1>
<p class="sub">{e(p["degrees"])}</p>
<p class="sub">{e(p["headline"])}</p>
<p class="sub"><b>{e(p["position"])}</b></p>
<p class="contact">{e(p["location"])} · <a href="mailto:{e(p["email"])}">{e(p["email"])}</a> · {e(p["phone"])} · <a href="{e(p["website"])}">{e(p["website"].replace("https://", ""))}</a> · ORCID <a href="https://orcid.org/{e(p["orcid"])}">{e(p["orcid"])}</a> · <a href="{e(p["linkedin"])}">LinkedIn</a></p>
<div class="metrics"><span><b>{e(m["experience_years"])}</b> years experience</span><span><b>{e(m["sci_papers"])}</b> SCI papers</span><span><b>{e(m["scopus_papers"])}</b> Scopus papers</span><span><b>{e(m["citations"])}</b> citations</span><span>h-index <b>{e(m["h_index"])}</b></span><span>i10-index <b>{e(m["i10_index"])}</b></span><span><b>{len(p["books"])}</b> books</span><span><b>{counts["journal"] + counts["conference"] + counts["chapter"]}</b> papers and chapters</span></div>

<h2>Professional summary</h2><p>{e(p["summary"])}</p>
<h2>Research interests</h2><p>{e(" • ".join(p["interests"]))}</p>
<h2>Education</h2><table>{edu}</table>
<h2>Professional experience</h2><table>{exp}</table>
<h2>Books</h2><ul>{books}</ul>
<h2>Journal articles ({counts["journal"]})</h2><ol>{pubs("journal")}</ol>
<h2>Conference papers ({counts["conference"]})</h2><ol>{pubs("conference")}</ol>
<h2>Book chapters ({counts["chapter"]})</h2><ol>{pubs("chapter")}</ol>
<h2>Patents</h2><ul>{pat}</ul>
<h2>Research funding</h2><ul>{gr}</ul>
<h2>Supervision</h2><p><b>Ph.D. scholars</b></p><ul>{phd}</ul><p><b>M.Tech / M.E. projects</b></p><ul>{ms}</ul>
<h2>Awards and recognition</h2><ul>{li(e(x) for x in p["awards"])}</ul>
<h2>Invited expert talks ({e(m.get("expert_talks", ""))} delivered; selected)</h2><ul>{li(e(t) + (", " + e(h) if h else "") + " (" + e(d) + ")" for d, t, h in p.get("expert_talks", []))}</ul>
<h2>Editorial and reviewer roles</h2><ul>{li(e(x) for x in p["editorial"])}</ul>
<h2>Professional memberships</h2><ul>{li(e(x) for x in p["memberships"])}</ul>
<h2>Certifications</h2><ul>{li(e(x) for x in p["certifications"])}</ul>
<h2>Technical skills</h2><ul>{skills}</ul>
<h2>Institutional and other contributions</h2><ul>{li(e(x) for x in p["other"])}</ul>
<p class="s">References available on request.</p>
<p class="stamp">Publication lists are updated automatically from ORCID; last updated {stamp}.</p>
</main>
<script src="chat.js" defer></script>
<script src="pro.js" defer></script>
</body>
</html>
"""


def main():
    p = load_json("profile.json")
    overrides = {k.lower(): v for k, v in p.get("venue_overrides", {}).items()}
    data, live = fetch_orcid(p["orcid"])
    if data is None:
        print("No ORCID data and no saved copy: leaving the site unchanged this time.")
        return
    items = merge(parse_orcid(data, overrides), p.get("extra_publications", []))
    stamp = datetime.date.today().strftime("%d %b %Y")

    with open(os.path.join(DATA, "publications.json"), "w", encoding="utf-8") as f:
        json.dump({"updated": stamp, "orcid_live": live, "items": items}, f, ensure_ascii=False, indent=1)

    block, counts = site_block(items)
    path = os.path.join(ROOT, "index.html")
    with open(path, encoding="utf-8") as f:
        s = f.read()
    s2 = re.sub(r"<!-- PUBS:START -->.*?<!-- PUBS:END -->", lambda _: "<!-- PUBS:START -->\n" + block + "\n<!-- PUBS:END -->", s, flags=re.S)
    if s2 != s:
        with open(path, "w", encoding="utf-8") as f:
            f.write(s2)

    with open(os.path.join(ROOT, "cv.html"), "w", encoding="utf-8") as f:
        f.write(cv_page(p, items, counts, stamp).replace("</head>", '<link rel="canonical" href="https://djignesh02.github.io/cv.html">\n<meta property="og:title" content="CV | Dr. Jigneshkumar Pramodbhai Desai">\n<meta property="og:url" content="https://djignesh02.github.io/cv.html">\n<meta property="og:image" content="https://djignesh02.github.io/images/linkedin-preview.jpg">\n<link rel="icon" href="data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'><text y=\'.9em\' font-size=\'90\'>⚡</text></svg>">\n' + "</head>", 1))
    print(f"Done: {counts}, ORCID live = {live}")


if __name__ == "__main__":
    main()
