# Profile generator

Edit the featured projects and merged PRs in [src/data.ts](src/data.ts). The layout and generated README live in [src/index.tsx](src/index.tsx). The header illustration is drawn in [src/art.ts](src/art.ts). Direct changes to README.md and assets are overwritten.

Use Node 24 and a GitHub CLI login for a local preview.

```sh
npm ci --ignore-scripts
npm test
GH_TOKEN="$(gh auth token)" npm run generate -- --preview
```

The preview PNGs in .preview show the card artwork. GitHub supplies headings, links and the activity list. Desktop cards use an 880-unit canvas. The mobile layout uses 400 units for screens up to 600px. Text is outlined with Satori using Space Grotesk and IBM Plex Mono.

The Profile workflow runs every six hours, manually and after generator changes. It uses the built-in GitHub token. Public non-fork repositories supply stars and language bytes. The contribution calendar uses GitHub's rolling calendar and may include anonymized activity depending on account settings. The merged PR count covers public repositories outside the account. The three featured PRs are curated. Activity links come from the public event feed and never include comment bodies.

If the API fails, the existing profile remains published. For the old layout, disable the Profile workflow, run Metrics manually, and restore README.md from commit 466c7b3. The legacy workflow still requires METRICS_TOKEN.
