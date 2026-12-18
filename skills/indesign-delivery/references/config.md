# delivery.json keys

```json
{
  "doc": "MyProject_Brochure.indd",
  "outDir": "C:/path/to/project/exports/pdf",
  "baseName": "MyProject_Brochure",
  "jobs": ["screen-spreads", "screen-pages"],
  "names": { "screen-spreads": "MyProject_Brochure_FINAL.pdf" },
  "jpegQuality": "HIGH",
  "preflight": true,
  "linksRoot": "C:/path/to/project/links",
  "accentSwatch": "Brand-Accent",
  "accentExpect": { "4": 1, "5": 1 },
  "swatchPrefix": "Brand-",
  "voidTextPattern": "lorem|TEXT to be added",
  "renderCheck": { "job": "screen-pages", "pages": "1,23,24" },
  "handover": {
    "enabled": false,
    "dir": "C:/path/to/project/handoff/MyProject_ENTREGA_YYYY-MM-DD",
    "packageName": "MyProject_Brochure_FINAL",
    "docs": ["C:/path/to/project/README.md", "C:/path/to/project/docs"],
    "readme": "C:/path/to/project/handoff/LEEME.md"
  }
}
```

| Key | Meaning | Default |
|---|---|---|
| `doc` | Document name exactly as InDesign shows it (must be open) | required |
| `outDir` | Folder for PDFs and reports | required |
| `baseName` | Prefix for default file names (`<base>_spreads.pdf`, `_pages.pdf`, `_print.pdf`) | doc name |
| `jobs` | Any of `screen-spreads`, `screen-pages`, `print` (legacy `whatsapp`, `whatsapp-spreads` also work) | spreads + pages |
| `names` | Per-job file name override | — |
| `jpegQuality` | Screen JPEG quality `HIGH` / `MEDIUM` / `LOW`; step down only if a WhatsApp file exceeds ~10 MB | `HIGH` |
| `preflight` | Run the read-only preflight first | `true` |
| `linksRoot` | Folder all links should live in (flags links outside it) | — |
| `accentSwatch` | Swatch counted per spread (an "accent used sparingly" check) | none (check skipped) |
| `accentExpect` | Spread number → expected count of accent items; spreads not listed expect 0. Without it the counts are only reported | — |
| `swatchPrefix` | Brand swatches start with this; other swatches on items are flagged | — |
| `voidTextPattern` | Regex for leftover placeholder text (flagged as FAIL) | `lorem\|TEXT to be added` |
| `renderCheck` | Render these pages of one job at 1080 px and decode QR codes | — |
| `handover.*` | Opt-in package: `01_PDF`, `02_InDesign` (Package + IDML), `03_Docs`, readme, `MANIFIESTO`, zip + `.sha256` | disabled |

Presets (built in code, not from the user's preset list):
- **Screen:** sRGB IEC61966-2.1, 150 ppi bicubic, JPEG, no bleed or marks, fit page. Spreads use a two-up cover layout.
- **Print:** PDF/X-4 (2010 if available), Coated FOGRA39 (preserve numbers), 300 ppi, 5 mm document bleed, crop and bleed marks at 3 mm.
