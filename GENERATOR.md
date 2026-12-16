# Profile card

The [renderer](src/index.tsx) generates a single responsive picture for the profile README. Change the layout there and the wireframe in [art.ts](src/art.ts). Direct edits to the README or SVG files are overwritten.

Use Node 24 and a GitHub CLI login to preview the four variants in .preview.

```sh
npm ci --ignore-scripts
npm test
GH_TOKEN="$(gh auth token)" npm run generate -- --preview
```

## Data

The [data loader](src/data.ts) uses the GitHub API. The scheduled workflow runs every six hours with the built-in token. If generation fails, the last published card remains available.

- PRs and issues include all public items authored by the account. Closed PRs exclude merged PRs.
- Commits use GitHub contribution counts over the last year and last 30 days. They follow GitHub contribution attribution rules. The calendar includes all contribution types and can include anonymous counts under GitHub privacy settings.
- Public repositories include originals and forks. Stars earned and language shares by bytes use originals only.
- Open source lists five distinct external public repositories with a merged PR by the account, ordered by stars, then forks. The search API can return up to 1,000 matching PRs.
- Activity includes up to three distinct public pushes, issues or PR threads from the latest 100 public events, excluding profile updates. Dates use UTC. Individual rows in the embedded SVG are static.

The desktop layout uses an 880 × 488 canvas. Screens up to 600px use 420 × 856. Both have light and dark themes.

For the legacy layout, disable Profile, run Metrics manually and restore README.md from commit 466c7b3. Metrics requires METRICS_TOKEN.
