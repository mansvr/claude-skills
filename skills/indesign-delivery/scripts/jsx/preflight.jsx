// preflight.jsx - READ-ONLY preflight of a named document. ARGS: {doc, out: "path.json", linksRoot: "<project>/links", accentSwatch?: "Brand-Accent"}
// Writes a JSON dump for tools/preflight_report.py. Changes nothing in the document: no view-preference or zero-point
// changes (coordinates are converted from each item's parent page bounds to mm), no save. The InDesign preflight process
// it adds is removed again.
var d = app.documents.itemByName(ARGS.doc);
if (!d.isValid) throw Error('doc not open: ' + ARGS.doc);
var R = { doc: d.name, path: d.filePath.fsName, modifiedAtStart: d.modified, pages: d.pages.length, spreads: [] };
function r2(v) { return Math.round(v * 100) / 100; }
function safe(f, dflt) { try { return f(); } catch (e) { return dflt; } }
function sw(c) { return safe(function () { return c.name; }, ''); }

// ---- 1. InDesign preflight, [Basic] profile ----
R.preflight = safe(function () {
  var prof = null; for (var pi = 0; pi < app.preflightProfiles.length; pi++) if (app.preflightProfiles[pi].name === '[Basic]') prof = app.preflightProfiles[pi];   // itemByName fails on bracketed names
  var pp = app.preflightProcesses.add(d, prof); pp.waitForProcess();
  var agg = pp.aggregatedResults; pp.remove();
  return { profile: '[Basic]', results: agg };
}, { error: 'preflight process failed' });

// ---- 2. fonts ----
R.fonts = [];
for (var i = 0; i < d.fonts.length; i++) { var f = d.fonts[i]; R.fonts.push({ name: f.name, status: String(f.status), installed: f.status === FontStatus.INSTALLED }); }
R.docFontsFolder = Folder(d.filePath.fsName + '/Document fonts').exists;

// ---- 3. links ----
R.links = [];
for (i = 0; i < d.links.length; i++) {
  var L = d.links[i];
  R.links.push({ name: L.name, path: L.filePath, status: String(L.status), normal: L.status === LinkStatus.NORMAL, embedded: L.status === LinkStatus.LINK_EMBEDDED,
    page: safe(function () { return L.parent.parentPage.name; }, 'pasteboard/master'), frame: safe(function () { return L.parent.parent.name; }, '') });
}

// ---- per page / spread items ----
var accentName = ARGS.accentSwatch || '';   // project accent swatch (one-accent rule check); empty = skip
var voidRe = new RegExp(ARGS.voidTextPattern || 'lorem|TEXT to be added', 'i');   // leftover placeholder text
for (var s = 0; s < d.spreads.length; s++) {
  var sp = d.spreads[s], S = { index: s + 1, pages: [], items: [], text: [], accent: [], m2: 0, voidText: [] };
  for (var p = 0; p < sp.pages.length; p++) S.pages.push({ name: sp.pages[p].name, side: String(sp.pages[p].side), master: safe(function () { return sp.pages[p].appliedMaster.name; }, '[None]') });
  var all = sp.allPageItems;
  for (i = 0; i < all.length; i++) {
    var x = all[i], t = x.constructor.name;
    if (t === 'Image' || t === 'PDF' || t === 'EPS' || t === 'ImportedPage') continue;
    var pg = safe(function () { return x.parentPage; }, null), pgIdx = -1, box = null;
    if (pg) {
      for (p = 0; p < sp.pages.length; p++) if (sp.pages[p].id === pg.id) pgIdx = p;
      var pb = pg.bounds, f2 = 210 / (pb[3] - pb[1]), gb = x.geometricBounds;
      box = [r2((gb[1] - pb[1]) * f2 + pgIdx * 210), r2((gb[0] - pb[0]) * f2), r2((gb[3] - pb[1]) * f2 + pgIdx * 210), r2((gb[2] - pb[0]) * f2)];
    }
    var e = { id: x.id, type: t, name: x.name, page: pg ? pg.name : 'pasteboard', box: box, visible: x.visible,
      layer: safe(function () { return x.itemLayer.name; }, ''), layerPrintable: safe(function () { return x.itemLayer.printable; }, true),
      fill: sw(safe(function () { return x.fillColor; }, null)), stroke: sw(safe(function () { return x.strokeColor; }, null)),
      strokeWeight: safe(function () { return x.strokeWeight; }, 0), group: safe(function () { return x.parent.constructor.name === 'Group'; }, false) };
    if (t === 'Rectangle' || t === 'Polygon' || t === 'Oval') {
      var g = safe(function () { return x.graphics.length ? x.graphics[0] : null; }, null);
      if (g) {
        e.graphic = { link: safe(function () { return g.itemLink.name; }, 'EMBEDDED/none'), ppi: safe(function () { return g.effectivePpi; }, null),
          space: safe(function () { return g.space; }, ''), blend: safe(function () { return String(x.transparencySettings.blendingSettings.blendMode); }, '') };
      } else if (t === 'Rectangle') {
        e.empty = (e.fill === 'None' || e.fill === '') && (e.stroke === 'None' || e.stroke === '' || e.strokeWeight === 0) && !safe(function () { return x.pageItems.length; }, 0);
      }
    }
    if (e.fill === accentName || e.stroke === accentName) S.accent.push(x.name || (t + ' ' + x.id));
    if (t === 'TextFrame') {
      var txt = safe(function () { return x.contents; }, ''); if (typeof txt !== 'string') txt = '';
      e.text = txt.substr(0, 80); e.overset = x.overflows;
      var paras = x.paragraphs, ps = [], hy = [], ov = 0, acc = false;
      for (var q = 0; q < paras.length; q++) {
        var P2 = paras[q], st = safe(function () { return P2.appliedParagraphStyle.name; }, '');
        ps.push(st); if (safe(function () { return P2.hyphenation; }, false)) hy.push(st);
        if (safe(function () { return P2.styleOverridden; }, false)) ov++;
        if (sw(safe(function () { return P2.fillColor; }, null)) === accentName) acc = true;
      }
      var cs = x.parentStory.textStyleRanges; for (q = 0; q < cs.length; q++) if (sw(safe(function () { return cs[q].fillColor; }, null)) === accentName) acc = true;
      if (acc) S.accent.push((x.name || 'text ' + x.id) + ' (text)');
      e.styles = ps; e.hyphenOn = hy; e.overrides = ov;
      S.m2 += (txt.match(/\u2014 m\u00B2/g) || []).length;
      if (voidRe.test(txt)) S.voidText.push((x.name || x.id) + ': ' + txt.substr(0, 50));
    }
    S.items.push(e);
  }
  R.spreads.push(S);
}

// ---- 9/10. styles, swatches ----
var usedP = {}, usedC = {};
for (i = 0; i < d.stories.length; i++) { var rs = d.stories[i].textStyleRanges;
  for (var k = 0; k < rs.length; k++) { usedP[safe(function () { return rs[k].appliedParagraphStyle.name; }, '')] = 1; usedC[safe(function () { return rs[k].appliedCharacterStyle.name; }, '')] = 1; } }
var allP = d.allParagraphStyles, allC = d.allCharacterStyles, unP = [], unC = [];
for (i = 0; i < allP.length; i++) if (!usedP[allP[i].name] && allP[i].name.charAt(0) !== '[') unP.push(allP[i].name);
for (i = 0; i < allC.length; i++) if (!usedC[allC[i].name] && allC[i].name.charAt(0) !== '[') unC.push(allC[i].name);
R.unusedParagraphStyles = unP; R.unusedCharacterStyles = unC;
R.unusedSwatches = safe(function () { var u = d.unusedSwatches, a = []; for (var j = 0; j < u.length; j++) a.push(u[j].name); return a; }, []);
R.swatches = safe(function () { return d.swatches.everyItem().name; }, []);
// ---- 11. folios on masters ----
R.masters = [];
for (i = 0; i < d.masterSpreads.length; i++) { var ms = d.masterSpreads[i], it = [];
  for (k = 0; k < ms.textFrames.length; k++) it.push(ms.textFrames[k].name);
  R.masters.push({ name: ms.name, textFrames: it }); }
R.layers = safe(function () { var a = []; for (var j = 0; j < d.layers.length; j++) a.push({ name: d.layers[j].name, printable: d.layers[j].printable, visible: d.layers[j].visible }); return a; }, []);
R.modifiedAtEnd = d.modified;
var fo = File(ARGS.out); fo.encoding = 'UTF-8'; fo.open('w'); fo.write(JSON_stringify(R)); fo.close();
return 'ok ' + ARGS.out + ' | modified start/end ' + R.modifiedAtStart + '/' + R.modifiedAtEnd;
