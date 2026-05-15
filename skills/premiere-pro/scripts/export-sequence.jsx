#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq;

        if (args.sequenceName) {
            seq = getSequenceByName(args.sequenceName);
            if (!seq) {
                writeResult({ error: "Sequence not found: " + args.sequenceName });
                return;
            }
        } else {
            seq = getActiveSequence();
            if (!seq) return;
        }

        var outputPath = args.outputPath;
        if (!outputPath) {
            writeResult({ error: "Provide args.outputPath (full path including filename and extension)" });
            return;
        }

        // Determine preset path
        var presetPath = args.presetPath || "";

        // Use Adobe Media Encoder if available
        if (args.useAME !== false) {
            try {
                var encoder = app.encoder;
                if (encoder) {
                    if (presetPath) {
                        encoder.encodeSequence(
                            seq,
                            outputPath,
                            presetPath,
                            0,  // workAreaType: 0 = entire sequence
                            1   // removeOnComplete: 1 = remove from queue when done
                        );
                    } else {
                        // Use match source preset
                        encoder.encodeSequence(
                            seq,
                            outputPath,
                            encoder.ENCODE_ENTIRE,
                            0,
                            1
                        );
                    }

                    encoder.startBatch();

                    writeResult({
                        success: true,
                        message: "Queued export to Adobe Media Encoder",
                        outputPath: outputPath,
                        sequence: seq.name,
                        note: "AME will encode in the background"
                    });
                    return;
                }
            } catch (e) {
                appendLog("AME encode failed, trying direct export: " + e.toString());
            }
        }

        // Fallback: direct export via Premiere Pro
        try {
            if (presetPath) {
                seq.exportAsMediaDirect(
                    outputPath,
                    presetPath,
                    0   // workAreaType: 0 = entire sequence
                );
            } else {
                writeResult({
                    error: "Direct export requires a preset path. Provide args.presetPath or use AME (args.useAME: true)",
                    note: "Common preset locations: /Applications/Adobe Premiere Pro 2025/MediaIO/systempresets/"
                });
                return;
            }

            writeResult({
                success: true,
                message: "Exported sequence directly",
                outputPath: outputPath,
                sequence: seq.name
            });
        } catch (e) {
            writeResult({ error: "Export failed: " + e.toString() });
        }
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
