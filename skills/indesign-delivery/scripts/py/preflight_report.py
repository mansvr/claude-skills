"""preflight_report.py - turn preflight.jsx JSON into a PREFLIGHT.md report.

usage: python preflight_report.py PREFLIGHT.json OUT.md [--links-root DIR] [--swatch-prefix Brand-]
                                  [--accent-expect '{"4": 1, "5": 1}']
Read-only with respect to the InDesign document. Each finding: PASS / WARN / FAIL.
Layout geometry (bleed, live area, folios) depends on each project's format and is left to the
project; QR codes are decoded from the exported PDF by pdf_check.py (renderCheck).
"""
import argparse, json, os, re
from collections import Counter

ap = argparse.ArgumentParser()
ap.add_argument("json"); ap.add_argument("out")
ap.add_argument("--links-root", help="folder every link should live in")
ap.add_argument("--swatch-prefix", help="brand swatches start with this; others are flagged")
ap.add_argument("--accent-expect", help='JSON: spread number -> expected accent items; unlisted spreads expect 0')
a = ap.parse_args()
R = json.load(open(a.json, encoding="utf-8-sig"))
EXPECT = {int(k): v for k, v in json.loads(a.accent_expect).items()} if a.accent_expect else None
F = []  # (section, scope, status, text)
def add(sec, scope, st, txt): F.append((sec, scope, st, txt))
def brand(c): return not a.swatch_prefix or c.startswith(a.swatch_prefix)

# 1 InDesign preflight
pf = R.get("preflight", {})
if "error" in pf: add(1, "document", "WARN", "InDesign preflight could not run: " + pf["error"])
else:
    res = pf["results"][2] if len(pf["results"]) > 2 else []
    add(1, "document", "PASS" if not res else "FAIL", "[Basic] profile: " + ("no errors" if not res else f"{len(res)} errors: {res}"))

# 2 fonts
bad = [f["name"] for f in R["fonts"] if not f["installed"]]
add(2, "document", "PASS" if not bad else "FAIL", "Fonts used: " + ", ".join(f["name"].replace("\t", " ") for f in R["fonts"]) + ("" if not bad else " | NOT installed: " + ", ".join(bad)))
add(2, "document", "PASS" if R["docFontsFolder"] else "WARN", "'Document fonts' folder next to the .indd: " + ("present" if R["docFontsFolder"] else "missing"))

# 3 links
nonnormal = [l for l in R["links"] if not l["normal"]]
emb = [l for l in R["links"] if l["embedded"]]
add(3, "document", "PASS" if not nonnormal else "FAIL", f"{len(R['links'])} links, status: " + ("all NORMAL" if not nonnormal else "NOT normal: " + ", ".join(l['name'] for l in nonnormal)))
if a.links_root:
    root = os.path.normcase(os.path.abspath(a.links_root))
    outside = [l for l in R["links"] if not os.path.normcase(os.path.abspath(l["path"])).startswith(root)]
    add(3, "document", "PASS" if not outside else "FAIL", f"All links inside {a.links_root}" if not outside else "Links outside the links folder: " + "; ".join(f"{l['name']} ({l['path']}, p{l['page']})" for l in outside))
add(3, "document", "PASS" if not emb else "WARN", "No embedded images" if not emb else "Embedded: " + ", ".join(l["name"] for l in emb))

# per spread
for S in R["spreads"]:
    sc = f"spread {S['index']} (p{'-'.join(p['name'] for p in S['pages'])})"
    # 4 effective resolution
    for e in S["items"]:
        g = e.get("graphic")
        if g and g.get("ppi"):
            ppi = min(g["ppi"]); nm = e["name"] or e["id"]
            st = "FAIL" if ppi < 150 else ("WARN" if ppi < 250 else "PASS")
            if st != "PASS": add(4, sc, st, f"{nm}: {g['link']} {ppi:.0f} ppi")
    ok = [e for e in S["items"] if e.get("graphic") and e["graphic"].get("ppi") and min(e["graphic"]["ppi"]) >= 250]
    if ok: add(4, sc, "PASS", f"{len(ok)} image(s) ≥ 250 ppi")
    # 5 overset / hyphenation
    ov = [e["name"] or e["id"] for e in S["items"] if e.get("overset")]
    hy = [f"{e['name'] or e['id']} ({','.join(sorted(set(e['hyphenOn'])))})" for e in S["items"] if e.get("hyphenOn")]
    add(5, sc, "PASS" if not ov else "FAIL", "No overset text" if not ov else "Overset: " + ", ".join(map(str, ov)))
    if hy: add(5, sc, "WARN", "Hyphenation ON in: " + ", ".join(hy))
    # 6 accent
    if S.get("accent") is not None and (EXPECT is not None or S["accent"]):
        n = len(S["accent"])
        if EXPECT is None:
            add(6, sc, "PASS", f"Accent items: {n}: {', '.join(S['accent'])}")
        else:
            want = EXPECT.get(S["index"], 0)
            add(6, sc, "PASS" if n == want else "FAIL", f"Accent items: {n} (expected {want})" + (f": {', '.join(S['accent'])}" if n else ""))
    # 7 placeholders
    if S.get("m2"): add(7, sc, "WARN", f"'— m²' placeholders: {S['m2']}")
    if S.get("voidText"): add(7, sc, "FAIL", "Leftover placeholder text: " + "; ".join(S["voidText"]))
    # 8 hygiene
    hid = [e["name"] or e["id"] for e in S["items"] if not e["visible"]]
    emp = [e["name"] or e["id"] for e in S["items"] if e.get("empty")]
    pb = [e["name"] or e["id"] for e in S["items"] if e["page"] == "pasteboard"]
    unp = [f"{e['type']} {e['id']}" for e in S["items"] if not e["name"] and e["type"] not in ("Group",)]
    notes = [e.get("text", "") for e in S["items"] if not e["layerPrintable"] and e["type"] == "TextFrame"]
    add(8, sc, "PASS" if not hid else "WARN", "No hidden items" if not hid else "Hidden: " + ", ".join(map(str, hid)))
    add(8, sc, "PASS" if not emp else "WARN", "No empty frames" if not emp else "Empty frames: " + ", ".join(map(str, emp)))
    add(8, sc, "PASS" if not pb else "WARN", "Nothing on the pasteboard" if not pb else "Pasteboard items: " + ", ".join(map(str, pb)))
    add(8, sc, "PASS" if not unp else "WARN", "No unnamed items" if not unp else f"Unnamed items: {len(unp)} ({', '.join(unp[:6])}{'…' if len(unp) > 6 else ''})")
    if notes: add(8, sc, "PASS", "Non-printing notes: " + " | ".join(notes))
    ovr = sum(e.get("overrides", 0) for e in S["items"])
    add(8, sc, "PASS" if not ovr else "WARN", "No local paragraph-style overrides" if not ovr else f"Paragraphs with local overrides: {ovr}")
    # 9 colour
    used = Counter()
    for e in S["items"]:
        for c in (e["fill"], e["stroke"] if (e.get("strokeWeight") or 0) > 0 else None):   # a 0 pt stroke colour never prints
            if c and c not in ("None", ""): used[c] += 1
    off = [c for c in used if not brand(c) and c not in ("Paper",)]
    add(9, sc, "PASS" if not off else "WARN", "Swatches on items: " + ", ".join(f"{k}×{v}" for k, v in used.most_common()) + (f" | not brand swatches: {off}" if off else ""))
    rgb = [e["graphic"]["link"] for e in S["items"] if e.get("graphic") and e["graphic"].get("space") == "RGB"]
    if rgb: add(9, sc, "WARN", f"{len(rgb)} RGB image(s) (fine for screen; convert to the print CMYK profile at PDF export)")

# document-level hygiene and colour
add(8, "document", "WARN" if R["unusedParagraphStyles"] else "PASS", f"Unused paragraph styles: {len(R['unusedParagraphStyles'])} ({', '.join(R['unusedParagraphStyles'])})")
add(8, "document", "WARN" if R["unusedCharacterStyles"] else "PASS", f"Unused character styles: {len(R['unusedCharacterStyles'])} ({', '.join(R['unusedCharacterStyles'])})")
named_unused = [s for s in R["unusedSwatches"] if s]
add(8, "document", "WARN" if named_unused else "PASS", f"Unused swatches: {len(named_unused)} named ({', '.join(named_unused)}) + {len(R['unusedSwatches']) - len(named_unused)} unnamed colours")
if a.swatch_prefix:
    legacy = [s for s in R["swatches"] if not brand(s) and s not in ("None", "Registration", "Paper", "Black")]
    add(9, "document", "WARN" if legacy else "PASS", "Swatches outside the brand set: " + (", ".join(legacy) or "none"))
lay = [l["name"] for l in R["layers"] if not l["printable"]]
add(8, "document", "PASS", "Non-printing layers: " + (", ".join(lay) or "none"))

# ---- write ----
cnt = Counter(st for _, _, st, _ in F)
must = [f for f in F if f[2] == "FAIL"]
titles = {1: "InDesign preflight", 2: "Fonts", 3: "Links", 4: "Effective resolution", 5: "Overset and hyphenation",
          6: "Accent", 7: "Placeholders", 8: "Hygiene", 9: "Colour"}
L = [f"# Preflight ({R['doc']})", "", f"Read-only run of `preflight.jsx` + `preflight_report.py`. Document modified flag at start/end: {R['modifiedAtStart']}/{R['modifiedAtEnd']} (nothing saved).", "",
     "## Summary", "", "| PASS | WARN | FAIL |", "|---|---|---|", f"| {cnt['PASS']} | {cnt['WARN']} | {cnt['FAIL']} |", "", "### Must fix before print", ""]
L += [f"- **{titles[s]}** · {sc}: {t}" for s, sc, _, t in must] or ["- none"]
L += ["", "### Warnings to resolve or accept", ""] + ([f"- **{titles[s]}** · {sc}: {t}" for s, sc, st, t in F if st == "WARN" and s in (4, 7, 9)] or ["- none"])
for s in sorted(titles):
    rows = [f"| {sc} | {st} | {t.replace('|', '/')} |" for ss, sc, st, t in F if ss == s]
    if rows: L += ["", f"## {s}. {titles[s]}", "", "| Scope | Status | Finding |", "|---|---|---|"] + rows
open(a.out, "w", encoding="utf-8").write("\n".join(L) + "\n")
print("PASS", cnt["PASS"], "WARN", cnt["WARN"], "FAIL", cnt["FAIL"])
for f in must: print("FAIL", f)
