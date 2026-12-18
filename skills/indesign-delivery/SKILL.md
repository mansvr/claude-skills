---
name: indesign-delivery
description: Deliver an Adobe InDesign document: save the user's edits, run a read-only preflight, export screen PDFs (spreads and single pages; print PDF/X-4 on request), verify them (pages, boxes, sizes, QR codes), and optionally build a handover package (InDesign Package + IDML + docs + manifest with sha256 + zip). Use this whenever the user asks to export, re-export, "make the PDF", "the WhatsApp version", "final PDFs", preflight a document, package it, or prepare an entrega/handover of a brochure or any InDesign file on this Windows machine, even if they don't name the skill.
---

# InDesign delivery

Turns an open InDesign document into checked deliverables without touching its layout. Everything runs through a COM + ExtendScript bridge (`scripts/id_run.ps1`), one step per call, so a stuck InDesign can be detected instead of hanging the session.

## When this applies
- The document is open in InDesign 2026 on this Windows machine (COM ProgID `InDesign.Application.2026`).
- The user wants files out of it: screen PDFs, a print PDF, a preflight report, or a handover folder.
- Layout changes are a different job. If the user asks for a change, do it first (or hand it to the layout workflow), then deliver.

## Steps
1. **Find or write the project config.** Look for `delivery.json` next to the project's working files. If there's none, copy `assets/delivery.example.json`, fill in `doc` (the document *name* as InDesign shows it), `outDir`, `baseName`, and the jobs the user wants. Keys are explained in `references/config.md`.
   - Default jobs: `screen-spreads` + `screen-pages`. Add `print` only when the user asks for print or a press file.
   - Handover is opt-in (`handover.enabled`), for "entrega", "handover", "package".
2. **Tell the user what will run** in one or two lines (which files, where). Ask only if the doc name or output folder is unclear.
3. **Run:** `python <skill>/scripts/deliver.py <config> [--only preflight|export|handover]`.
   - It saves the user's unsaved edits first. The user often edits the same file in parallel, and their work must never be reverted or lost.
   - Each export deletes the old file first and runs as its own bridge call (see `references/lessons.md` for why).
4. **If it exits with code 2 (STALL):** InDesign is waiting on a hidden dialog. Ask the user to Alt+Tab to InDesign and dismiss it. Never kill InDesign: the title bar `*` means unsaved work. When it responds again (a new process is fine), rerun with `--only export` or `--only handover`.
5. **Read the results and report briefly:** files written with sizes, page counts and page boxes from the `pdf_check` output, QR decode results, the preflight FAIL/WARN headline, and the zip sha256 for a handover. Flag anything that failed instead of hiding it.
6. **For a handover, finish the two manual checks** the script prints. Open the packaged .indd read-only and confirm 0 missing fonts and links; copy per-user fonts (e.g. Inter) into `Document fonts` if InDesign marked them "Incomplete". Then rebuild the manifest and zip by rerunning `--only handover`.

## Driving the bridge by hand
For a one-off check, run `& <skill>/scripts/id_run.ps1 -Script <file.jsx> -ArgsFile <args.json>` from PowerShell in-session.
- The JSX body may `return` a value; output is one JSON line `{ok, result, error, ms}`.
- Target documents by name (`app.documents.itemByName`), never `activeDocument`.
- `doc.save(File)` (Save As) fails over COM. Use `saveACopy` + `app.open`.

## Files
- `scripts/deliver.py`: the runner (config → save → preflight → exports → checks → handover).
- `scripts/id_run.ps1`, `scripts/lib.jsxinc`: the bridge.
- `scripts/jsx/`:
  - `save_if_modified.jsx`
  - `preflight.jsx` (read-only dump for the report)
  - `export_set.jsx` (presets built in code: screen-spreads, screen-pages, print PDF/X-4 FOGRA39)
  - `package_doc.jsx`
  - `capture.jsx` (spread PNGs for a visual check)
- `scripts/py/`:
  - `preflight_report.py`
  - `pdf_check.py` (boxes, sizes, phone-width renders, QR decode)
  - `make_manifest.py` (sha256 + role per file)
- `references/config.md`: config keys. `references/lessons.md`: the failure modes this skill is built around.
