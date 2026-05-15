#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();

        if (!args.files || args.files.length === 0) {
            writeResult({ error: "No files specified. Provide args.files as an array of absolute paths." });
            return;
        }

        // Find or create target bin
        var targetBin = app.project.rootItem;
        if (args.binName) {
            var existingBin = null;
            for (var i = 0; i < app.project.rootItem.children.numItems; i++) {
                var child = app.project.rootItem.children[i];
                if (child.type === 2 && child.name === args.binName) {
                    existingBin = child;
                    break;
                }
            }
            if (existingBin) {
                targetBin = existingBin;
            } else {
                targetBin = app.project.rootItem.createBin(args.binName);
            }
        }

        var imported = [];
        var failed = [];

        for (var i = 0; i < args.files.length; i++) {
            var filePath = args.files[i];
            var f = new File(filePath);
            if (!f.exists) {
                failed.push({ path: filePath, error: "File not found" });
                continue;
            }

            try {
                var success = app.project.importFiles(
                    [filePath],
                    true,  // suppress UI
                    targetBin,
                    false  // import as numbered stills
                );

                if (success) {
                    imported.push(filePath);
                } else {
                    failed.push({ path: filePath, error: "Import returned false" });
                }
            } catch (e) {
                failed.push({ path: filePath, error: e.toString() });
            }
        }

        writeResult({
            success: true,
            message: "Imported " + imported.length + " of " + args.files.length + " files",
            imported: imported,
            failed: failed,
            targetBin: args.binName || "root"
        });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
