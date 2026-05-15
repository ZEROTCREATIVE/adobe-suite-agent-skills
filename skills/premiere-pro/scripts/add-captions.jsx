#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        // Import SRT file as captions
        if (args.srtPath) {
            var srtFile = new File(args.srtPath);
            if (!srtFile.exists) {
                writeResult({ error: "SRT file not found: " + args.srtPath });
                return;
            }

            // Import the SRT file into the project
            var success = app.project.importFiles(
                [args.srtPath],
                true,
                app.project.rootItem,
                false
            );

            if (success) {
                // Find the imported caption item
                var captionItem = null;
                for (var i = app.project.rootItem.children.numItems - 1; i >= 0; i--) {
                    var child = app.project.rootItem.children[i];
                    if (child.name.indexOf(".srt") !== -1) {
                        captionItem = child;
                        break;
                    }
                }

                if (captionItem) {
                    // Add to the caption track
                    var trackIndex = args.captionTrack || 0;
                    var time = new Time();
                    time.ticks = "0";

                    try {
                        seq.overwriteClip(captionItem, time, 0, 0);
                        writeResult({
                            success: true,
                            message: "Imported SRT captions to sequence",
                            srtPath: args.srtPath
                        });
                    } catch (e) {
                        writeResult({
                            success: true,
                            message: "Imported SRT file to project. Drag it to the caption track manually if auto-placement failed.",
                            note: e.toString()
                        });
                    }
                } else {
                    writeResult({
                        success: true,
                        message: "Imported SRT file to project. Add it to the sequence manually.",
                        srtPath: args.srtPath
                    });
                }
            } else {
                writeResult({ error: "Failed to import SRT file" });
            }
        }

        // Generate captions from speech (Premiere Pro 2025+ auto-transcription)
        else if (args.autoTranscribe) {
            writeResult({
                success: false,
                message: "Auto-transcription must be triggered from Premiere Pro UI: Window > Text > Transcribe Sequence",
                note: "The ExtendScript API does not expose the auto-transcription feature directly"
            });
        }

        else {
            writeResult({
                error: "Provide args.srtPath to import SRT captions, or args.autoTranscribe for info on auto-transcription"
            });
        }
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
