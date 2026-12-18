"""deliver.py - run an InDesign delivery from a project config: save -> (preflight) -> exports -> checks -> (handover).

usage: python deliver.py delivery.json [--only preflight|export|handover] [--timeout 300]

Each InDesign step is ONE bridge call with its own timeout. If InDesign stops responding (usually a hidden
dialog), the run stops with exit code 2 and says so: never kill InDesign from here, the user may have unsaved work.
See ../references/config.md for the config keys and ../references/lessons.md for why the steps are shaped this way.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile, hashlib, zipfile, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
JSX = os.path.join(HERE, "jsx"); PY = os.path.join(HERE, "py")
BRIDGE = os.path.join(HERE, "id_run.ps1")


def bridge(script, args, timeout):
    """Run one JSX through the COM bridge. Returns the bridge's JSON dict. Exit 2 on a stall."""
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        json.dump(args, f); argfile = f.name
    cmd = ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", BRIDGE,
           "-Script", os.path.join(JSX, script), "-ArgsFile", argfile]
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, encoding="utf-8", errors="replace")
    except subprocess.TimeoutExpired:
        print(f"STALL: {script} did not return within {timeout}s. InDesign is probably showing a dialog. "
              "Ask the user to look at InDesign (Alt+Tab), dismiss it, and do NOT force-quit (unsaved work).")
        sys.exit(2)
    finally:
        os.unlink(argfile)
    line = [l for l in p.stdout.strip().splitlines() if l.startswith("{")]
    if not line:
        raise RuntimeError(f"{script}: no JSON from bridge. stdout={p.stdout!r} stderr={p.stderr!r}")
    r = json.loads(line[-1])
    if not r.get("ok"):
        raise RuntimeError(f"{script}: {r.get('error')}")
    return r


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("config")
    ap.add_argument("--only", choices=["preflight", "export", "handover"]); ap.add_argument("--timeout", type=int, default=300)
    a = ap.parse_args()
    C = json.load(open(a.config, encoding="utf-8"))
    doc, out_dir = C["doc"], C["outDir"]; os.makedirs(out_dir, exist_ok=True)
    jobs = C.get("jobs", ["screen-spreads", "screen-pages"])
    base = C.get("baseName", os.path.splitext(doc)[0])
    names = C.get("names", {})
    log = {"started": datetime.datetime.now().isoformat(timespec="seconds"), "doc": doc}

    # 1. keep the user's work: save unsaved changes first (never revert)
    log["save"] = json.loads(bridge("save_if_modified.jsx", {"doc": doc}, a.timeout)["result"])

    # 2. preflight (read-only)
    if a.only in (None, "preflight") and C.get("preflight", True):
        pj = os.path.join(out_dir, "preflight.json")
        bridge("preflight.jsx", {"doc": doc, "out": pj.replace("\\", "/"), "linksRoot": C.get("linksRoot", ""),
                                 "accentSwatch": C.get("accentSwatch"),
                                 "voidTextPattern": C.get("voidTextPattern")}, a.timeout)
        pm = os.path.join(out_dir, "PREFLIGHT.md")
        cmd = [sys.executable, os.path.join(PY, "preflight_report.py"), pj, pm]
        if C.get("linksRoot"): cmd += ["--links-root", C["linksRoot"]]
        if C.get("swatchPrefix"): cmd += ["--swatch-prefix", C["swatchPrefix"]]
        if C.get("accentExpect"): cmd += ["--accent-expect", json.dumps(C["accentExpect"])]
        subprocess.run(cmd, check=False)
        log["preflight"] = pm
        if a.only == "preflight": print(json.dumps(log, indent=1)); return

    # 3. exports: one bridge call per file, old file deleted first (no overwrite dialog)
    written = []
    if a.only in (None, "export", "handover"):
        suffix = {"screen-spreads": "_spreads.pdf", "screen-pages": "_pages.pdf", "print": "_print.pdf"}
        for job in jobs:
            fname = names.get(job, base + suffix.get(job, f"_{job}.pdf"))
            target = os.path.join(out_dir, fname)
            if os.path.exists(target): os.remove(target)
            bridge("save_if_modified.jsx", {"doc": doc}, a.timeout)   # an export can mark the doc modified
            bridge("export_set.jsx", {"doc": doc, "outDir": out_dir.replace("\\", "/"), "jobs": [job],
                                      "names": {job: fname}, "jpegQuality": C.get("jpegQuality", "HIGH")}, a.timeout)
            written.append(target)
        chk = [sys.executable, os.path.join(PY, "pdf_check.py"), *written]
        rc = C.get("renderCheck")
        if rc:
            chk += ["--render", os.path.join(out_dir, names.get(rc["job"], base + suffix.get(rc["job"], ""))),
                    "--pages", rc.get("pages", "1"), "--outdir", os.path.join(out_dir, "check")]
        p = subprocess.run(chk, capture_output=True, text=True, encoding="utf-8", errors="replace")
        log["exports"] = written; log["pdf_check"] = p.stdout[-4000:]
        if a.only == "export": print(json.dumps(log, indent=1)); return

    # 4. handover (opt-in): package + IDML + PDFs + docs + LEEME + manifest + zip
    H = C.get("handover", {})
    if H.get("enabled") or a.only == "handover":
        hd = H["dir"]; os.makedirs(hd, exist_ok=True)
        pdf_dir = os.path.join(hd, "01_PDF"); os.makedirs(pdf_dir, exist_ok=True)
        for w in written: shutil.copy2(w, pdf_dir)
        bridge("package_doc.jsx", {"doc": doc, "to": os.path.join(hd, "02_InDesign").replace("\\", "/"),
                                   "newName": H.get("packageName", base)}, max(a.timeout, 900))
        dd = os.path.join(hd, "03_Docs"); os.makedirs(dd, exist_ok=True)
        for src in H.get("docs", []):
            (shutil.copytree(src, os.path.join(dd, os.path.basename(src)), dirs_exist_ok=True)
             if os.path.isdir(src) else shutil.copy2(src, dd))
        if H.get("readme"): shutil.copy2(H["readme"], hd)
        subprocess.run([sys.executable, os.path.join(PY, "make_manifest.py"), hd], check=False)
        z = hd.rstrip("\\/") + ".zip"
        if os.path.exists(z): os.remove(z)
        with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
            for root, _, files in os.walk(hd):
                for fn in files:
                    fp = os.path.join(root, fn); zf.write(fp, os.path.relpath(fp, os.path.dirname(hd)))
        ok = zipfile.ZipFile(z).testzip() is None
        digest = sha256(z); open(z + ".sha256", "w").write(f"{digest}  {os.path.basename(z)}\n")
        log["handover"] = {"dir": hd, "zip": z, "zip_ok": ok, "sha256": digest}
        print("NOTE: open 02_InDesign/<package>.indd read-only and confirm 0 missing fonts/links "
              "(per-user fonts such as Inter must be copied into Document fonts by hand; see references/lessons.md).")
    log["finished"] = datetime.datetime.now().isoformat(timespec="seconds")
    print(json.dumps(log, indent=1))


if __name__ == "__main__":
    main()
