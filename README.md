# Adobe Suite Agent Skills

Automate **Adobe After Effects** and **Adobe Premiere Pro** from Claude Code, Cursor, or any compatible coding agent via ExtendScript.

One install. Two apps. Full control from your terminal.

## What it does

Generates and executes ExtendScript (.jsx) inside running Adobe applications via macOS `osascript`. Query project state, build compositions/sequences, animate, apply effects, import/export — all programmatically.

## Requirements

- **macOS** (uses `osascript` / JXA to communicate with Adobe apps)
- **Adobe After Effects** and/or **Adobe Premiere Pro** installed and running
- **Claude Code**, Cursor, or any compatible coding agent

## Setup

```bash
npx skills add ZEROTCREATIVE/adobe-suite-agent-skills
```

### After Effects

In AE: Preferences > Scripting & Expressions > enable **"Allow Scripts to Write Files and Access Network"**

### Premiere Pro

In Premiere Pro: Preferences > Scripting > enable scripting

Then open a project and start prompting.

---

## After Effects Capabilities

### Query Scripts
- `active-state.jsx` — active comp, selected layers, CTI position
- `project-overview.jsx` — full project summary, folder tree, comp listing
- `comp-detail.jsx` — layers, properties, effects for a specific comp
- `layer-detail.jsx` — deep dive into specific layers
- `expression-errors.jsx` — scan for broken expressions
- `font-inventory.jsx` — list all fonts used
- `project-audit.jsx` — health check (unused footage, missing files, etc.)

### Action Scripts (40+)
- **Compositions** — create, precompose, nest, duplicate, batch settings
- **Layers** — create (solid, text, shape, null, camera, light), delete, duplicate, reorder, parent
- **Animation** — keyframes, easing presets, copy ease, reverse, layer stagger, randomize
- **Text** — export/import, SRT subtitle import, font replace
- **Effects** — add by matchName, blend modes, batch expressions
- **Assets** — import, replace, relink footage, organize project
- **Rendering** — render queue batch, output modules, multi-format export
- **Utilities** — batch rename, smart precompose, trim comp, incremental save, purge cache

---

## Premiere Pro Capabilities

### Query Scripts
- `active-state.jsx` — current project, active sequence, player position
- `project-overview.jsx` — all sequences, project panel summary, bin contents
- `sequence-detail.jsx` — full track/clip/marker breakdown

### Action Scripts
- `import-media.jsx` — import files into project bins
- `create-sequence.jsx` — create from scratch or match clip settings
- `insert-clip.jsx` — place clips on timeline (overwrite or insert mode)
- `set-clip-properties.jsx` — speed, trim, enable/disable, rename
- `apply-transition.jsx` — Cross Dissolve, Dip to Black, etc.
- `apply-effect.jsx` — Gaussian Blur, Lumetri Color, etc.
- `add-markers.jsx` — sequence markers with names and comments
- `add-captions.jsx` — import SRT subtitle files
- `set-audio-levels.jsx` — volume, mute, per-clip or per-track
- `create-bin.jsx` — organize project panel
- `export-sequence.jsx` — export via Adobe Media Encoder or direct

---

## Architecture

```
skills/
├── after-effects/
│   ├── SKILL.md
│   ├── scripts/
│   │   ├── runner.sh
│   │   ├── lib/ (json2.jsx, utils.jsx)
│   │   ├── [query scripts]
│   │   └── [40+ action scripts]
│   ├── rules/
│   │   ├── extendscript-fundamentals.md
│   │   ├── layer-manipulation.md
│   │   ├── keyframes-animation.md
│   │   ├── composition-management.md
│   │   ├── effects.md
│   │   ├── expressions.md
│   │   ├── assets-footage.md
│   │   ├── rendering.md
│   │   └── batch-operations.md
│   └── references/
│       └── ae-api-versions.md
│
├── premiere-pro/
│   ├── SKILL.md
│   ├── scripts/
│   │   ├── runner.sh
│   │   ├── lib/ (json2.jsx, utils.jsx)
│   │   ├── [query scripts]
│   │   └── [action scripts]
│   └── rules/
│       ├── extendscript-fundamentals.md
│       ├── sequence-management.md
│       ├── clip-operations.md
│       ├── effects-transitions.md
│       └── import-export.md
```

## Key Differences Between AE and Premiere Pro

| Feature | After Effects | Premiere Pro |
|---|---|---|
| Indexing | 1-based (collections) | 0-based (everything) |
| Time system | Seconds (float) | Ticks (254,016,000,000/sec) |
| Undo groups | `app.beginUndoGroup()` | Not available |
| Effects API | Standard ExtendScript | QE DOM required |
| Active item | `app.project.activeItem` | `app.project.activeSequence` |
| Project items | `app.project.item(1)` | `app.project.rootItem.children[0]` |

## How It Works

1. You describe what you want in plain English
2. The skill loads domain knowledge from rule files
3. Claude generates an ExtendScript (.jsx) tailored to your request
4. `runner.sh` sends it to the running Adobe app via `osascript` (JXA)
5. Results come back as JSON — Claude reads them and iterates

Every After Effects mutation is wrapped in undo groups (`Cmd+Z` to revert).

## License

MIT
