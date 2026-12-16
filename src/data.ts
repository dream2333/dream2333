export const user = "dream2333";
export const selected = [
  ["PythonVMP", "Virtual machine obfuscation for Python bytecode"],
  ["mmap-bloom-filter", "Memory-mapped Bloom filter for large datasets"],
  ["PyFastMurmurHash3", "A native C extension for fast hashing in Python"],
];
export const contributions = [
  [
    "remix-run/react-router",
    15710,
    "Fix blocker registration inside React Activity",
  ],
  ["pingdotgg/t3code", 54539, "Reduce GitLab requests during startup"],
  ["jxlil/scrapy-impersonate", 34, "Add SOCKS proxy support"],
] as const;

async function api(path: string, query?: string) {
  const token = process.env.GH_TOKEN;
  if (!token) throw Error("Set GH_TOKEN to a GitHub token");
  const response = await fetch("https://api.github.com/" + path, {
    method: query ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: query ? JSON.stringify({ query }) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw Error(path + " " + response.status);
  const json = await response.json();
  if (json.errors) throw Error(JSON.stringify(json.errors));
  return json;
}
type Event = {
  public: boolean;
  actor: { login: string };
  repo: { name: string };
  type: string;
  created_at: string;
  payload: {
    action?: string;
    pull_request?: { number: number };
    issue?: { number: number };
    head?: string;
  };
};
export function timeline(events: Event[]) {
  const rows = [];
  const seen = new Set<string>();
  for (const e of events) {
    const repo = e.repo.name;
    if (
      !e.public ||
      e.actor.login !== user ||
      repo === user + "/" + user ||
      !/^[-.\w]+\/[-.\w]+$/.test(repo)
    )
      continue;
    const p = e.payload,
      number = p.pull_request?.number ?? p.issue?.number;
    let action = "",
      target = "",
      label = repo;
    if (e.type === "PushEvent" && /^[a-f0-9]{40}$/.test(p.head ?? "")) {
      action = "Pushed to";
      target = "/commit/" + p.head;
    } else if (number && Number.isSafeInteger(number)) {
      action = (
        {
          PullRequestReviewEvent: "Reviewed",
          IssueCommentEvent: "Commented on",
          PullRequestReviewCommentEvent: "Commented on",
          PullRequestEvent:
            p.action === "opened"
              ? "Opened"
              : p.action === "closed"
                ? "Closed"
                : "Updated",
          IssuesEvent: "Updated",
        } as Record<string, string>
      )[e.type];
      if (!action) continue;
      target = (p.pull_request ? "/pull/" : "/issues/") + number;
      label += "#" + number;
    } else continue;
    if (seen.has(label)) continue;
    seen.add(label);
    rows.push({
      action,
      label,
      url: "https://github.com/" + repo + target,
      date: e.created_at.slice(0, 10),
    });
    if (rows.length === 3) break;
  }
  return rows;
}
export type Repo = {
  name: string;
  stargazerCount: number;
  primaryLanguage: { name: string } | null;
  languages: { edges: { size: number; node: { name: string } }[] };
};
export type Day = { date: string; contributionCount: number; weekday: number };
export type Snapshot = {
  repos: Repo[];
  weeks: { contributionDays: Day[] }[];
  merged: number;
  activity: ReturnType<typeof timeline>;
};
export async function load(): Promise<Snapshot> {
  const [result, events] = await Promise.all([
    api(
      "graphql",
      `query {
    user(login:"${user}"){
      repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){
        pageInfo{hasNextPage}
        nodes{name stargazerCount primaryLanguage{name} languages(first:100){edges{size node{name}}}}
      }
      contributionsCollection{contributionCalendar{weeks{contributionDays{weekday date contributionCount}}}}
    }
    search(query:"is:pr is:merged author:${user} is:public -user:${user}",type:ISSUE){issueCount}
  }`,
    ),
    api("users/" + user + "/events/public?per_page=100"),
  ]);
  const { user: profile, search } = result.data;
  if (profile.repositories.pageInfo.hasNextPage)
    throw Error("Paginate repositories before publishing");
  return {
    repos: profile.repositories.nodes,
    weeks: profile.contributionsCollection.contributionCalendar.weeks,
    merged: search.issueCount,
    activity: timeline(events),
  };
}
