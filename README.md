# Infinit Lab — study library

Public source for the English study library hosted on GitHub Pages at
<https://amirx011.github.io/infinit-study/>. The build produces one
self-contained HTML file; the app opens that published page directly instead
of bundling the library.

```sh
npm ci
npm run check      # scene/poster tests
node build.mjs     # writes index.html
```

`build.mjs` inlines React, ReactDOM, htm, the article data and the three.js
scene bundle, and renders every LaTeX formula to MathML with KaTeX. The output
makes no runtime requests. Open `index.html` directly (`file://`) to review it.

The build enforces two caps and fails over them: 4 MiB for the whole document
and 700 KiB for the three.js scene bundle. It also validates that every
`demo.scene` exists and that the catalogue keeps its 65 articles.

## What is here

- `articles.json` — content source of truth: 65 articles, their sections,
  examples, links and optional `demo` block.
- `src/app.js` — hash-routed React app: home, sections, articles, search,
  collapsible sidebar, theme switch, read markers, progress and the mobile
  drawer.
- `src/bootstrap.js` — bridge for `?theme=`, `?embed=1` and reading progress.
- `src/styles.css` — editorial theme, light/dark/print/mobile, plus demo tokens.
- `src/scenes/project.js` — vector maths, camera basis and projection.
- `src/scenes/shapes.js` — line, curve, surface, plane, arrow and lattice data.
- `src/scenes/svg.js` — build-time SVG poster renderer.
- `src/scenes/runtime.js` — three.js renderer, lazy mount and full dispose.
- `src/scenes/registry.js` — the 12 scenes and the camera fitter.
- `src/scenes/items/` — one pure geometry module per scene.
- `test/scenes.test.mjs` — registry, finite geometry, camera fit, poster and
  offline-document guards.

## Publishing

Pushing to `main` (or running the workflow manually) triggers
`.github/workflows/pages.yml`, which tests the project, builds `index.html`
and deploys it to GitHub Pages at
<https://amirx011.github.io/infinit-study/>. Pushing a tag `site-v*` still
runs `.github/workflows/publish.yml` to keep an archived `study_site.html`
release asset for older pinned builds.

Do not commit `index.html` or `node_modules` (both are ignored).

## Language contract

The site is English-only and always LTR. It ignores the app locale so article
text, section names and references stay identical in every app language.
Article IDs are the stable IDs the app used before the migration; renaming one
requires updating the app links.

## App parameters

- `?theme=dark|light` — initial theme, also written to `localStorage`.
- `?embed=1` — set when the page is opened in the app's in-app WebView;
  worked examples then show the `infinit://solve?expr=...` link the app
  intercepts.
- `?article=<id>` — fallback used by the Android chooser, which may drop a
  `content://` URI fragment.
- `localStorage` keys `infinit.study.read`, `infinit.study.lastArticle` and
  `infinit.study.scroll:<hash>` store reading progress.
