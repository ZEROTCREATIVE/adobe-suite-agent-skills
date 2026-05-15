# Sequence Management

> **Loaded when:** the task involves creating, configuring, or querying sequences in Premiere Pro.

---

## Creating Sequences

### From Scratch

```jsx
app.project.createNewSequence(name, placeholderID);
```

This creates a sequence with default settings. The `placeholderID` is an internal string identifier.

### From a Clip (Match Source Settings)

```jsx
// Creates a sequence that matches the clip's resolution, frame rate, codec
app.project.createNewSequenceFromClips(name, [projectItem1, projectItem2]);
```

This is the most reliable way to create a sequence — it auto-configures settings to match the source media.

### From a Preset

Premiere Pro stores sequence presets as `.sqpreset` files. Common locations:
- `/Applications/Adobe Premiere Pro 2025/Settings/SequencePresets/`

---

## Setting the Active Sequence

```jsx
app.project.activeSequence = seq;
// or by opening it
app.project.openSequence(seq.sequenceID);
```

---

## Sequence Settings

```jsx
var seq = app.project.activeSequence;

// Read-only properties
seq.name;                    // Sequence name
seq.sequenceID;              // Unique identifier
seq.frameSizeHorizontal;     // Width in pixels
seq.frameSizeVertical;       // Height in pixels
seq.end;                     // End time (Time object, access .ticks)
seq.zeroPoint;               // Start timecode offset

// Writable
seq.name = "New Name";
```

### Frame Rate

The frame rate is embedded in the sequence settings and is not directly writable via ExtendScript. To change frame rate, create a new sequence with the desired settings.

```jsx
// Read frame rate via the sequence's timebase
// Not directly exposed — calculate from ticks per frame
```

---

## Finding Sequences

```jsx
// By index
var seq = app.project.sequences[0];

// By name
for (var i = 0; i < app.project.sequences.numSequences; i++) {
    var s = app.project.sequences[i];
    if (s.name === "My Sequence") {
        // found it
    }
}

// Count
var count = app.project.sequences.numSequences;
```

---

## Tracks

### Accessing Tracks

```jsx
// Video tracks (0-based)
for (var i = 0; i < seq.videoTracks.numTracks; i++) {
    var vTrack = seq.videoTracks[i];
}

// Audio tracks (0-based)
for (var i = 0; i < seq.audioTracks.numTracks; i++) {
    var aTrack = seq.audioTracks[i];
}
```

### Track Properties

```jsx
var track = seq.videoTracks[0];
track.name;                  // Track name
track.clips.numItems;        // Number of clips
```

### Track targeting is not directly scriptable in ExtendScript. Use QE DOM for track manipulation.

---

## Playhead / CTI

```jsx
// Get current playhead position
var pos = seq.getPlayerPosition();
// pos.ticks contains the position as a tick string

// Set playhead position
var time = new Time();
time.ticks = secondsToTicks(5.0);
seq.setPlayerPosition(time.ticks);
```

---

## In/Out Points

```jsx
// Get sequence in/out points
var inPoint = seq.getInPointAsTime();
var outPoint = seq.getOutPointAsTime();

// Set sequence in/out points
seq.setInPoint(ticksString);
seq.setOutPoint(ticksString);

// Clear in/out
seq.setInPoint(seq.zeroPoint.ticks);
seq.setOutPoint(seq.end.ticks);
```

---

## MUST

- MUST check `app.project.activeSequence` is not null before any sequence operation
- MUST use 0-based indexing for tracks, clips, and project items
- MUST use ticks for all time calculations
- MUST use `var`, never `let`/`const`

## FORBIDDEN

- FORBIDDEN: Using 1-based indexing (common mistake coming from After Effects)
- FORBIDDEN: Using `let`, `const`, arrow functions, template literals
- FORBIDDEN: Using `alert()` in automated scripts
- FORBIDDEN: Assuming a sequence exists without checking
