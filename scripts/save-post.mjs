import { mkdirSync, writeFileSync } from "node:fs";

const {POST, GITHUB_RUN_ID, GITHUB_ACTOR, GITHUB_TRIGGERING_ACTOR, GITHUB_REF, GITHUB_REPOSITORY} = process.env;
if (GITHUB_ACTOR !== "NikhilMahalingam" || GITHUB_TRIGGERING_ACTOR !== GITHUB_ACTOR ||
    GITHUB_REF !== "refs/heads/main" || GITHUB_REPOSITORY !== "NikhilMahalingam/NewPortfolio" ||
    !/^\d+$/.test(GITHUB_RUN_ID)) {
  throw new Error("Owner dispatch on main required");
}
const text = JSON.parse(POST);
if (typeof text !== "string" || !/^# \S/.test(text) || POST.length > 60000) {
  throw new Error("Copy the post from Draft studio with a # Title on line one.");
}
const id = new Date().toISOString().slice(0,10) + "-" + GITHUB_RUN_ID;
mkdirSync("src/posts", {recursive:true});
writeFileSync("src/posts/" + id + ".json", JSON.stringify({id,text},null,2)+"\n", {flag:"wx"});
