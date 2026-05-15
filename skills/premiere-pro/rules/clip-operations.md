# Clip Operations

> **Loaded when:** the task involves inserting, moving, trimming, or modifying clips on the timeline.

---

## Inserting Clips onto the Timeline

### Overwrite (replace what's at that position)

```jsx
var time = new Time();
time.ticks = secondsToTicks(0);
seq.overwriteClip(projectItem, time, videoTrackIndex, audioTrackIndex);
```

### Insert (push existing clips forward)

```jsx
seq.insertClip(projectItem, time, videoTrackIndex, audioTrackIndex);
```

Both methods require:
- `projectItem` — a ProjectItem from the project panel
- `time` — a Time object with the insertion point in ticks
- `videoTrackIndex` — 0-based video track index
- `audioTrackIndex` — 0-based audio track index

---

## Accessing Clips on the Timeline

```jsx
var track = seq.videoTracks[0];
var clip = track.clips[0];  // First clip (0-based)

clip.name;                    // Clip display name
clip.start.ticks;            // Timeline start position (ticks string)
clip.end.ticks;              // Timeline end position
clip.duration.ticks;         // Duration on timeline
clip.inPoint.ticks;          // Source in-point
clip.outPoint.ticks;         // Source out-point
clip.projectItem;            // Reference to the source ProjectItem
```

---

## Trimming Clips

Set the source in/out points to trim:

```jsx
// Trim source in-point (where playback starts in the source)
var newIn = new Time();
newIn.ticks = secondsToTicks(2.0);  // Start 2 seconds into the source
clip.inPoint = newIn;

// Trim source out-point
var newOut = new Time();
newOut.ticks = secondsToTicks(10.0);
clip.outPoint = newOut;
```

---

## Clip Properties

### Enable/Disable

```jsx
clip.disabled = true;   // Disable the clip (still visible in timeline but not in playback)
clip.disabled = false;  // Re-enable
```

### Rename

```jsx
clip.name = "New Clip Name";
```

### Speed

```jsx
// Set playback speed (1.0 = normal, 2.0 = 2x, 0.5 = half speed)
clip.setSpeed(2.0, true);  // speed, rippleEdit
```

---

## Clip Components (Effects & Properties)

Every clip has built-in components:

```jsx
var clip = track.clips[0];

// Motion (position, scale, rotation)
var motion = clip.components[0];  // Usually index 0 for video clips

// Get a specific property
for (var p = 0; p < motion.properties.numItems; p++) {
    var prop = motion.properties[p];
    if (prop.displayName === "Scale") {
        prop.setValue(50, true);  // Set to 50%, updateUI = true
    }
}
```

### Common Motion Properties

| displayName | Description | Default |
|---|---|---|
| Position | [x, y] in pixels | [width/2, height/2] |
| Scale | Percentage | 100 |
| Scale Width | When non-uniform | 100 |
| Rotation | Degrees | 0 |
| Anchor Point | [x, y] | [width/2, height/2] |
| Anti-flicker Filter | 0-1 | 0 |

### Reading Property Values

```jsx
var val = prop.getValue();
```

### Setting Property Values

```jsx
prop.setValue(newValue, true);  // value, updateUI
```

### Keyframing

```jsx
// Check if property supports keyframing
if (prop.isTimeVarying()) {
    // Property has keyframes
}

// Add a keyframe
var time = new Time();
time.ticks = secondsToTicks(1.0);
prop.addKey(time);
prop.setValueAtKey(time, newValue);

// Check keyframe count
var numKeys = prop.getKeys().numItems;
```

---

## Linked Clips

Video and audio from the same source are linked by default:

```jsx
// Get linked items
var linked = clip.getLinkedItems();
for (var i = 0; i < linked.numItems; i++) {
    var linkedClip = linked[i];
}
```

---

## MUST

- MUST use 0-based indexing for all clip and track access
- MUST use Time objects with ticks for all time operations
- MUST check that tracks and clips exist before accessing them
- MUST wrap `getMediaPath()` and `projectItem` access in try/catch

## FORBIDDEN

- FORBIDDEN: Using 1-based indexing
- FORBIDDEN: Assuming clips exist on a track without checking `clips.numItems`
- FORBIDDEN: Setting time values as seconds directly (must use ticks)
