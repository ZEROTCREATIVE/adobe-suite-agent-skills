#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        // Premiere Pro's ExtendScript API for transitions is limited.
        // The primary approach is via QE DOM (Quality Engineering DOM) which
        // provides deeper access but is not officially documented.

        // Check if qe object is available
        if (typeof qe === "undefined") {
            try {
                app.enableQE();
            } catch (e) {
                writeResult({
                    error: "QE DOM not available. Transitions require the QE DOM. Try: app.enableQE()",
                    note: "Some Premiere Pro versions restrict QE access via scripting"
                });
                return;
            }
        }

        var trackIndex = args.videoTrack !== undefined ? args.videoTrack : 0;
        var clipIndex = args.clipIndex !== undefined ? args.clipIndex : 0;
        var transitionType = args.transition || "Cross Dissolve";
        var durationSeconds = args.duration || 1.0;
        var position = args.position || "end"; // "start", "end", "between"

        try {
            var qeSeq = qe.project.getActiveSequence();
            var qeTrack = qeSeq.getVideoTrackAt(trackIndex);
            var qeClip = qeTrack.getItemAt(clipIndex);

            if (!qeClip) {
                writeResult({ error: "QE clip not found at index " + clipIndex + " on V" + (trackIndex + 1) });
                return;
            }

            // Apply default transition
            if (transitionType === "default" || transitionType === "Cross Dissolve") {
                if (position === "start") {
                    qeClip.addTransition(qe.project.getVideoTransitionByName("Cross Dissolve"), false, durationSeconds.toString());
                } else if (position === "between" && args.nextClipIndex !== undefined) {
                    qeClip.addTransition(qe.project.getVideoTransitionByName("Cross Dissolve"), true, durationSeconds.toString());
                } else {
                    // Default: end of clip
                    qeClip.addTransition(qe.project.getVideoTransitionByName("Cross Dissolve"), true, durationSeconds.toString());
                }
            } else {
                // Try to find the named transition
                var trans = qe.project.getVideoTransitionByName(transitionType);
                if (trans) {
                    qeClip.addTransition(trans, position !== "start", durationSeconds.toString());
                } else {
                    writeResult({ error: "Transition not found: " + transitionType });
                    return;
                }
            }

            writeResult({
                success: true,
                message: "Applied " + transitionType + " (" + durationSeconds + "s) to clip " + clipIndex + " on V" + (trackIndex + 1),
                transition: transitionType,
                duration: durationSeconds,
                position: position
            });
        } catch (e) {
            writeResult({
                error: "Failed to apply transition: " + e.toString(),
                note: "QE DOM transition methods may vary by Premiere Pro version"
            });
        }
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
