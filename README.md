# Ritmo

A quick drum-groove editor for the web. Click notes into a step grid, hear the
groove loop, and copy the notation as an image to paste into a design or chart.

Ritmo is a new interface on top of the [Groove Scribe](https://github.com/montulli/GrooveScribe)
engine by Lou Montulli and Mike Johnston, which does the notation, MIDI and URL
encoding. The engine files are used unchanged.

## Run it

It has to be served over HTTP (`file://` won't load the samples):

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/.

## What's where

| Path | What it is |
|---|---|
| `index.html` | The page: markup only |
| `app/styles.css` | All styles |
| `app/*.js` | The app, one file per area, loaded in order by `index.html`: `state` → `notation` → `audio` → `permutations` → `grid` → `controls` → `library` → `export` → `main` |
| `app/icons.svg` | The icons it uses ([Phosphor](https://phosphoricons.com), MIT) |
| `engine/` | Groove Scribe's engine (`groove_utils.js`, `abc2svg-1.js`, `jsmidgen.js`). Never edited |
| `samples/` | Groove Scribe's drum samples (OGG) |

No build step and no dependencies to install. [Tone.js](https://tonejs.github.io)
is loaded from a CDN for playback.

## License

GPL v2, like Groove Scribe. See `LICENSE.txt`.
