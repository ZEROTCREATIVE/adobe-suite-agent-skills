#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        var isAudio = args.isAudioTrack !== undefined ? args.isAudioTrack : true;
        var trackIndex = args.trackIndex !== undefined ? args.trackIndex : 0;

        var track;
        if (isAudio) {
            track = seq.audioTracks[trackIndex];
        } else {
            track = seq.videoTracks[trackIndex];
        }

        if (!track) {
            writeResult({ error: (isAudio ? "Audio" : "Video") + " track " + trackIndex + " not found" });
            return;
        }

        var changes = [];

        // Set volume on specific clips
        if (args.clipIndex !== undefined) {
            var clip = track.clips[args.clipIndex];
            if (!clip) {
                writeResult({ error: "Clip not found at index " + args.clipIndex });
                return;
            }

            var components = clip.components;
            for (var c = 0; c < components.numItems; c++) {
                var comp = components[c];
                if (comp.displayName === "Volume") {
                    for (var p = 0; p < comp.properties.numItems; p++) {
                        var prop = comp.properties[p];
                        if (prop.displayName === "Level") {
                            if (args.volumeDb !== undefined) {
                                prop.setValue(args.volumeDb, true);
                                changes.push("volume: " + args.volumeDb + " dB on clip " + args.clipIndex);
                            }
                            break;
                        }
                    }
                    break;
                }
            }
        }

        // Mute/unmute track
        if (args.mute !== undefined) {
            try {
                track.setMute(args.mute ? 1 : 0);
                changes.push(args.mute ? "muted" : "unmuted");
            } catch (e) {
                changes.push("mute failed: " + e.toString());
            }
        }

        // Set all clips on track to a volume level
        if (args.allClipsVolumeDb !== undefined) {
            for (var i = 0; i < track.clips.numItems; i++) {
                var cl = track.clips[i];
                var comps = cl.components;
                for (var c = 0; c < comps.numItems; c++) {
                    var comp = comps[c];
                    if (comp.displayName === "Volume") {
                        for (var p = 0; p < comp.properties.numItems; p++) {
                            var prop = comp.properties[p];
                            if (prop.displayName === "Level") {
                                prop.setValue(args.allClipsVolumeDb, true);
                                break;
                            }
                        }
                        break;
                    }
                }
            }
            changes.push("all clips volume: " + args.allClipsVolumeDb + " dB");
        }

        writeResult({
            success: true,
            message: "Modified audio on " + (isAudio ? "A" : "V") + (trackIndex + 1),
            changes: changes
        });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
