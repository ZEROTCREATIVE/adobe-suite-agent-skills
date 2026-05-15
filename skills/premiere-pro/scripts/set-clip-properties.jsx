#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        var trackIndex = args.videoTrack !== undefined ? args.videoTrack : 0;
        var clipIndex = args.clipIndex;

        if (clipIndex === undefined && !args.clipName) {
            writeResult({ error: "Provide args.clipIndex (0-based) or args.clipName" });
            return;
        }

        var track = seq.videoTracks[trackIndex];
        if (!track) {
            writeResult({ error: "Video track " + trackIndex + " not found" });
            return;
        }

        var clip;
        if (args.clipName) {
            for (var i = 0; i < track.clips.numItems; i++) {
                if (track.clips[i].name === args.clipName) {
                    clip = track.clips[i];
                    clipIndex = i;
                    break;
                }
            }
        } else {
            clip = track.clips[clipIndex];
        }

        if (!clip) {
            writeResult({ error: "Clip not found at index " + clipIndex + " on V" + (trackIndex + 1) });
            return;
        }

        var changes = [];

        // Set clip name
        if (args.name !== undefined) {
            clip.name = args.name;
            changes.push("name: " + args.name);
        }

        // Set speed/duration
        if (args.speed !== undefined) {
            try {
                clip.setSpeed(args.speed, true);  // ripple = true
                changes.push("speed: " + args.speed);
            } catch (e) {
                changes.push("speed failed: " + e.toString());
            }
        }

        // Set in/out points (trim)
        if (args.inPoint !== undefined) {
            var inTime = new Time();
            inTime.ticks = secondsToTicks(args.inPoint);
            clip.inPoint = inTime;
            changes.push("inPoint: " + args.inPoint + "s");
        }

        if (args.outPoint !== undefined) {
            var outTime = new Time();
            outTime.ticks = secondsToTicks(args.outPoint);
            clip.outPoint = outTime;
            changes.push("outPoint: " + args.outPoint + "s");
        }

        // Set disabled/enabled
        if (args.disabled !== undefined) {
            clip.disabled = args.disabled;
            changes.push(args.disabled ? "disabled" : "enabled");
        }

        // Scale to frame size
        if (args.scaleToFrame) {
            try {
                clip.projectItem.setScaleToFrameSize();
                changes.push("scaled to frame size");
            } catch (e) {
                changes.push("scaleToFrame failed: " + e.toString());
            }
        }

        writeResult({
            success: true,
            message: "Modified clip '" + clip.name + "' on V" + (trackIndex + 1),
            changes: changes
        });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
