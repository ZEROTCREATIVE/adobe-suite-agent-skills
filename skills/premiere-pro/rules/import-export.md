# Import & Export

> **Loaded when:** the task involves importing media, exporting sequences, or working with Adobe Media Encoder.

---

## Importing Files

### Single or Multiple Files

```jsx
// importFiles(filePaths, suppressUI, targetBin, importAsStills)
app.project.importFiles(
    ["/path/to/file1.mp4", "/path/to/file2.wav"],
    true,              // suppress import dialog
    app.project.rootItem,  // target bin (ProjectItem)
    false              // import as numbered stills
);
```

### Import into a Specific Bin

```jsx
var bin = app.project.rootItem.createBin("Footage");
app.project.importFiles(["/path/to/clip.mov"], true, bin, false);
```

### Import After Effects Compositions

```jsx
// Import AE comp as a linked Dynamic Link comp
app.project.importFiles(["/path/to/project.aep"], true, app.project.rootItem, false);
```

---

## Exporting via Adobe Media Encoder

### Basic Export

```jsx
var seq = app.project.activeSequence;
app.encoder.encodeSequence(
    seq,
    "/path/to/output.mp4",
    "/path/to/preset.epr",   // AME preset file
    0,                        // workAreaType: 0 = entire, 1 = in-out
    1                         // removeOnComplete: 0 = keep, 1 = remove
);
app.encoder.startBatch();
```

### Finding Presets

AME presets are `.epr` files located in:
- `/Applications/Adobe Premiere Pro 2025/MediaIO/systempresets/`
- `~/Library/Application Support/Adobe/Common/AME/Presets/`
- Custom user presets in the AME presets folder

### Direct Export (No AME)

```jsx
seq.exportAsMediaDirect(
    "/path/to/output.mp4",
    "/path/to/preset.epr",
    0   // workAreaType
);
```

This blocks the script until export completes (like AE's `render()`).

---

## Frame Export (Single Frame)

```jsx
// Export current frame as a still image
var time = seq.getPlayerPosition();
seq.exportFramePNG(time, "/path/to/frame.png");
// Also available: exportFrameDPX, exportFrameJPEG, exportFrameTIFF
```

---

## MUST

- MUST use absolute file paths for all import/export operations
- MUST verify files exist before importing
- MUST use arrays for `importFiles()` even for single files
- MUST provide a valid preset path for export operations

## FORBIDDEN

- FORBIDDEN: Using relative file paths
- FORBIDDEN: Calling `exportAsMediaDirect()` without understanding it blocks the script
- FORBIDDEN: Assuming AME presets exist at hardcoded paths (they vary by installation)
