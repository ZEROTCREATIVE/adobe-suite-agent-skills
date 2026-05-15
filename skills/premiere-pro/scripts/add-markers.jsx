#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        if (!args.markers || args.markers.length === 0) {
            writeResult({ error: "Provide args.markers as an array of {time, name, comments, color}" });
            return;
        }

        var added = [];
        var markers = seq.markers;

        for (var i = 0; i < args.markers.length; i++) {
            var m = args.markers[i];
            var time = new Time();
            time.ticks = secondsToTicks(m.time || 0);

            var marker = markers.createMarker(time);
            if (m.name) marker.name = m.name;
            if (m.comments) marker.comments = m.comments;
            if (m.type) marker.type = m.type;
            if (m.duration) {
                var endTime = new Time();
                endTime.ticks = secondsToTicks((m.time || 0) + m.duration);
                marker.end = endTime;
            }

            added.push({
                name: m.name || "",
                time: m.time || 0
            });
        }

        writeResult({
            success: true,
            message: "Added " + added.length + " markers",
            markers: added
        });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
