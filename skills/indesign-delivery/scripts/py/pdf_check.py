"""pdf_check.py - verify exported PDFs (pages, boxes, size) and render phone-width previews; decode QR codes.

usage: python pdf_check.py PDF [PDF ...] --render WHATSAPP_PDF --pages 1,6,7,23 --outdir DIR [--width 1080]
Prints a JSON summary: per file size (MB), page count, MediaBox/TrimBox/BleedBox of page 1 in mm, output intent / PDF version;
per rendered page the PNG path and any decoded QR payloads.
"""
import argparse, json, os
import fitz

ap = argparse.ArgumentParser(); ap.add_argument("pdfs", nargs="+"); ap.add_argument("--render"); ap.add_argument("--pages", default="")
ap.add_argument("--outdir"); ap.add_argument("--width", type=int, default=1080)
a = ap.parse_args()
PT = 25.4 / 72
def mm(r): return [round(r.x0 * PT, 2), round(r.y0 * PT, 2), round(r.x1 * PT, 2), round(r.y1 * PT, 2), f"{round(r.width * PT, 2)} x {round(r.height * PT, 2)}"]
res = {"files": [], "renders": []}
for p in a.pdfs:
    d = fitz.open(p); pg = d[0]
    def box(name):
        try: return mm(getattr(pg, name))
        except Exception: return None
    last = d[len(d) - 1]
    oi = d.xref_get_key(d.pdf_catalog(), "OutputIntents"); oi = None if oi[0] == "null" else oi[1]
    res["files"].append({"file": os.path.basename(p), "MB": round(os.path.getsize(p) / 1048576, 2), "pages": len(d),
        "page1": {"mediabox": box("mediabox"), "trimbox": box("trimbox"), "bleedbox": box("bleedbox")},
        "lastpage_mediabox": mm(last.mediabox), "pdf_version": d.metadata.get("format"), "output_intent": str(oi)[:80] if oi else None,
        "producer": d.metadata.get("producer")})
if a.render:
    import numpy as np, cv2
    from PIL import Image
    os.makedirs(a.outdir, exist_ok=True)
    d = fitz.open(a.render)
    for n in [int(x) for x in a.pages.split(",") if x]:
        pg = d[n - 1]; z = a.width / pg.rect.width
        pix = pg.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
        out = os.path.join(a.outdir, f"whatsapp_p{n:02d}.png"); pix.save(out)
        img = np.array(Image.open(out).convert("L"))
        det = cv2.QRCodeDetector(); ok, vals, pts, _ = det.detectAndDecodeMulti(img)
        vals = [v for v in (vals or []) if v]
        res["renders"].append({"page": n, "png": out, "px": [pix.width, pix.height], "qr": vals})
print(json.dumps(res, indent=1, ensure_ascii=False))
