#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();

        var name = args.name || "New Sequence";

        // Create sequence from a preset or from a clip
        if (args.fromClip) {
            // Create sequence matching clip settings
            var clipItem = findProjectItemByName(args.fromClip);
            if (!clipItem) {
                writeResult({ error: "Clip not found: " + args.fromClip });
                return;
            }
            app.project.createNewSequenceFromClips(name, [clipItem]);
        } else {
            // Create empty sequence with specified or default settings
            var presetPath = args.presetPath || "";

            if (presetPath) {
                app.project.importSequences(presetPath);
            } else {
                // Use the new sequence API
                app.project.createNewSequence(name, "ppro-assistant-seq");
            }
        }

        // Find the newly created sequence
        var newSeq = null;
        for (var i = 0; i < app.project.sequences.numSequences; i++) {
            var seq = app.project.sequences[i];
            if (seq.name === name) {
                newSeq = seq;
                break;
            }
        }

        if (newSeq) {
            // Set as active sequence
            app.project.activeSequence = newSeq;

            writeResult({
                success: true,
                message: "Created sequence: " + name,
                sequence: {
                    name: newSeq.name,
                    sequenceID: newSeq.sequenceID,
                    frameSizeHorizontal: newSeq.frameSizeHorizontal,
                    frameSizeVertical: newSeq.frameSizeVertical,
                    videoTracks: newSeq.videoTracks.numTracks,
                    audioTracks: newSeq.audioTracks.numTracks
                }
            });
        } else {
            writeResult({
                success: true,
                message: "Sequence creation requested: " + name,
                note: "Sequence may have been created with a different name"
            });
        }
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
