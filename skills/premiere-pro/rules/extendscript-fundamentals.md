# ExtendScript Fundamentals for Premiere Pro

> **This rule file is REQUIRED for every interaction.** It defines the language constraints, DOM hierarchy, and patterns that apply to all generated ExtendScript code targeting Premiere Pro.

---

## ES3 Syntax Constraints

ExtendScript is based on **ECMAScript 3 (ES3)**. All the same constraints from After Effects apply:

### FORBIDDEN Syntax

- `let` and `const` — use `var`
- Arrow functions — use `function` keyword
- Template literals — use string concatenation with `+`
- Destructuring — access properties individually
- Default parameters — use `if (x === undefined)` pattern
- Spread operator — use `.concat()`
- `for...of` loops — use indexed `for` loops
- `class` declarations — use function constructors
- `Array.forEach/map/filter/reduce` — use `for` loops
- `Object.keys/values/entries` — use `for...in` with `hasOwnProperty`

### Allowed ES3 Features

- `var`, `function`, `for`, `for...in`, `while`, `do...while`
- `if/else`, `switch/case`, `try/catch/finally`
- `Array.push/pop/shift/unshift/splice/slice/concat/join/sort/reverse/indexOf`
- `String.indexOf/lastIndexOf/charAt/substring/slice/split/replace/match`
- `parseInt()`, `parseFloat()`, `isNaN()`, `RegExp`

---

## JSON Serialization

No native `JSON` object in ES3. MUST include json2.jsx:

```jsx
#include "lib/json2.jsx"
var obj = JSON.parse(content);
var str = JSON.stringify(obj);
```

---

## Premiere Pro DOM Hierarchy

```
Application (app)
  |-- Project (app.project)
  |     |-- rootItem (ProjectItem — the root bin)
  |     |     |-- children (ProjectItemCollection)
  |     |           |-- ProjectItem (type 1 = clip/media, type 2 = bin)
  |     |
  |     |-- sequences (SequenceCollection)
  |     |     |-- Sequence
  |     |           |-- videoTracks (TrackCollection)
  |     |           |     |-- Track
  |     |           |           |-- clips (TrackItemCollection)
  |     |           |           |     |-- TrackItem (clip on timeline)
  |     |           |           |-- transitions (TransitionCollection)
  |     |           |
  |     |           |-- audioTracks (TrackCollection)
  |     |           |     |-- Track (same structure as video)
  |     |           |
  |     |           |-- markers (MarkerCollection)
  |     |                 |-- Marker
  |     |
  |     |-- activeSequence (Sequence or null)
  |
  |-- encoder (AME — Adobe Media Encoder bridge)
```

### Key Access Patterns

```jsx
var project = app.project;
var seq = app.project.activeSequence;          // Currently active sequence (may be null)
var rootBin = app.project.rootItem;            // Root of the project panel
var firstChild = rootBin.children[0];          // First item in project panel (0-based!)
var vTrack = seq.videoTracks[0];               // First video track (0-based!)
var clip = vTrack.clips[0];                    // First clip on the track (0-based!)
```

---

## CRITICAL: Indexing Rules

### 0-Based Indexing (Everything in Premiere Pro)

Unlike After Effects, Premiere Pro uses **0-based indexing** for nearly everything:

```jsx
// Project items
var firstItem = rootBin.children[0];
var count = rootBin.children.numItems;

// Sequences
var firstSeq = app.project.sequences[0];
var seqCount = app.project.sequences.numSequences;

// Tracks
var firstVideoTrack = seq.videoTracks[0];
var trackCount = seq.videoTracks.numTracks;

// Clips on a track
var firstClip = track.clips[0];
var clipCount = track.clips.numItems;

// Components (effects) on a clip
var firstComponent = clip.components[0];
var compCount = clip.components.numItems;
```

### Iteration Patterns

```jsx
// Iterate project items
for (var i = 0; i < rootBin.children.numItems; i++) {
    var item = rootBin.children[i];
}

// Iterate tracks
for (var i = 0; i < seq.videoTracks.numTracks; i++) {
    var track = seq.videoTracks[i];
}

// Iterate clips on a track
for (var i = 0; i < track.clips.numItems; i++) {
    var clip = track.clips[i];
}
```

---

## Time System: Ticks

Premiere Pro uses **ticks** internally for all time values. There are **254,016,000,000 ticks per second**.

```jsx
// Convert ticks to seconds
var seconds = parseFloat(ticksString) / 254016000000;

// Convert seconds to ticks
var ticks = Math.round(seconds * 254016000000).toString();

// Using Time objects
var time = new Time();
time.ticks = "254016000000"; // 1 second
```

### Reading Time from Clips

```jsx
var clip = track.clips[0];
var startSeconds = parseFloat(clip.start.ticks) / 254016000000;
var endSeconds = parseFloat(clip.end.ticks) / 254016000000;
var durSeconds = parseFloat(clip.duration.ticks) / 254016000000;
```

### Important Time Properties

| Property | Description |
|---|---|
| `clip.start` | Position on the sequence timeline where the clip begins |
| `clip.end` | Position on the sequence timeline where the clip ends |
| `clip.duration` | Duration of the clip as placed on the timeline |
| `clip.inPoint` | Source media in-point (where in the source media playback starts) |
| `clip.outPoint` | Source media out-point (where in the source media playback ends) |
| `seq.end` | End time of the sequence |
| `seq.zeroPoint` | Start timecode offset of the sequence |

---

## Project Item Types

```jsx
var item = rootBin.children[i];

// item.type values:
// 1 = Clip (media file, sequence, etc.)
// 2 = Bin (folder)
// 3 = Root
// 4 = File

if (item.type === 2) {
    // This is a bin — can contain children
    for (var j = 0; j < item.children.numItems; j++) {
        var child = item.children[j];
    }
} else {
    // This is a media item
    try {
        var mediaPath = item.getMediaPath();
    } catch (e) {}
}
```

---

## Clip Components (Effects)

Every clip has a `components` collection containing its effects:

```jsx
var clip = track.clips[0];
for (var i = 0; i < clip.components.numItems; i++) {
    var comp = clip.components[i];
    var effectName = comp.displayName;

    // Each component has properties
    for (var j = 0; j < comp.properties.numItems; j++) {
        var prop = comp.properties[j];
        var propName = prop.displayName;
        // prop.getValue() to read, prop.setValue(val, updateUI) to write
    }
}
```

### Built-in Components

Every video clip has these components by default (index 0, 1, 2):
- **Motion** — position, scale, rotation, anchor point, anti-flicker
- **Opacity** — opacity, blend mode
- **Time Remapping** — speed/time remap

Every audio clip has:
- **Volume** — level (in dB)
- **Channel Volume** — per-channel levels
- **Panner** — pan/balance

---

## No Undo Groups in Premiere Pro

Unlike After Effects, Premiere Pro's ExtendScript API does **NOT** have `app.beginUndoGroup()` / `app.endUndoGroup()`. Each script action is its own undo step. Multiple operations within a single script may create multiple undo steps.

---

## QE DOM (Quality Engineering DOM)

The QE DOM provides deeper access to Premiere Pro features not available through the standard scripting API, particularly for:
- Applying transitions by name
- Applying effects by name
- Accessing audio/video effect lists
- Sequence preset operations

Enable it with:
```jsx
app.enableQE();
```

Then access via the `qe` global object:
```jsx
var qeSeq = qe.project.getActiveSequence();
var qeTrack = qeSeq.getVideoTrackAt(0);
var qeClip = qeTrack.getItemAt(0);
```

**Warning:** QE DOM is undocumented and may change between Premiere Pro versions.

---

## File I/O Pattern

Same as After Effects — use `File` and `Folder` objects:

```jsx
var f = new File("/path/to/file.txt");
if (f.exists) {
    f.encoding = "UTF-8";
    f.open("r");
    var content = f.read();
    f.close();
}
```

---

## Script Template

Every generated Premiere Pro script MUST follow this template:

```jsx
#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    try {
        var args = readArgs();
        var seq = getActiveSequence();
        if (!seq) return;

        // ... action code ...

        writeResult({ success: true, message: "What was done" });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    }
})();
```

---

## Common Gotchas

- **No undo groups** — every API call is a separate undo step
- **0-based indexing** everywhere (unlike AE's 1-based collections)
- **Ticks, not seconds** — all time values are in ticks (254016000000 per second)
- **Time values are strings** — `clip.start.ticks` returns a string, use `parseFloat()`
- **No `alert()`** — blocks the UI, use `writeResult()` instead
- **`activeSequence` can be null** — always check before using
- **`getMediaPath()` can throw** — wrap in try/catch
- **QE DOM is undocumented** — methods may change between versions
- **`importFiles()` expects an array** — even for a single file
- **`app.project.sequences` is 0-based** — first sequence is `sequences[0]`
