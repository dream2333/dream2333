# Profile card

The [renderer](src/index.tsx) generates a single responsive picture for the profile README. Change the layout there and the wireframe in [art.ts](src/art.ts). Direct edits to the README or SVG files are overwritten.

Use Node 24 and a GitHub CLI login to preview the four variants in .preview.

```sh
npm ci --ignore-scripts
npm test
counts=$(METRICS_TOKEN="$(gh auth token)" node src/commits.mjs) || exit 1
export ${counts}
GH_TOKEN="$(gh auth token)" npm run generate -- --preview
```

## Data

The [data loader](src/data.ts) uses the GitHub API. The scheduled workflow runs every six hours with the built-in token for public data. A separate Node step uses METRICS_TOKEN to search accessible commits. Only validated counts are passed to the renderer. If generation fails, the last published card remains available.

- PRs and issues include all public items authored by the account. Closed PRs exclude merged PRs.
- Commits use GitHub commit search by author date over the last 365 and 30 days. This counts indexed results for dream2333 in public and accessible private repositories. It is not a count of every branch. The two bar segments represent the last 30 days and the preceding 335 days. The calendar includes all contribution types and can include anonymous counts under GitHub privacy settings.
- Public repositories include originals and forks. Stars earned and language shares by bytes use originals only.
- Open source lists five distinct external public repositories with a merged PR by the account, ordered by stars, then forks. The search API can return up to 1,000 matching PRs.
- Activity includes up to three distinct public pushes, issues or PR threads from the latest 100 public events, excluding profile updates. Dates use UTC. Individual rows in the embedded SVG are static.

The desktop layout uses an 880 × 494 canvas. Screens up to 600px use 420 × 881. Both have light and dark themes.

For the legacy layout, disable Profile, run Metrics manually and restore README.md from commit 466c7b3. Metrics requires METRICS_TOKEN.

The avatar is embedded from the public GitHub avatar endpoint. Metric icons are from GitHub Octicons. Language logos and brand colors come from Simple Icons.
