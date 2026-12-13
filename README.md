# Infinit Lab — study library source

Private source for the English study library bundled with Infinit Lab. The
build produces one self-contained HTML file that the app stages as
`app/assets/study/study_site.html`.

```sh
npm ci
npm run check      # scene/poster tests
node build.mjs     # writes index.html
```

`build.mjs` inlines React, ReactDOM, htm, the article data and the three.js
scene bundle, and renders every LaTeX formula to MathML with KaTeX. The output
makes no runtime requests. Open `index.html` directly (`file://`) to review it.

The build enforces two caps and fails over them: 2.2 MiB for the whole document
and 700 KiB for the three.js scene bundle. It also validates that every
`demo.scene` exists and that each article keeps its 25-article count.

## What is here

- `articles.json` — content source of truth: 25 articles, their sections,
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

Push a tag `site-v*`; `.github/workflows/publish.yml` builds the file and
attaches `study_site.html` plus `study_site.html.sha256` to a GitHub release.
The app pins one of those tags in the public repository variable
`STUDY_SITE_REF` and downloads it with the read-only `STUDY_REPO_TOKEN`.

Do not commit `index.html` or `node_modules` (both are ignored).

## Language contract

The site is English-only and always LTR. It ignores the app locale so article
text, section names and references stay identical in every app language.
Article IDs are the stable IDs the app used before the migration; renaming one
requires updating the app links.

## App parameters

- `?theme=dark|light` — initial theme, also written to `localStorage`.
- `?embed=1` — set by the in-app WebView; worked examples then show the
  `infinit://solve?expr=...` link the app intercepts.
- `?article=<id>` — fallback used by the Android chooser, which may drop a
  `content://` URI fragment.
- `localStorage` keys `infinit.study.read`, `infinit.study.lastArticle` and
  `infinit.study.scroll:<hash>` store reading progress.
