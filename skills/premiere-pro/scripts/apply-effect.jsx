#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        // Effects in Premiere Pro require QE DOM for programmatic application
        if (typeof qe === "undefined") {
            try {
                app.enableQE();
            } catch (e) {
                writeResult({ error: "QE DOM not available for effect application" });
                return;
            }
        }

        var trackIndex = args.videoTrack !== undefined ? args.videoTrack : 0;
        var clipIndex = args.clipIndex !== undefined ? args.clipIndex : 0;
        var effectName = args.effect;

        if (!effectName) {
            writeResult({ error: "Provide args.effect (the effect display name)" });
            return;
        }

        try {
            var qeSeq = qe.project.getActiveSequence();
            var qeTrack = qeSeq.getVideoTrackAt(trackIndex);
            var qeClip = qeTrack.getItemAt(clipIndex);

            if (!qeClip) {
                writeResult({ error: "QE clip not found at index " + clipIndex });
                return;
            }

            var effect = qe.project.getVideoEffectByName(effectName);
            if (!effect) {
                writeResult({
                    error: "Effect not found: " + effectName,
                    note: "Effect names are case-sensitive and must match the Effects panel name exactly"
                });
                return;
            }

            qeClip.addVideoEffect(effect);

            writeResult({
                success: true,
                message: "Applied '" + effectName + "' to clip " + clipIndex + " on V" + (trackIndex + 1),
                effect: effectName
            });
        } catch (e) {
            writeResult({ error: "Failed to apply effect: " + e.toString() });
        }

        // Set effect parameters if provided
        if (args.params) {
            try {
                var track = seq.videoTracks[trackIndex];
                var clip = track.clips[clipIndex];
                var components = clip.components;

                for (var c = 0; c < components.numItems; c++) {
                    var comp = components[c];
                    if (comp.displayName === effectName) {
                        for (var key in args.params) {
                            if (args.params.hasOwnProperty(key)) {
                                for (var p = 0; p < comp.properties.numItems; p++) {
                                    var prop = comp.properties[p];
                                    if (prop.displayName === key) {
                                        prop.setValue(args.params[key], true);
                                        break;
                                    }
                                }
                            }
                        }
                        break;
                    }
                }
            } catch (e) {
                appendLog("Failed to set effect params: " + e.toString());
            }
        }
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
