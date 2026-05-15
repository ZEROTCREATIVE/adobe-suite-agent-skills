#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        if (!args.clipName && !args.clipPath) {
            writeResult({ error: "Provide args.clipName or args.clipPath to identify the clip" });
            return;
        }

        // Find the project item
        var clipItem;
        if (args.clipPath) {
            clipItem = findProjectItemByPath(args.clipPath);
        } else {
            clipItem = findProjectItemByName(args.clipName);
        }

        if (!clipItem) {
            writeResult({ error: "Clip not found: " + (args.clipName || args.clipPath) });
            return;
        }

        var trackIndex = args.videoTrack !== undefined ? args.videoTrack : 0;
        var audioTrackIndex = args.audioTrack !== undefined ? args.audioTrack : 0;

        // Calculate insert time
        var insertTimeTicks;
        if (args.atSeconds !== undefined) {
            insertTimeTicks = secondsToTicks(args.atSeconds);
        } else if (args.atEnd) {
            // Find the end of the last clip on the target track
            var track = seq.videoTracks[trackIndex];
            if (track.clips.numItems > 0) {
                insertTimeTicks = track.clips[track.clips.numItems - 1].end.ticks;
            } else {
                insertTimeTicks = "0";
            }
        } else {
            // Default: insert at playhead
            var playerPos = seq.getPlayerPosition();
            insertTimeTicks = playerPos ? playerPos.ticks : "0";
        }

        // Insert the clip using overwrite (non-destructive for empty timeline)
        var time = new Time();
        time.ticks = insertTimeTicks;

        if (args.insertMode === "insert") {
            seq.insertClip(clipItem, time, trackIndex, audioTrackIndex);
        } else {
            // Default: overwrite
            seq.overwriteClip(clipItem, time, trackIndex, audioTrackIndex);
        }

        writeResult({
            success: true,
            message: "Placed clip '" + clipItem.name + "' at " + ticksToSeconds(insertTimeTicks).toFixed(3) + "s on V" + (trackIndex + 1),
            clip: clipItem.name,
            videoTrack: trackIndex,
            audioTrack: audioTrackIndex,
            timeSeconds: ticksToSeconds(insertTimeTicks).toFixed(3)
        });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
