// utils.jsx — Shared helpers for Premiere Pro Assistant scripts
// All scripts #include this file

// Write JSON result to temp output file
function writeResult(obj) {
    var jsonStr = JSON.stringify(obj);
    var outFile = new File("/tmp/ppro-assistant-result.json");
    outFile.encoding = "UTF-8";
    outFile.open("w");
    outFile.write(jsonStr);
    outFile.close();
}

// Write error even if JSON.stringify fails
function writeError(message, detail) {
    var errStr = '{"error":' + '"' + String(message).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
    if (detail) {
        errStr += ',"detail":"' + String(detail).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
    }
    errStr += '}';
    var outFile = new File("/tmp/ppro-assistant-result.json");
    outFile.encoding = "UTF-8";
    outFile.open("w");
    outFile.write(errStr);
    outFile.close();
}

// Append to persistent log file
function appendLog(message) {
    var logFile = new File("~/.ppro-assistant-extendscript.log");
    logFile.encoding = "UTF-8";
    logFile.open("a");
    logFile.writeln("[" + new Date().toString() + "] " + message);
    logFile.close();
}

// Read arguments from temp input file
function readArgs() {
    var argFile = new File("/tmp/ppro-assistant-args.json");
    if (!argFile.exists) return {};
    argFile.encoding = "UTF-8";
    argFile.open("r");
    var content = argFile.read();
    argFile.close();
    if (!content || content.length === 0) return {};
    return JSON.parse(content);
}

// Get the active sequence or write error and return null
function getActiveSequence() {
    var seq = app.project.activeSequence;
    if (!seq) {
        writeResult({ error: "No active sequence" });
        return null;
    }
    return seq;
}

// Convert ticks to seconds (Premiere uses ticks internally: 254016000000 ticks per second)
function ticksToSeconds(ticks) {
    return parseFloat(ticks) / 254016000000;
}

// Convert seconds to ticks
function secondsToTicks(seconds) {
    return Math.round(seconds * 254016000000).toString();
}

// Convert timecode string (HH:MM:SS:FF) to seconds at given fps
function timecodeToSeconds(tc, fps) {
    var parts = tc.split(":");
    if (parts.length !== 4) return 0;
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var s = parseInt(parts[2], 10);
    var f = parseInt(parts[3], 10);
    return h * 3600 + m * 60 + s + (f / fps);
}

// Get clip type string
function getClipType(clip) {
    switch (clip.type) {
        case 1: return "video";
        case 2: return "audio";
        case 4: return "universal-video-only";
        default: return "unknown";
    }
}

// Find a sequence by name
function getSequenceByName(name) {
    for (var i = 0; i < app.project.sequences.numSequences; i++) {
        var seq = app.project.sequences[i];
        if (seq.name === name) return seq;
    }
    return null;
}

// Find a project item by name (recursive search through bins)
function findProjectItemByName(name, parentItem) {
    if (parentItem === undefined) parentItem = app.project.rootItem;
    for (var i = 0; i < parentItem.children.numItems; i++) {
        var child = parentItem.children[i];
        if (child.name === name) return child;
        if (child.type === 2 && child.children && child.children.numItems > 0) {
            var found = findProjectItemByName(name, child);
            if (found) return found;
        }
    }
    return null;
}

// Find a project item by path
function findProjectItemByPath(filePath, parentItem) {
    if (parentItem === undefined) parentItem = app.project.rootItem;
    for (var i = 0; i < parentItem.children.numItems; i++) {
        var child = parentItem.children[i];
        try {
            if (child.getMediaPath && child.getMediaPath() === filePath) return child;
        } catch (e) {}
        if (child.type === 2 && child.children && child.children.numItems > 0) {
            var found = findProjectItemByPath(filePath, child);
            if (found) return found;
        }
    }
    return null;
}

// Get all clips on a track
function getTrackClips(track) {
    var clips = [];
    for (var i = 0; i < track.clips.numItems; i++) {
        clips.push(track.clips[i]);
    }
    return clips;
}

// Get all video tracks from a sequence
function getVideoTracks(seq) {
    var tracks = [];
    for (var i = 0; i < seq.videoTracks.numTracks; i++) {
        tracks.push(seq.videoTracks[i]);
    }
    return tracks;
}

// Get all audio tracks from a sequence
function getAudioTracks(seq) {
    var tracks = [];
    for (var i = 0; i < seq.audioTracks.numTracks; i++) {
        tracks.push(seq.audioTracks[i]);
    }
    return tracks;
}

// Hex color to [r, g, b] in 0-255 range
function hexToRGB(hex) {
    hex = hex.replace(/^#/, "");
    if (hex.length === 3) {
        hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
    }
    var r = parseInt(hex.substring(0, 2), 16);
    var g = parseInt(hex.substring(2, 4), 16);
    var b = parseInt(hex.substring(4, 6), 16);
    return [r, g, b];
}
