import octicons from "@primer/octicons";
import {
  siJavascript,
  siTypescript,
  siPython,
  siKotlin,
  siGo,
  siVuedotjs,
  siRust,
  siC,
  siCplusplus,
  siSwift,
  siRuby,
  siDart,
  siPhp,
  siHtml5,
  siCss,
  siGnubash,
} from "simple-icons";
const logos: Record<string, typeof siJavascript> = {
  JavaScript: siJavascript,
  TypeScript: siTypescript,
  Python: siPython,
  Kotlin: siKotlin,
  Go: siGo,
  Vue: siVuedotjs,
  Rust: siRust,
  C: siC,
  "C++": siCplusplus,
  Swift: siSwift,
  Ruby: siRuby,
  Dart: siDart,
  PHP: siPhp,
  HTML: siHtml5,
  CSS: siCss,
  Shell: siGnubash,
};
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { load, user, type Snapshot } from "./data.js";
import { orbit } from "./art.js";

const data: Snapshot = process.argv.includes("--offline")
  ? JSON.parse(readFileSync("snapshot.json", "utf8"))
  : await load();
const { weeks, activity, projects, prs, issues, commits, recent } = data;
const repos = data.repos.filter((r) => !r.isFork);
const days = weeks.flatMap((w) => w.contributionDays);
const total = days.reduce((n, d) => n + d.contributionCount, 0);
const stars = repos.reduce((n, r) => n + r.stargazerCount, 0);
const languages = new Map<string, number>();
for (const r of repos)
  for (const e of r.languages.edges)
    languages.set(e.node.name, (languages.get(e.node.name) ?? 0) + e.size);
const ranked = [...languages].sort((a, b) => b[1] - a[1]);
const bytes = ranked.reduce((n, e) => n + e[1], 0);
const fonts = (
  [
    ["space-grotesk", 700],
    ["space-grotesk", 500],
    ["ibm-plex-mono", 500],
  ] as const
).map(([name, weight]) => ({
  name,
  weight,
  data: readFileSync(
    `node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff`,
  ),
}));
const preview = process.argv.includes("--preview");
if (preview) mkdirSync(".preview", { recursive: true });
for (const dark of [true, false])
  for (const mobile of [false, true]) {
    const mode = (dark ? "dark" : "light") + (mobile ? "-mobile" : "");
    const W = mobile ? 420 : 880,
      p = mobile ? 20 : 28;
    const bg = dark ? "#0c131f" : "#f5f8fc",
      ink = dark ? "#f1f6ff" : "#101d36",
      muted = dark ? "#a4b5ce" : "#495e78";
    const edge = dark ? "#233247" : "#dce5ef",
      mint = dark ? "#67e8ce" : "#007764",
      purple = dark ? "#bbacff" : "#6740ba";
    const colors = [
      mint,
      dark ? "#70b9ff" : "#2778c9",
      purple,
      dark ? "#ffbc89" : "#b45920",
      muted,
    ];
    const items: React.ReactElement[] = [];
    let shapes = "";
    function text(
      x: number,
      y: number,
      s: string,
      size: number,
      color = ink,
      weight: 500 | 700 = 500,
      mono = false,
    ) {
      items.push(
        <div
          key={items.length}
          style={{
            position: "absolute",
            left: x,
            top: y,
            fontSize: size,
            color,
            fontWeight: weight,
            fontFamily: mono ? "ibm-plex-mono" : "space-grotesk",
            whiteSpace: "nowrap",
            lineHeight: 1.2,
          }}
        >
          {s}
        </div>,
      );
    }
    function rect(
      x: number,
      y: number,
      w: number,
      h: number,
      c: string,
      r = 0,
    ) {
      shapes += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
    }
    async function save(name: string, H: number) {
      const content = await satori(
        <div style={{ display: "flex", width: W, height: H }}>{items}</div>,
        { width: W, height: H, fonts },
      );
      const svg = content.replace(
        /<svg[^>]*>/,
        (tag) =>
          tag +
          `<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath><g clip-path="url(#frame)"><rect width="${W}" height="${H}" rx="18" fill="${bg}" stroke="${edge}" stroke-width="2"/>${shapes}</g>`,
      );
      writeFileSync(`assets/${name}-${mode}.svg`, svg);
      const png = new Resvg(svg).render();
      if (preview) writeFileSync(".preview/" + mode + ".png", png.asPng());
    }
    const count = (n: number) => n.toLocaleString("en-US");
    const compact = (n: number) =>
      n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);
    const rule = (y: number) => rect(p, y, W - p * 2, 1, edge);
    const title = (x: number, y: number, s: string) =>
      text(x, y, s, 17, ink, 700);
    shapes += orbit(
      mobile ? 337 : 380,
      mobile ? 47 : 54,
      mobile ? 0.3 : 0.34,
      dark,
    );
    for (let j = 0; j < 3; j++)
      shapes += `<path d="M${p + j * 5} 33l5 -11" stroke="${mint}" stroke-width="2.6"/>`;
    text(p + 24, 19, "DATA ENGINEER", 12, mint, 500, true);
    shapes += `<defs><clipPath id="avatar"><circle cx="${p + 19}" cy="59" r="19"/></clipPath></defs><image x="${p}" y="40" width="38" height="38" clip-path="url(#avatar)" href="${data.avatar}"/><circle cx="${p + 19}" cy="59" r="19" fill="none" stroke="${mint}" stroke-width="1.25"/>`;
    text(p + 49, 38, user, 36, ink, 700);
    text(p, 86, "Reverse engineering · Web scraping · ETL", 14, muted);
    const heatX = mobile ? p : 480,
      heatY = mobile ? 120 : 23;
    text(heatX, heatY, count(total) + " contributions", 15, ink, 700);
    text(W - p - 74, heatY + 2, "LAST 12 MO", 12, muted, 500, true);
    const step = (W - p - heatX) / weeks.length;
    const shades = dark
      ? ["#1c2a3e", "#17505a", "#16867e", "#26b8a2", "#79f1d5"]
      : ["#e0e8f2", "#ade8dd", "#61cbbb", "#1caa99", "#007c70"];
    weeks.forEach((week, i) =>
      week.contributionDays.forEach(({ weekday, contributionCount: n }) => {
        rect(
          heatX + i * step,
          heatY + 29 + weekday * step,
          step * 0.8,
          step * 0.8,
          shades[n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4],
          1.2,
        );
      }),
    );
    function icon(
      name: keyof typeof octicons,
      x: number,
      y: number,
      color: string,
      size = 16,
    ) {
      shapes += `<g transform="translate(${x} ${y}) scale(${size / 16})" fill="${color}">${octicons[name].heights[16]!.path}</g>`;
    }
    const blue = colors[1],
      coral = dark ? "#fc8796" : "#c93950",
      gray = dark ? "#455873" : "#a2b3cc";
    const metrics = [
      [
        "git-pull-request",
        prs.open + prs.closed + prs.merged,
        "Pull requests",
        [
          [prs.merged, "merged", purple],
          [prs.open, "open", mint],
          [prs.closed, "closed", coral],
        ],
      ],
      [
        "issue-opened",
        issues.open + issues.closed,
        "Issues",
        [
          [issues.open, "open", mint],
          [issues.closed, "closed", purple],
        ],
      ],
      [
        "git-commit",
        commits,
        "Commits · 1y",
        [
          [recent, "last 30d", purple],
          [commits - recent, "prior", gray],
        ],
      ],
      [
        "repo",
        data.repos.length,
        "Repositories",
        [
          [repos.length, "original", colors[3]],
          [data.repos.length - repos.length, "forks", blue],
        ],
      ],
    ] as const;
    const sy = mobile ? 214 : 124;
    rule(sy);
    metrics.forEach(([symbol, n, label, parts], i) => {
      const x = p + (mobile ? (i % 2) * 201 : [0, 240, 424, 638][i]),
        y = sy + 12 + (mobile ? Math.floor(i / 2) * 79 : 0);
      const width = mobile ? 179 : [211, 155, 185, 186][i];
      icon(symbol, x, y + 6, colors[i], 18);
      text(x + 24, y, count(n), mobile ? 21 : 23, ink, 700);
      text(
        x + 32 + count(n).length * (mobile ? 12 : 13),
        y + 7,
        label,
        mobile ? 12 : 13,
        muted,
        700,
      );
      let pos = x;
      if (!n) rect(x, y + 34, width, 5, edge, 2);
      parts.forEach(([value, status, c], j) => {
        const w = n ? (width * value) / n : 0;
        if (w > 0) rect(pos, y + 34, Math.max(1, w - 1.5), 5, c, 2);
        pos += w;
        const dx =
          x +
          (parts.length === 3
            ? (mobile ? [0, 68, 120] : [0, 80, 143])[j]
            : j * (i === 2 ? 96 : i === 3 ? 94 : 71));
        rect(dx, y + 51, 6, 6, c, 3);
        text(
          dx + 10,
          y + 46,
          count(value) + " " + status,
          mobile ? 11 : 12,
          muted,
        );
      });
    });
    const split = mobile ? 384 : 213;
    rule(split);
    const top = split + 18;
    title(p, top, "Open source");
    text(p + 116, top + 4, "MERGED PRs", 11, purple, 500, true);
    const starX = mobile ? 272 : 306,
      forkX = mobile ? 354 : 390;
    function star(x: number, y: number) {
      shapes += `<path transform="translate(${x} ${y}) scale(.75)" d="M9 0l2.7 5.8 6.3.8-4.6 4.5 1.2 6.3L9 14.3l-5.6 3.1 1.2-6.3L0 6.6l6.3-.8Z" fill="${dark ? "#ffd084" : "#ab6200"}"/>`;
    }
    function fork(x: number, y: number) {
      shapes += `<g transform="translate(${x} ${y})" stroke="${muted}" fill="none" stroke-width="1.4"><path d="M2 4v2q0 1 5 2 5-1 5-2V4M7 8v3"/><circle cx="2" cy="2" r="1.7"/><circle cx="12" cy="2" r="1.7"/><circle cx="7" cy="13" r="1.7"/></g>`;
    }
    projects.forEach((repo, i) => {
      const y = top + 37 + 29 * i;
      text(p, y + 1, "0" + (i + 1), 12, muted, 500, true);
      text(p + 27, y, shorten(repo.nameWithOwner, mobile ? 24 : 28), 14, ink);
      star(starX - 19, y + 2);
      text(starX, y, compact(repo.stargazerCount), 13, ink, 500, true);
      fork(forkX - 19, y + 1);
      text(forkX, y, compact(repo.forkCount), 13, muted, 500, true);
    });
    const ax = mobile ? p : 486,
      ay = mobile ? top + 194 : top;
    if (mobile) rule(ay - 14);
    else rect(458, top + 3, 1, 164, edge);
    title(ax, ay, "Recent activity");
    if (activity.length === 0)
      text(ax, ay + 39, "No recent public events", 14, muted);
    if (activity.length > 1)
      rect(ax + 4, ay + 43, 1, (activity.length - 1) * 49, edge);
    activity.forEach((e, i) => {
      const y = ay + 34 + 49 * i;
      rect(ax, y + 5, 9, 9, colors[i], 5);
      text(ax + 19, y, e.action, 14, colors[i], 700);
      text(ax + 19, y + 19, shorten(e.label, 39), 14, ink);
      text(
        W - p - 48,
        y + 1,
        e.date.slice(5).replace("-", " / "),
        11,
        muted,
        500,
        true,
      );
    });
    const ly = ay + 195;
    rule(ly);
    const list = ranked.slice(0, 4);
    list.push(["Other", bytes - list.reduce((n, e) => n + e[1], 0)]);
    let left = p;
    list.forEach(([name, size], i) => {
      const w = ((W - 2 * p) * size) / bytes;
      const logo = logos[name];
      const color = logo ? "#" + logo.hex : muted;
      rect(left, ly + 17, Math.max(0, w - 2), 6, color, 3);
      left += w;
      const x = mobile
          ? p + [0, 145, 263, 0, 145][i]
          : p + [0, 166, 302, 463, 583][i],
        y = ly + 34 + (mobile && i >= 3 ? 23 : 0);
      if (logo) {
        if (name === "JavaScript" || name === "TypeScript")
          rect(x, y, 15, 15, name === "JavaScript" ? "#171c24" : "#fff", 2);
        shapes += `<path transform="translate(${x} ${y}) scale(.625)" fill="${color}" d="${logo.path}"/>`;
      } else icon("code", x, y, color, 15);
      text(
        x + 21,
        y,
        name + " " + Math.round((100 * size) / bytes) + "%",
        mobile ? 12 : 13,
        muted,
      );
    });
    star(mobile ? 305 : W - 138, ly + (mobile ? 59 : 36));
    text(
      mobile ? 325 : W - 117,
      ly + (mobile ? 57 : 34),
      count(stars) + " stars",
      13,
      ink,
      700,
    );
    await save("profile", ly + (mobile ? 90 : 68));
  }
function shorten(value: string, max: number) {
  if (value.length <= max) return value;
  return value.slice(0, max - 12) + "..." + value.slice(-9);
}
const alt = [
  user + " · Data engineer",
  total + " contributions in the last year",
  prs.merged + " merged PRs",
  issues.open + " open issues",
  commits +
    " authored commits across public and private repositories in the last year",
  data.repos.length + " public repositories",
  "Open source: " + projects.map((p) => p.nameWithOwner).join(", "),
  ...activity.map((e) => e.action + " " + e.label),
].join(" · ");
writeFileSync(
  "README.md",
  `<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/profile-dark-mobile.svg">
  <source media="(max-width: 600px)" srcset="assets/profile-light-mobile.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/profile-dark.svg">
  <img width="100%" src="assets/profile-light.svg" alt="${alt}">
</picture>
`,
);
