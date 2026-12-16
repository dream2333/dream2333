import { test } from "node:test";
import assert from "node:assert/strict";
import { timeline, user, topProjects } from "./data.js";

const review = {
  type: "PullRequestReviewEvent",
  public: true,
  actor: { login: user },
  repo: { name: "a/b" },
  created_at: "2026-01-02T00:00:00Z",
  payload: { pull_request: { number: 13 } },
};
test("hide private, foreign and profile events, including malformed links", () => {
  assert.deepEqual(
    timeline([
      { ...review, public: false },
      { ...review, actor: { login: "other" } },
      { ...review, repo: { name: user + "/" + user } },
      { ...review, repo: { name: "malicious/](url)" } },
    ]),
    [],
  );
});
test("deduplicate compact reviews and link directly to the PR", () => {
  assert.deepEqual(timeline([review, review]), [
    {
      action: "Reviewed",
      date: "2026-01-02",
      label: "a/b#13",
      url: "https://github.com/a/b/pull/13",
    },
  ]);
});
test("accept compact push events without messages and cap the feed", () => {
  const head = "a".repeat(40);
  const rows = timeline(
    Array.from({ length: 5 }, (_, i) => ({
      ...review,
      type: "PushEvent",
      repo: { name: "a/repo" + i },
      payload: { head },
    })),
  );
  assert.equal(rows.length, 3);
  assert.equal(rows[0].url, "https://github.com/a/repo0/commit/" + head);
});
test("rank all submitted PRs before limiting projects, then compare merged counts and stars", () => {
  const submissions = (
    nameWithOwner: string,
    stargazerCount: number,
    states: boolean[],
  ) =>
    states.map((merged) => ({
      merged,
      repository: { nameWithOwner, stargazerCount },
    }));
  const result = topProjects([
    ...submissions("a/popular", 100000, [true]),
    ...submissions("a/four", 1, [false, true, true, true]),
    ...submissions("a/six", 2, [false, false, false, false, false, true]),
    ...submissions("a/three", 4, [true, true, true]),
    ...submissions("a/two", 1, [true, true]),
    ...submissions("a/open", 20, [false, false]),
  ]);
  assert.deepEqual(
    result.map((r) => [r.nameWithOwner, r.submitted]),
    [
      ["a/six", 6],
      ["a/four", 4],
      ["a/three", 3],
      ["a/two", 2],
      ["a/open", 2],
    ],
  );
});
