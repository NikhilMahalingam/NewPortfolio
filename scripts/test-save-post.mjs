import { spawnSync } from "node:child_process";
import { strict as assert } from "node:assert";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cwd = mkdtempSync(join(tmpdir(), "post-test-"));
const script = fileURLToPath(new URL("./save-post.mjs", import.meta.url));
const text = "# Test\n\n$x$\n\n:::heat";
const owner = "NikhilMahalingam";
function run(overrides) {
  const env = {...process.env, GITHUB_ACTOR:owner, GITHUB_TRIGGERING_ACTOR:owner,
    GITHUB_RUN_ID:"123", GITHUB_REF:"refs/heads/main",
    GITHUB_REPOSITORY:owner+"/NewPortfolio", POST:JSON.stringify(text), ...overrides};
  return spawnSync(process.execPath,[script],{cwd,env}).status;
}
for (const invalid of [{GITHUB_ACTOR:"other"}, {GITHUB_TRIGGERING_ACTOR:"other"},
  {GITHUB_REF:"refs/heads/dev"}, {POST:"bad"}, {POST:'"no heading"'}]) {
  assert.equal(run(invalid),1);
}
assert.equal(run({}),0);
assert.equal(run({}),1);
const dir = join(cwd,"src/posts");
assert.equal(JSON.parse(readFileSync(join(dir,readdirSync(dir)[0]))).text,text);
console.log("Publish checks passed");
