#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var result = {};

        result.projectName = app.project.name || "Untitled";
        result.projectPath = app.project.path || "";

        // List all sequences
        var sequences = [];
        for (var i = 0; i < app.project.sequences.numSequences; i++) {
            var seq = app.project.sequences[i];
            sequences.push({
                name: seq.name,
                sequenceID: seq.sequenceID,
                frameSizeHorizontal: seq.frameSizeHorizontal,
                frameSizeVertical: seq.frameSizeVertical,
                videoTracks: seq.videoTracks.numTracks,
                audioTracks: seq.audioTracks.numTracks,
                end: ticksToSeconds(seq.end).toFixed(3)
            });
        }
        result.sequences = sequences;

        // Summarize project panel items
        var summary = { bins: 0, video: 0, audio: 0, image: 0, sequence: 0, other: 0 };

        function walkItems(parent) {
            for (var i = 0; i < parent.children.numItems; i++) {
                var child = parent.children[i];
                if (child.type === 2) {
                    summary.bins++;
                    if (child.children && child.children.numItems > 0) {
                        walkItems(child);
                    }
                } else if (child.type === 1) {
                    try {
                        var path = child.getMediaPath();
                        if (!path || path === "") {
                            summary.sequence++;
                        } else {
                            var ext = path.substring(path.lastIndexOf(".")).toLowerCase();
                            if (ext === ".mp4" || ext === ".mov" || ext === ".avi" || ext === ".mkv" || ext === ".mxf" || ext === ".prproj") {
                                summary.video++;
                            } else if (ext === ".wav" || ext === ".mp3" || ext === ".aac" || ext === ".aiff" || ext === ".m4a") {
                                summary.audio++;
                            } else if (ext === ".png" || ext === ".jpg" || ext === ".jpeg" || ext === ".tif" || ext === ".tiff" || ext === ".psd" || ext === ".bmp" || ext === ".gif" || ext === ".svg") {
                                summary.image++;
                            } else {
                                summary.other++;
                            }
                        }
                    } catch (e) {
                        summary.other++;
                    }
                }
            }
        }

        walkItems(app.project.rootItem);
        result.projectItems = summary;

        // Full mode: list all items with paths
        if (args.mode === "full") {
            var items = [];
            function walkItemsFull(parent, parentPath) {
                for (var i = 0; i < parent.children.numItems; i++) {
                    var child = parent.children[i];
                    var itemPath = parentPath ? parentPath + "/" + child.name : child.name;
                    var info = { name: child.name, path: itemPath, type: child.type === 2 ? "bin" : "clip" };
                    try {
                        if (child.type !== 2) {
                            info.mediaPath = child.getMediaPath() || "";
                        }
                    } catch (e) {}
                    items.push(info);
                    if (child.type === 2 && child.children && child.children.numItems > 0) {
                        walkItemsFull(child, itemPath);
                    }
                }
            }
            walkItemsFull(app.project.rootItem, "");
            result.allItems = items;
        }

        // Bin mode: list items in a specific bin
        if (args.mode === "bin" && args.binName) {
            var binItems = [];
            function findBin(parent, name) {
                for (var i = 0; i < parent.children.numItems; i++) {
                    var child = parent.children[i];
                    if (child.type === 2 && child.name === name) return child;
                    if (child.type === 2 && child.children && child.children.numItems > 0) {
                        var found = findBin(child, name);
                        if (found) return found;
                    }
                }
                return null;
            }
            var bin = findBin(app.project.rootItem, args.binName);
            if (bin) {
                for (var i = 0; i < bin.children.numItems; i++) {
                    var child = bin.children[i];
                    var info = { name: child.name, type: child.type === 2 ? "bin" : "clip" };
                    try {
                        if (child.type !== 2) info.mediaPath = child.getMediaPath() || "";
                    } catch (e) {}
                    binItems.push(info);
                }
                result.binContents = binItems;
            } else {
                result.binContents = [];
                result.binError = "Bin not found: " + args.binName;
            }
        }

        writeResult(result);
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
