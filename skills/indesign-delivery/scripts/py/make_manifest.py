"""make_manifest.py - list every file of a handover folder with relative path, size, sha256 and role.

usage: python make_manifest.py HANDOFF_DIR
Writes HANDOFF_DIR/MANIFIESTO.csv and MANIFIESTO.md (the manifest files themselves are excluded).
Roles: deliverable (01_PDF), package (the packaged .indd/.idml + report), package-link (02_InDesign/Links), package-font
(Document fonts), source (03_Fuentes-y-scripts), doc (04_Documentacion and top-level LEEME.md).
"""
import csv, hashlib, os, sys
from datetime import datetime

root = os.path.abspath(sys.argv[1])
SKIP = {"MANIFIESTO.csv", "MANIFIESTO.md"}
def role(rel):
    p = rel.replace("\\", "/")
    if p.startswith("01_PDF/"): return "deliverable"
    if p.startswith("02_InDesign/Links/"): return "package-link"
    if p.startswith("02_InDesign/Document fonts/"): return "package-font"
    if p.startswith("02_InDesign/"): return "package"
    if p.startswith("03_Fuentes-y-scripts/"): return "source"
    return "doc"
rows = []
for d, _, fs in os.walk(root):
    for f in fs:
        full = os.path.join(d, f); rel = os.path.relpath(full, root).replace("\\", "/")
        if rel in SKIP: continue
        h = hashlib.sha256()
        with open(full, "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""): h.update(chunk)
        rows.append((rel, os.path.getsize(full), h.hexdigest(), role(rel)))
rows.sort(key=lambda r: (["deliverable", "package", "package-font", "package-link", "source", "doc"].index(r[3]), r[0]))
with open(os.path.join(root, "MANIFIESTO.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh); w.writerow(["path", "bytes", "sha256", "role"]); w.writerows(rows)
tot = sum(r[1] for r in rows)
L = [f"# Manifiesto · {os.path.basename(root)}", "", f"Generado {datetime.now():%Y-%m-%d %H:%M} con `indesign/tools/make_manifest.py`. {len(rows)} archivos, {tot / 1048576:.1f} MB.", "",
     "| Función | Archivos | MB |", "|---|---|---|"]
for rl in ["deliverable", "package", "package-font", "package-link", "source", "doc"]:
    sub = [r for r in rows if r[3] == rl]; L.append(f"| {rl} | {len(sub)} | {sum(r[1] for r in sub) / 1048576:.1f} |")
L += ["", "| Ruta | Bytes | SHA-256 | Función |", "|---|---|---|---|"] + [f"| `{r[0]}` | {r[1]} | `{r[2]}` | {r[3]} |" for r in rows]
open(os.path.join(root, "MANIFIESTO.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
print(len(rows), "files", round(tot / 1048576, 1), "MB")
