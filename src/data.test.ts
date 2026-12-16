import { test } from "node:test";
import assert from "node:assert/strict";
import { timeline, user } from "./data.js";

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
