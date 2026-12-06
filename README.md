# manufasturers-demo

Demo of MANUFASTURERS, quoting software for small Indian laser / sheet-metal / fabrication shops.

- Landing page: https://themanideepreddy.github.io/manufasturers-demo/
- App: https://themanideepreddy.github.io/manufasturers-demo/app.html

## Run it on your laptop

Open a terminal in the repo folder, then:

| Ubuntu | Windows |
|---|---|
| `python3 -m http.server 8000` | `python -m http.server 8000` |

Open http://localhost:8000. Keep Chrome DevTools open (F12) with Network → "Disable cache" ticked, otherwise old JS is used.

## Files

| File | What it does |
|---|---|
| `index.html` | Landing page (self-contained) |
| `app.html` | The quoting app; loads the files below in this order |
| `js/data.js` | Sample data |
| `js/store.js` | Save / load in the browser (localStorage) |
| `js/calc.js` | All pricing logic + `selfTest()` |
| `js/dxf.js` | DXF reading + preview |
| `js/step.js` | STEP reading + 3D view |
| `js/ui.js` | Screens and rendering |
| `js/app.js` | Click actions |
| `css/style.css` | App styles |

## Working together (Ubuntu + Windows)

1. Before you start: `git pull`
2. Make changes on a branch: `git switch -c short-name`
3. Commit and push: `git add .` → `git commit -m "what changed"` → `git push -u origin short-name`
4. Open a pull request on GitHub; the other person checks it and merges.
5. After merging, both run `git switch main` and `git pull`.

Avoid editing the same file at the same time; tell each other on WhatsApp first.
Line endings are fixed by `.gitattributes`, so Windows and Ubuntu do not fight over them.
