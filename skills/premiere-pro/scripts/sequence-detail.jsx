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

        var result = {
            name: seq.name,
            sequenceID: seq.sequenceID,
            frameSizeHorizontal: seq.frameSizeHorizontal,
            frameSizeVertical: seq.frameSizeVertical,
            end: ticksToSeconds(seq.end).toFixed(3),
            zeroPoint: ticksToSeconds(seq.zeroPoint).toFixed(3),
            videoTracks: [],
            audioTracks: []
        };

        // Video tracks
        for (var v = 0; v < seq.videoTracks.numTracks; v++) {
            var vTrack = seq.videoTracks[v];
            var vClips = [];
            for (var c = 0; c < vTrack.clips.numItems; c++) {
                var clip = vTrack.clips[c];
                var clipInfo = {
                    name: clip.name,
                    start: ticksToSeconds(clip.start.ticks).toFixed(3),
                    end: ticksToSeconds(clip.end.ticks).toFixed(3),
                    duration: ticksToSeconds(clip.duration.ticks).toFixed(3),
                    inPoint: ticksToSeconds(clip.inPoint.ticks).toFixed(3),
                    outPoint: ticksToSeconds(clip.outPoint.ticks).toFixed(3)
                };
                try {
                    if (clip.projectItem) {
                        clipInfo.mediaPath = clip.projectItem.getMediaPath() || "";
                    }
                } catch (e) {}

                // Transitions
                try {
                    if (clip.getLinkedItems) {
                        clipInfo.linkedItems = clip.getLinkedItems().numItems;
                    }
                } catch (e) {}

                vClips.push(clipInfo);
            }

            var trackInfo = {
                name: vTrack.name,
                index: v,
                clips: vClips,
                clipCount: vTrack.clips.numItems
            };

            // Track transitions
            try {
                if (vTrack.transitions && vTrack.transitions.numItems > 0) {
                    var transitions = [];
                    for (var t = 0; t < vTrack.transitions.numItems; t++) {
                        var tr = vTrack.transitions[t];
                        transitions.push({
                            start: ticksToSeconds(tr.start.ticks).toFixed(3),
                            end: ticksToSeconds(tr.end.ticks).toFixed(3),
                            duration: ticksToSeconds(tr.duration.ticks).toFixed(3)
                        });
                    }
                    trackInfo.transitions = transitions;
                }
            } catch (e) {}

            result.videoTracks.push(trackInfo);
        }

        // Audio tracks
        for (var a = 0; a < seq.audioTracks.numTracks; a++) {
            var aTrack = seq.audioTracks[a];
            var aClips = [];
            for (var c = 0; c < aTrack.clips.numItems; c++) {
                var clip = aTrack.clips[c];
                aClips.push({
                    name: clip.name,
                    start: ticksToSeconds(clip.start.ticks).toFixed(3),
                    end: ticksToSeconds(clip.end.ticks).toFixed(3),
                    duration: ticksToSeconds(clip.duration.ticks).toFixed(3),
                    inPoint: ticksToSeconds(clip.inPoint.ticks).toFixed(3),
                    outPoint: ticksToSeconds(clip.outPoint.ticks).toFixed(3)
                });
            }

            result.audioTracks.push({
                name: aTrack.name,
                index: a,
                clips: aClips,
                clipCount: aTrack.clips.numItems
            });
        }

        // Markers
        try {
            var markers = seq.markers;
            if (markers && markers.numMarkers > 0) {
                var markerList = [];
                var marker = markers.getFirstMarker();
                while (marker) {
                    markerList.push({
                        name: marker.name,
                        comments: marker.comments,
                        start: ticksToSeconds(marker.start.ticks).toFixed(3),
                        end: ticksToSeconds(marker.end.ticks).toFixed(3),
                        type: marker.type
                    });
                    marker = markers.getNextMarker(marker);
                }
                result.markers = markerList;
            }
        } catch (e) {}

        writeResult(result);
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
