export const user = "dream2333";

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
type Repo = {
  stargazerCount: number;
  isFork: boolean;
};
type Project = {
  nameWithOwner: string;
  stargazerCount: number;
};
type Contribution = Project & { submitted: number; merged: number };
export function topProjects(pulls: { repository: Project; merged: boolean }[]) {
  const projects = new Map<string, Contribution>();
  for (const { repository, merged } of pulls) {
    const key = repository.nameWithOwner;
    const row = projects.get(key) ?? { ...repository, submitted: 0, merged: 0 };
    row.submitted++;
    if (merged) row.merged++;
    projects.set(key, row);
  }
  return [...projects.values()]
    .sort(
      (a, b) =>
        b.submitted - a.submitted ||
        b.merged - a.merged ||
        b.stargazerCount - a.stargazerCount ||
        a.nameWithOwner.localeCompare(b.nameWithOwner),
    )
    .slice(0, 5);
}
type Day = { date: string; weekday: number; contributionCount: number };
export type Snapshot = {
  repos: Repo[];
  weeks: { contributionDays: Day[] }[];
  projects: Contribution[];
  organizations: string[];
  languages: [string, number][];
  company: string;
  website: string;
  activity: (ReturnType<typeof timeline>[number] & { title: string })[];
  prs: { open: number; closed: number; merged: number };
  issues: { open: number; closed: number };
  avatar: string;
  commits: number;
  recent: number;
};
export async function load(): Promise<Snapshot> {
  const commits = Number(process.env.YEAR_COMMITS),
    recent = Number(process.env.MONTH_COMMITS);
  if (
    !Number.isSafeInteger(commits) ||
    !Number.isSafeInteger(recent) ||
    recent < 0 ||
    recent > commits
  )
    throw Error("Run src/commits.mjs first");
  const image = await fetch(
    "https://avatars.githubusercontent.com/u/39302391?s=128",
    { signal: AbortSignal.timeout(20000) },
  );
  const mime = image.headers.get("content-type");
  if (!image.ok || !["image/jpeg", "image/png"].includes(mime ?? ""))
    throw Error("Avatar unavailable");
  const avatar =
    "data:" +
    mime +
    ";base64," +
    Buffer.from(await image.arrayBuffer()).toString("base64");
  const search = (key: string, q: string) =>
    `${key}:search(query:"is:public author:${user} ${q}",type:ISSUE){issueCount}`;
  const query = `query{
 user(login:"${user}"){company websiteUrl
 repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER){
 pageInfo{hasNextPage}
 nodes{isFork stargazerCount}
 }
 contributionsCollection{contributionCalendar{weeks{contributionDays{weekday date contributionCount}}}}

 }
 ${search("openPR", "is:pr is:open")}
 ${search("closedPR", "is:pr is:closed is:unmerged")}
 ${search("mergedPR", "is:pr is:merged")}
 ${search("openIssue", "is:issue is:open")}
 ${search("closedIssue", "is:issue is:closed")}
 }`;
  const [result, events, orgs] = await Promise.all([
    api("graphql", query),
    api("users/" + user + "/events/public?per_page=100"),
    api("users/" + user + "/orgs"),
  ]);
  const d = result.data,
    profile = d.user;
  if (profile.repositories.pageInfo.hasNextPage)
    throw Error("Paginate repositories before publishing");
  const pulls: { repository: Project; merged: boolean }[] = [];
  let cursor: string | null = null;
  do {
    const page = await api(
      "graphql",
      `query{search(query:"is:pr author:${user} is:public -user:${user}",type:ISSUE,first:100,after:${JSON.stringify(cursor)}){
 pageInfo{hasNextPage endCursor}
 nodes{... on PullRequest{merged repository{nameWithOwner stargazerCount}}}}}`,
    );
    const { nodes, pageInfo } = page.data.search;
    for (const node of nodes) if (node?.repository) pulls.push(node);
    cursor = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (cursor);
  const activity = await Promise.all(
    timeline(events).map(async (e) => {
      const path = e.url
        .slice("https://github.com/".length)
        .replace("/pull/", "/issues/")
        .replace("/commit/", "/commits/");
      let title = "";
      try {
        const item = await api("repos/" + path);
        title = (item.commit?.message ?? item.title ?? "")
          .split(/\r?\n/)[0]
          .trim();
      } catch {
        /* Retain the public reference if its details are no longer available. */
      }
      return { ...e, title };
    }),
  );
  const website = new URL(profile.websiteUrl);
  if (!["http:", "https:"].includes(website.protocol))
    throw Error("Unexpected website URL");
  return {
    languages: JSON.parse(
      Buffer.from(process.env.LANGUAGE_SHARES ?? "", "base64").toString(),
    ),
    company: profile.company,
    website: website.href,
    organizations: orgs.map((o: { login: string }) => o.login).sort(),
    repos: profile.repositories.nodes,
    weeks: profile.contributionsCollection.contributionCalendar.weeks,
    avatar,
    commits,
    recent,
    prs: {
      open: d.openPR.issueCount,
      closed: d.closedPR.issueCount,
      merged: d.mergedPR.issueCount,
    },
    issues: { open: d.openIssue.issueCount, closed: d.closedIssue.issueCount },
    projects: topProjects(pulls),
    activity,
  };
}
