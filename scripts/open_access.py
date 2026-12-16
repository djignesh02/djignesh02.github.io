"""Build data/openaccess.json from the DOIs in data/publications.json, using the OpenAlex API.

Only open-access works are listed. The abstract is copied only when the work carries a
Creative Commons (or public domain) licence, which permits reuse with attribution.
"""
import json
import os
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")


def fetch(doi):
    url = "https://api.openalex.org/works/doi:" + urllib.parse.quote(doi, safe="/") + "?mailto=jpd.fetr@gmail.com"
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def abstract_of(work):
    index = work.get("abstract_inverted_index") or {}
    words = sorted((pos, w) for w, places in index.items() for pos in places)
    return " ".join(w for _, w in words)


def main():
    with open(os.path.join(DATA, "publications.json"), encoding="utf-8") as f:
        items = json.load(f)["items"]
    out, failed = [], 0
    for it in items:
        if not it["doi"]:
            continue
        try:
            work = fetch(it["doi"])
        except urllib.error.HTTPError as ex:
            if ex.code != 404:
                failed += 1
            continue
        except Exception:
            failed += 1
            continue
        if not (work.get("open_access") or {}).get("is_oa"):
            continue
        loc = work.get("best_oa_location") or {}
        lic = loc.get("license") or ""
        reusable = lic.startswith("cc") or lic == "public-domain"
        out.append({
            "title": it["title"], "year": it["year"], "venue": it["venue"], "doi": it["doi"],
            "url": loc.get("landing_page_url") or "https://doi.org/" + it["doi"],
            "pdf": loc.get("pdf_url") or "",
            "license": lic,
            "abstract": abstract_of(work) if reusable else "",
        })
    print(f"Open access: {len(out)} works, {failed} lookups failed")
    if failed and not out:
        return  # keep the previous file if the service is unreachable
    with open(os.path.join(DATA, "openaccess.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
