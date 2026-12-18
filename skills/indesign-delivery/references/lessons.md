# Why the steps are shaped this way (learned delivering a 24-page architecture brochure, Nov 2026)

- **InDesign froze during an export.** A hidden dialog (most likely "file exists") blocked the COM call; the process sat at 0 % CPU and "Not responding". The fixes, all built in:
  - delete the old file before writing
  - `NEVER_INTERACT` (set by the bridge)
  - one export per bridge call, with a timeout
  - on a stall, stop and ask the user to dismiss the dialog; never kill InDesign.
- **The user edits the same document in parallel.** Saving first keeps their work, and an export can itself mark the document modified, so the runner saves before each export. Never revert, never restore a whole-document snapshot.
- **Target by name.** `activeDocument` is whatever the user clicked last.
- **Save As fails over COM** (`doc.save(File)` throws a null reference). Use `saveACopy` + `app.open` when a copy is needed.
- **Nested `powershell -File` strips JSON quotes** from inline arguments. The runner passes arguments as a file (`-ArgsFile`).
- **Per-user fonts can't be packaged.** InDesign reports them as "Incomplete". Copy the OFL font files into the package's `Document fonts`, then reopen the packaged .indd read-only to confirm 0 missing fonts and links.
- **Small QR codes** (~14 mm) decode in print but are marginal on a phone screen. `pdf_check` decodes from a page render; report a QR that only decodes when cropped.
- **Re-export after any change** made in InDesign, even small ones (the user fixed a page-2 artifact after the first export).
- **The preflight is read-only.** Report problems; don't fix them inside the check. Fixes are a layout task.
