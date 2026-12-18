// capture.jsx - studio-loop capture (our equivalent of indesign_capture_active_page)
// Exports spreads of a NAMED document (never activeDocument) as PNG at review resolution.
// ARGS: {doc: "name.indd", dir: "out folder", dpi: 144, spreads: [1,4] (1-based; omit = all), tag: "R1"}
// Returns JSON list of written PNG paths. Captures the in-memory state, including unsaved edits.
var d = app.documents.itemByName(ARGS.doc);
if (!d.isValid) throw Error('doc not open: ' + ARGS.doc);
var dir = Folder(ARGS.dir); if (!dir.exists) dir.create();
var P = app.pngExportPreferences;
P.pngExportRange = PNGExportRangeEnum.EXPORT_RANGE;
P.exportResolution = ARGS.dpi || 144;
P.antiAlias = true; P.transparentBackground = false; P.exportingSpread = true;
try { P.useDocumentBleeds = false; } catch (e) {}
var list = ARGS.spreads; if (!list) { list = []; for (var s = 1; s <= d.spreads.length; s++) list.push(s); }
var tag = ARGS.tag ? ARGS.tag + '_' : '';
var out = [];
for (var i = 0; i < list.length; i++) {
  var sp = d.spreads[list[i] - 1];
  P.pageString = sp.pages[0].name;
  var path = ARGS.dir + '/' + tag + 's' + ('0' + list[i]).slice(-2) + '.png';
  d.exportFile(ExportFormat.PNG_FORMAT, File(path), false);
  out.push(path);
}
return JSON_stringify(out);
