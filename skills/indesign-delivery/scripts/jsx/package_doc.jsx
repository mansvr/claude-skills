// package_doc.jsx - InDesign Package of a NAMED, SAVED document into a folder (fonts, links, report, IDML), then rename the packaged
// .indd/.idml. ARGS: {doc, to: "folder", newName: "MyProject_FINAL"}. The working document itself is not changed.
var d = app.documents.itemByName(ARGS.doc);
if (!d.isValid) throw Error('doc not open: ' + ARGS.doc);
if (d.modified) throw Error('save the document first');
app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
var to = Folder(ARGS.to); if (!to.exists) to.create();
// packageForPrint(to, copyingFonts, copyingLinkedGraphics, copyingProfiles, updatingGraphics, includingHiddenLayers,
//                 ignorePreflightErrors, creatingReport, includeIdml, includePdf, pdfStyle, useDocHyphenationExceptionsOnly, versionComments, forceSave)
var ok = d.packageForPrint(to, true, true, false, true, false, true, true, true, false, '', true, ARGS.versionComment || 'Handover', false);
var out = ['package returned ' + ok], base = d.name.replace(/\.indd$/, '');
var pairs = [['.indd', '.indd'], ['.idml', '.idml']];
for (var i = 0; i < pairs.length; i++) {
  var f = File(ARGS.to + '/' + base + pairs[i][0]);
  if (f.exists) { var target = File(ARGS.to + '/' + ARGS.newName + pairs[i][1]); if (target.exists) target.remove(); f.rename(ARGS.newName + pairs[i][1]); out.push('renamed ' + base + pairs[i][0] + ' -> ' + ARGS.newName + pairs[i][1]); }
  else out.push('not found: ' + f.fsName);
}
var ls = to.getFiles(); for (i = 0; i < ls.length; i++) out.push('  ' + decodeURI(ls[i].name) + (ls[i] instanceof Folder ? '/ (' + ls[i].getFiles().length + ' files)' : ' ' + Math.round(ls[i].length / 1024) + ' KB'));
return out.join('\n');
