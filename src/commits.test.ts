import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

function run(incomplete = false) {
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    let calls=0
    global.fetch=async url=>{
      if(url.endsWith('/user'))return Response.json({login:"dream2333"})
      if(url.endsWith("/graphql"))return Response.json({data:{viewer:{repositories:{pageInfo:{hasNextPage:false},nodes:[{languages:{edges:[{size:7973524,node:{name:"Rust"}}]}}]}}}})
      const params=new URL(url).searchParams
      if(!params.get("q").startsWith("author:dream2333 author-date:")||params.has("is"))throw Error("unexpected search")
      return Response.json({total_count:++calls===1?1679:114,incomplete_results:${incomplete},items:[{message:"secret text"}]})
    }
    await import("./src/commits.mjs")
  `,
    ],
    { encoding: "utf8", env: { METRICS_TOKEN: "fake" } },
  );
}
test("export only aggregate commit counts", () => {
  const child = run();
  assert.equal(child.status, 0);
  assert.match(
    child.stdout,
    /^YEAR_COMMITS=1679\nMONTH_COMMITS=114\nLANGUAGE_SHARES=/,
  );
  assert.deepEqual(
    JSON.parse(
      Buffer.from(
        child.stdout.split("LANGUAGE_SHARES=")[1],
        "base64",
      ).toString(),
    ),
    [
      ["Rust", 100],
      ["Other", 0],
    ],
  );
});
test("never publish partial search results", () => {
  const child = run(true);
  assert.notEqual(child.status, 0);
  assert.equal(child.stdout, "");
});
