// Run separately so neither the renderer nor third-party packages receive the private token.
import { appendFileSync } from "node:fs";
const token = process.env.METRICS_TOKEN;
if (!token) throw Error("Missing METRICS_TOKEN");
async function get(path, query) {
  const response = await fetch("https://api.github.com/" + path, {
    method: query ? "POST" : "GET",
    body: query ? JSON.stringify({ query }) : undefined,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw Error("Commit count request failed (" + response.status + ")");
  return response.json();
}
const viewer = await get("user");
if (viewer.login !== "dream2333")
  throw Error("Expected the profile owner's token");
const now = Date.now();
const time = (ms) => new Date(ms).toISOString().slice(0, 19) + "Z";
async function count(days) {
  const q =
    "author:dream2333 author-date:" +
    time(now - days * 86400000) +
    ".." +
    time(now);
  const { total_count, incomplete_results } = await get(
    "search/commits?per_page=1&q=" + encodeURIComponent(q),
  );
  if (
    incomplete_results ||
    !Number.isSafeInteger(total_count) ||
    total_count < 0
  )
    throw Error("Incomplete commit search");
  return total_count;
}
const annual = await count(365);
const recent = await count(30);
if (recent > annual) throw Error("Inconsistent commit totals");
// Never request repository names or pass per-repository sizes to the renderer.
const sizes = new Map();
let cursor = null;
do {
  const result = await get(
    "graphql",
    `query{viewer{repositories(first:100,after:${JSON.stringify(cursor)},ownerAffiliations:OWNER,isFork:false){
 pageInfo{hasNextPage endCursor}
 nodes{languages(first:100){edges{size node{name}}}}
 }}}`,
  );
  if (result.errors) throw Error("Language query failed");
  const { nodes, pageInfo } = result.data.viewer.repositories;
  for (const repo of nodes)
    for (const { size, node } of repo.languages.edges)
      sizes.set(node.name, (sizes.get(node.name) ?? 0) + size);
  cursor = pageInfo.hasNextPage ? pageInfo.endCursor : null;
} while (cursor);
const bytes = [...sizes.values()].reduce((a, b) => a + b, 0);
if (!bytes) throw Error("Empty language totals");
const shares = [...sizes]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([name, n]) => [name, (n * 100) / bytes]);
shares.push([
  "Other",
  Math.max(0, 100 - shares.reduce((sum, [, n]) => sum + n, 0)),
]);
// Largest remainders keep the displayed percentages at exactly 100.
const rounded = shares.map(([name, n]) => [name, Math.floor(n)]);
const remainder = 100 - rounded.reduce((sum, [, n]) => sum + n, 0);
shares
  .map(([, n], i) => ({ i, f: n % 1 }))
  .sort((a, b) => b.f - a.f)
  .slice(0, remainder)
  .forEach(({ i }) => rounded[i][1]++);
const encoded = Buffer.from(JSON.stringify(rounded)).toString("base64");
const totals =
  "YEAR_COMMITS=" +
  annual +
  "\nMONTH_COMMITS=" +
  recent +
  "\nLANGUAGE_SHARES=" +
  encoded +
  "\n";
if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, totals);
else process.stdout.write(totals);
