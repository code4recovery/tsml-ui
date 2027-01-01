# Project conventions

- Alphabetize properties, keys, and entries when their order has no behavioral or semantic effect, including TypeScript/JavaScript objects, React props, and CSS declarations.
- Preserve ordering when it affects behavior or clarity, such as CSS cascade and fallbacks, spread precedence, or intentional grouping.
- When a change affects the bundle (`src/` or runtime dependencies), run `npm ci` and `npm run build`, and commit the updated `public/app.js` and `public/app-map.js` in the same PR. CDNs serve those files directly from the repository. If they conflict, merge `main` and rebuild instead of editing them by hand.
