// Run separately so neither the renderer nor third-party packages receive the private token.
import { appendFileSync } from "node:fs";
const token = process.env.METRICS_TOKEN;
if (!token) throw Error("Missing METRICS_TOKEN");
async function get(path) {
  const response = await fetch("https://api.github.com/" + path, {
    headers: { Authorization: "Bearer " + token },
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
const totals = "YEAR_COMMITS=" + annual + "\nMONTH_COMMITS=" + recent + "\n";
if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, totals);
else process.stdout.write(totals);
