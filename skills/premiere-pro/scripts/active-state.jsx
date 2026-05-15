#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var result = {};

        result.projectName = app.project.name || "Untitled";
        result.projectPath = app.project.path || "";

        var seq = app.project.activeSequence;
        if (seq) {
            result.activeSequence = {
                name: seq.name,
                sequenceID: seq.sequenceID,
                frameSizeHorizontal: seq.frameSizeHorizontal,
                frameSizeVertical: seq.frameSizeVertical,
                videoTracks: seq.videoTracks.numTracks,
                audioTracks: seq.audioTracks.numTracks,
                end: ticksToSeconds(seq.end).toFixed(3),
                zeroPoint: ticksToSeconds(seq.zeroPoint).toFixed(3)
            };

            var playerPos = seq.getPlayerPosition();
            if (playerPos) {
                result.activeSequence.playerPosition = ticksToSeconds(playerPos.ticks).toFixed(3);
            }

            var inPoint = seq.getInPointAsTime();
            var outPoint = seq.getOutPointAsTime();
            if (inPoint) result.activeSequence.inPoint = ticksToSeconds(inPoint.ticks).toFixed(3);
            if (outPoint) result.activeSequence.outPoint = ticksToSeconds(outPoint.ticks).toFixed(3);
        } else {
            result.activeSequence = null;
        }

        result.sequenceCount = app.project.sequences.numSequences;

        writeResult(result);
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
