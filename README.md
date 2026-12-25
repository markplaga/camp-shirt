# Camp shirt

A 3D men's cotton Hawaiian (camp) shirt that comes apart into its panels and lies flat as a full-size sewing pattern.

- Slide from **Sewn** to **Apart** to **Flat**.
- Pick XS to 3XL or type in measurements. The pattern is redrawn and the shirt is sewn and draped again.
- Change the print, its colors and its repeat, or load your own JPEG, PNG or WebP images. Loaded images stay in your browser.
- Save the pattern: tiled PDF (Letter or A4), 36 in copy-shop PDF, SVG, DXF (inches) or a GLB 3D model.

## Run it

It is a static page with no build step. From this folder:

    python3 -m http.server 8000

Then open http://localhost:8000. An internet connection is needed for three.js, Delaunator and the fonts.

## Files

| File | What it does |
|---|---|
| `index.html` | Page, styles and sewing steps |
| `draft.js` | Drafts the pattern from measurements, adds allowances, lays pieces out on fabric |
| `sim.js` | Sews the panels together and drapes them |
| `baked.js` | Size M already draped, for a fast first view |
| `print.js` | Fabric prints |
| `export.js` | PDF, SVG and DXF files |
| `app.js` | 3D view, controls and saving |
| `*.jpg` | Print artwork (`-s` files are button thumbnails) |

## Before cutting good fabric

Sew a test shirt from an old sheet first. The seam lengths are checked by calculation, but the draft has not been sewn or fitted on a person. Print at 100% and measure the 2 in test square.
