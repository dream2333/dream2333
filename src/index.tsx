import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { load, selected, contributions, user, type Snapshot } from "./data.js";
import { orbit } from "./art.js";

const data: Snapshot = process.argv.includes("--offline")
  ? JSON.parse(readFileSync("snapshot.json", "utf8"))
  : await load();
const { repos, weeks, merged, activity } = data;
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
const previews = new Map<string, string[]>();
const preview = process.argv.includes("--preview");
if (preview) mkdirSync(".preview", { recursive: true });
for (const dark of [true, false])
  for (const mobile of [false, true]) {
    const mode = (dark ? "dark" : "light") + (mobile ? "-mobile" : "");
    const W = mobile ? 400 : 880,
      p = mobile ? 20 : 32;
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
      if (preview) previews.set(mode, [...(previews.get(mode) ?? []), svg]);
      items.length = 0;
      shapes = "";
    }
    shapes += orbit(
      mobile ? 200 : 657,
      mobile ? 106 : 114,
      mobile ? 0.65 : 0.75,
      dark,
    );
    const y = mobile ? 246 : 50;
    for (let j = 0; j < 3; j++)
      shapes += `<path d="M${p + j * 6} ${y + 15}l6 -13" stroke="${mint}" stroke-width="3"/>`;
    text(p + 30, y, "DATA ENGINEER", 14, mint, 500, true);
    text(p, y + 24, user, mobile ? 54 : 73, ink, 700);
    text(
      p,
      y + (mobile ? 101 : 127),
      "Reverse engineering · Web scraping",
      mobile ? 18 : 21,
      ink,
    );
    text(
      p,
      y + (mobile ? 129 : 157),
      "Data pipelines & ETL",
      mobile ? 18 : 21,
      muted,
    );
    await save("profile", mobile ? 422 : 268);

    const metrics = [
      [total.toLocaleString("en-US"), "Contributions · 1y"],
      [String(stars), "Stars earned"],
      [String(merged), "External PRs merged"],
      [String(repos.length), "Original repos"],
    ];
    metrics.forEach(([n, label], i) => {
      const x = p + (i % (mobile ? 2 : 4)) * (mobile ? 190 : 212),
        top = mobile ? 18 + Math.floor(i / 2) * 75 : 23;
      text(x, top, n, mobile ? 30 : 35, ink, 700);
      text(x, top + (mobile ? 37 : 44), label, mobile ? 14 : 16, muted);
    });
    const heat = mobile ? 183 : 112,
      step = (W - p * 2) / weeks.length;
    const shades = dark
      ? ["#1c2a3e", "#17505a", "#16867e", "#26b8a2", "#79f1d5"]
      : ["#e0e8f2", "#ade8dd", "#61cbbb", "#1caa99", "#007c70"];
    weeks.forEach((week, i) =>
      week.contributionDays.forEach(({ weekday, contributionCount: n }) => {
        rect(
          p + i * step,
          heat + weekday * step,
          step * 0.81,
          step * 0.81,
          shades[n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4],
          step * 0.16,
        );
      }),
    );
    const ly = heat + Math.round(step * 7) + 25;
    text(p, ly, "Languages", mobile ? 17 : 19, ink, 700);
    text(
      W - p - (mobile ? 151 : 167),
      ly + 3,
      "By public code size",
      mobile ? 13 : 14,
      muted,
      500,
      true,
    );
    let x = p;
    const top = ranked.slice(0, 4);
    top.push(["Other", bytes - top.reduce((n, e) => n + e[1], 0)]);
    top.forEach(([name, size], i) => {
      const w = ((W - 2 * p) * size) / bytes;
      rect(x, ly + 36, Math.max(0, w - 2), 8, colors[i], 3);
      x += w;
      const left = mobile ? p + (i % 2) * 187 : [32, 225, 392, 586, 736][i],
        line = ly + 60 + (mobile ? Math.floor(i / 2) * 26 : 0);
      rect(left, line + 5, 9, 9, colors[i], 5);
      text(
        left + 16,
        line,
        name + " " + Math.round((size / bytes) * 100) + "%",
        mobile ? 14 : 15,
        ink,
      );
    });
    await save("overview", ly + (mobile ? 151 : 105));
    for (const external of [true, false]) {
      for (let i = 0; i < 3; i++) {
        const [repo, num, summary] = contributions[i];
        const [name, description] = selected[i];
        const project = repos.find((r) => r.name === name);
        if (!project) throw Error("Missing public project " + name);
        const accent = external ? purple : colors[i],
          icon = external
            ? "M6 6v14M6 7c0 7 8 6 11 11"
            : "M9 6l-6 6 6 6M15 6l6 6-6 6";
        const X = mobile ? 20 : 87;
        if (!mobile) {
          rect(p, 22, 40, 40, edge, 12);
          shapes += `<g transform="translate(40 30)" stroke="${accent}" stroke-width="1.8" fill="none" stroke-linejoin="round"><path d="${icon}"/>${external ? '<circle cx="6" cy="4" r="2.5"/><circle cx="18" cy="20" r="2.5"/>' : ""}</g>`;
        }
        text(X, 16, external ? repo : name, mobile ? 18 : 21, ink, 700);
        text(
          X,
          mobile ? 48 : 46,
          external ? summary : description,
          mobile ? 14 : 16,
          muted,
        );
        if (external)
          text(
            W - (mobile ? 85 : 162),
            20,
            (mobile ? "" : "MERGED  ") + "#" + num,
            14,
            purple,
            500,
            true,
          );
        else {
          if (!mobile)
            text(
              W - 208,
              32,
              project.primaryLanguage?.name ?? "",
              16,
              accent,
              500,
              true,
            );
          shapes += `<path transform="translate(${W - (mobile ? 70 : 89)} ${mobile ? 20 : 33})" d="M9 0l2.7 5.8 6.3.8-4.6 4.5 1.2 6.3L9 14.3l-5.6 3.1 1.2-6.3L0 6.6l6.3-.8Z" fill="${dark ? "#ffd898" : "#ab6200"}"/>`;
          text(
            W - (mobile ? 47 : 64),
            mobile ? 18 : 31,
            String(project.stargazerCount),
            16,
            ink,
            700,
          );
        }
        await save((external ? "pr" : "repo") + i, 84);
      }
    }
  }
function picture(name: string, alt: string, url?: string) {
  const path = "assets/" + name + "-";
  const img = `<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="${path}dark-mobile.svg">
  <source media="(max-width: 600px)" srcset="${path}light-mobile.svg">
  <source media="(prefers-color-scheme: dark)" srcset="${path}dark.svg">
  <img width="100%" src="${path}light.svg" alt="${alt}">
</picture>`;
  return url ? `<p><a href="${url}">${img}</a></p>` : img;
}
const parts = [
  picture(
    "profile",
    "dream2333 · Data engineer · Reverse engineering, web scraping and ETL",
  ),
  picture(
    "overview",
    `${total} contributions over the last year · ${stars} stars · ${merged} external PRs merged · ${repos.length} original repos`,
  ),
  "## Open source contributions",
  ...contributions.map(([repo, n, s], i) =>
    picture(
      "pr" + i,
      repo + " #" + n + " · " + s,
      `https://github.com/${repo}/pull/${n}`,
    ),
  ),
  "## Selected projects",
  ...selected.map(([name, s], i) =>
    picture("repo" + i, name + " · " + s, `https://github.com/${user}/${name}`),
  ),
];
if (activity.length)
  parts.push(
    "## Recent activity",
    activity
      .map((e) => `- \`${e.date}\`  ${e.action} [${e.label}](${e.url})`)
      .join("\n"),
  );
writeFileSync("README.md", parts.join("\n\n") + "\n");
for (const [mode, svgs] of previews) {
  const w = mode.includes("mobile") ? 400 : 880;
  let y = 0;
  const body = svgs
    .map((s, i) => {
      if (i === 2 || i === 5) y += 24;
      const tag = s
        .replaceAll("frame", "frame" + i)
        .replace("<svg ", `<svg y="${y}" `);
      y += Number(s.match(/height="(\d+)"/)![1]) + 10;
      return tag;
    })
    .join("");
  const image = new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${y}"><rect width="100%" height="100%" fill="${mode.includes("dark") ? "#0d1117" : "white"}"/>${body}</svg>`,
  );
  writeFileSync(".preview/" + mode + ".png", image.render().asPng());
}
