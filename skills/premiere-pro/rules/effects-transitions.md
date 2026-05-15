# Effects & Transitions

> **Loaded when:** the task involves applying video/audio effects, transitions, or modifying effect parameters.

---

## Applying Effects

Effects in Premiere Pro require the **QE DOM** for programmatic application:

```jsx
app.enableQE();

var qeSeq = qe.project.getActiveSequence();
var qeTrack = qeSeq.getVideoTrackAt(0);
var qeClip = qeTrack.getItemAt(0);

// Find and apply an effect
var effect = qe.project.getVideoEffectByName("Gaussian Blur");
qeClip.addVideoEffect(effect);

// Audio effects
var audioEffect = qe.project.getAudioEffectByName("DeEsser");
var qeAudioTrack = qeSeq.getAudioTrackAt(0);
var qeAudioClip = qeAudioTrack.getItemAt(0);
qeAudioClip.addAudioEffect(audioEffect);
```

### Effect Names

Effect names must match the display name in the Effects panel exactly (case-sensitive). Common effects:

**Video:**
- Gaussian Blur, Sharpen, Unsharp Mask
- Lumetri Color
- Warp Stabilizer
- Ultra Key (chroma key)
- Crop
- Color Balance (HLS)

**Audio:**
- DeEsser, DeNoise, DeReverb
- Parametric Equalizer
- Multiband Compressor
- Dynamics

---

## Modifying Effect Parameters

After an effect is applied, modify its parameters through the standard API:

```jsx
var clip = seq.videoTracks[0].clips[0];

// Find the effect by name
for (var c = 0; c < clip.components.numItems; c++) {
    var comp = clip.components[c];
    if (comp.displayName === "Gaussian Blur") {
        // Find and set the Blurriness property
        for (var p = 0; p < comp.properties.numItems; p++) {
            var prop = comp.properties[p];
            if (prop.displayName === "Blurriness") {
                prop.setValue(25, true);  // Set blur amount, updateUI
            }
        }
    }
}
```

---

## Applying Transitions

Transitions also require the QE DOM:

```jsx
app.enableQE();

var qeSeq = qe.project.getActiveSequence();
var qeTrack = qeSeq.getVideoTrackAt(0);
var qeClip = qeTrack.getItemAt(0);

// Apply a video transition
var transition = qe.project.getVideoTransitionByName("Cross Dissolve");
qeClip.addTransition(transition, true, "1.0");  // atEnd, durationSeconds

// Audio transitions
var audioTrans = qe.project.getAudioTransitionByName("Constant Power");
var qeAudioTrack = qeSeq.getAudioTrackAt(0);
var qeAudioClip = qeAudioTrack.getItemAt(0);
qeAudioClip.addTransition(audioTrans, true, "1.0");
```

### Common Transitions

**Video:**
- Cross Dissolve
- Dip to Black
- Dip to White
- Film Dissolve
- Morph Cut
- Push, Slide, Wipe

**Audio:**
- Constant Gain
- Constant Power
- Exponential Fade

---

## Listing Available Effects/Transitions

The QE DOM does not provide a direct method to list all effects. Effect names must be known in advance and match exactly.

---

## Removing Effects

```jsx
// Remove via QE
var qeClip = qeTrack.getItemAt(0);
qeClip.removeVideoEffect(effectIndex);  // 0-based

// Or remove component via standard API
// Note: built-in components (Motion, Opacity) cannot be removed
clip.components[effectIndex].remove();
```

---

## MUST

- MUST call `app.enableQE()` before using any QE DOM methods
- MUST use exact, case-sensitive effect/transition display names
- MUST use the standard API (clip.components) for modifying parameters after QE applies the effect
- MUST handle cases where QE methods fail (wrap in try/catch)

## FORBIDDEN

- FORBIDDEN: Removing built-in components (Motion, Opacity, Time Remapping)
- FORBIDDEN: Assuming QE methods exist in all Premiere Pro versions
- FORBIDDEN: Using QE DOM without first calling `app.enableQE()`

## Gotchas

- QE DOM is undocumented and may change between versions
- Effect names must be in English (locale-dependent behavior is untested)
- Applying the same effect twice creates a duplicate — no built-in dedup
- Some effects only appear after project creation (not available in fresh projects)
