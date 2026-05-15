#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var name = args.name || "New Bin";

        var parentItem = app.project.rootItem;
        if (args.parentBin) {
            var found = findProjectItemByName(args.parentBin);
            if (found && found.type === 2) {
                parentItem = found;
            } else {
                writeResult({ error: "Parent bin not found: " + args.parentBin });
                return;
            }
        }

        var newBin = parentItem.createBin(name);

        writeResult({
            success: true,
            message: "Created bin: " + name,
            bin: name,
            parent: args.parentBin || "root"
        });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
