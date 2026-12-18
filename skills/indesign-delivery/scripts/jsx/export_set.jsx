// export_set.jsx - export the brochure PDFs from a NAMED, SAVED document. Presets are defined here in code (temporary presets
// created, used and removed), so the run does not depend on the user's preset list. No layout changes; nothing is saved.
// ARGS: {doc, outDir, jobs: ["screen-spreads","screen-pages","print"], baseName?: "Project_Doc", jpegQuality?: "HIGH"|"MEDIUM"|"LOW", names?: {job: "file.pdf"}}
// Default file names: <baseName>_spreads.pdf / _pages.pdf / _print.pdf. Legacy job names whatsapp / whatsapp-spreads still work.
var d = app.documents.itemByName(ARGS.doc);
if (!d.isValid) throw Error('doc not open: ' + ARGS.doc);
if (d.modified) throw Error('document has unsaved changes: save first (export must come from the saved state)');
var out = [];
function set(p, k, v) { try { p[k] = v; return true; } catch (e) { out.push('  WARN could not set ' + k + ': ' + e); return false; } }
var JOBS = {
  'print': { file: '_print.pdf', props: function (p) {
    // PDF/X-4:2010 if this InDesign knows it, else PDF/X-4:2008 (same output-intent rules)
    if (!set(p, 'standardsCompliance', PDFXStandards.PDFX42010_STANDARD)) set(p, 'standardsCompliance', PDFXStandards.PDFX4_2008_STANDARD);
    set(p, 'acrobatCompatibility', AcrobatCompatibility.ACROBAT_7);
    set(p, 'exportReaderSpreads', false);
    set(p, 'useDocumentBleedWithPDF', true);
    set(p, 'cropMarks', true); set(p, 'bleedMarks', true); set(p, 'registrationMarks', false); set(p, 'colorBars', false); set(p, 'pageInformationMarks', false);
    set(p, 'pageMarksOffset', '3mm');
    set(p, 'pdfColorSpace', PDFColorSpace.REPURPOSE_CMYK);                 // Convert to Destination (Preserve Numbers)
    set(p, 'pdfDestinationProfile', 'Coated FOGRA39 (ISO 12647-2:2004)');
    set(p, 'pdfXProfile', 'Coated FOGRA39 (ISO 12647-2:2004)');             // output intent
    set(p, 'colorBitmapSampling', Sampling.BICUBIC_DOWNSAMPLE); set(p, 'colorBitmapSamplingDPI', 300); set(p, 'thresholdToCompressColor', 450);
    set(p, 'grayscaleBitmapSampling', Sampling.BICUBIC_DOWNSAMPLE); set(p, 'grayscaleBitmapSamplingDPI', 300); set(p, 'thresholdToCompressGray', 450);
    set(p, 'colorBitmapCompression', BitmapCompression.AUTO_COMPRESSION); set(p, 'colorBitmapQuality', CompressionQuality.MAXIMUM);
    set(p, 'grayscaleBitmapCompression', BitmapCompression.AUTO_COMPRESSION); set(p, 'grayscaleBitmapQuality', CompressionQuality.MAXIMUM);
    set(p, 'monochromeBitmapCompression', MonoBitmapCompression.CCIT4);
    set(p, 'subsetFontsBelow', 100);
    set(p, 'exportNonprintingObjects', false); set(p, 'exportLayers', false); set(p, 'includeSlugWithPDF', false);
    
  } },
  'screen-pages': { file: '_pages.pdf', spreads: false },
  'screen-spreads': { file: '_spreads.pdf', spreads: true }
};
function screen(spreads) { return function (p) {
  set(p, 'standardsCompliance', PDFXStandards.NONE);
  set(p, 'acrobatCompatibility', AcrobatCompatibility.ACROBAT_7);
  set(p, 'exportReaderSpreads', spreads);
  set(p, 'useDocumentBleedWithPDF', false); set(p, 'pageMarksOffset', '0mm');
  set(p, 'bleedTop', 0); set(p, 'bleedBottom', 0); set(p, 'bleedInside', 0); set(p, 'bleedOutside', 0);
  set(p, 'cropMarks', false); set(p, 'bleedMarks', false); set(p, 'registrationMarks', false); set(p, 'colorBars', false); set(p, 'pageInformationMarks', false);
  set(p, 'pdfColorSpace', PDFColorSpace.RGB);                             // Convert to Destination
  set(p, 'pdfDestinationProfile', 'sRGB IEC61966-2.1');
  set(p, 'colorBitmapSampling', Sampling.BICUBIC_DOWNSAMPLE); set(p, 'colorBitmapSamplingDPI', 150); set(p, 'thresholdToCompressColor', 225);
  set(p, 'grayscaleBitmapSampling', Sampling.BICUBIC_DOWNSAMPLE); set(p, 'grayscaleBitmapSamplingDPI', 150); set(p, 'thresholdToCompressGray', 225);
  var q = CompressionQuality[ARGS.jpegQuality || 'HIGH'];
  set(p, 'colorBitmapCompression', BitmapCompression.JPEG); set(p, 'colorBitmapQuality', q);
  set(p, 'grayscaleBitmapCompression', BitmapCompression.JPEG); set(p, 'grayscaleBitmapQuality', q);
  set(p, 'subsetFontsBelow', 100);
  set(p, 'exportNonprintingObjects', false); set(p, 'exportLayers', false); set(p, 'includeSlugWithPDF', false);
  set(p, 'pdfMagnification', PdfMagnificationOptions.FIT_PAGE);
  set(p, 'pdfPageLayout', spreads ? PageLayoutOptions.TWO_UP_COVER_PAGE : PageLayoutOptions.SINGLE_PAGE);
  
}; }
JOBS['screen-pages'].props = screen(false); JOBS['screen-spreads'].props = screen(true);
JOBS['whatsapp'] = JOBS['screen-pages']; JOBS['whatsapp-spreads'] = JOBS['screen-spreads'];   // legacy names
var BASE = ARGS.baseName || d.name.replace(/\.indd$/i, '');

var od = Folder(ARGS.outDir); if (!od.exists) od.create();
var oldRange = app.pdfExportPreferences.pageRange;
for (var j = 0; j < ARGS.jobs.length; j++) {
  var J = JOBS[ARGS.jobs[j]]; if (!J) { out.push('unknown job ' + ARGS.jobs[j]); continue; }
  var name = 'tmp delivery ' + ARGS.jobs[j], old = app.pdfExportPresets.itemByName(name); if (old.isValid) old.remove();
  var p = app.pdfExportPresets.add({ name: name });
  out.push(ARGS.jobs[j] + ':'); J.props(p);
  app.pdfExportPreferences.pageRange = PageRange.ALL_PAGES;
  var f = File(ARGS.outDir + '/' + ((ARGS.names && ARGS.names[ARGS.jobs[j]]) || (BASE + J.file)));   // names: optional per-job file name
  d.exportFile(ExportFormat.PDF_TYPE, f, false, p);
  out.push('  wrote ' + f.fsName + ' (' + Math.round(f.length / 1024) + ' KB) | standard ' + p.standardsCompliance + ' | colour ' + p.pdfColorSpace + ' -> ' + p.pdfDestinationProfile);
  p.remove();
}
app.pdfExportPreferences.pageRange = oldRange;
out.push('document modified after export: ' + d.modified);
return out.join('\n');
