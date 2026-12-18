// save_if_modified.jsx - save the user's unsaved changes in a NAMED document (never revert them). ARGS: {doc}
var d = app.documents.itemByName(ARGS.doc);
if (!d.isValid) throw Error('doc not open: ' + ARGS.doc + ' (open it in InDesign first)');
var was = d.modified;
if (was) d.save();
return JSON_stringify({ doc: d.name, path: d.fullName.fsName, hadUnsaved: was, saved: was });
