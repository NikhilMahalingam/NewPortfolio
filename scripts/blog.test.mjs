import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {createApp} from "../api/blog.js";

test("OAuth, owner-only publication and logout",async t=>{
  let app, write, id=123;
  const server=createServer((req,res)=>app(req,res)).listen(0,"127.0.0.1");
  t.after(()=>server.close());
  await once(server,"listening");
  const url="http://127.0.0.1:"+server.address().port;
  app=createApp({SITE_URL:url,SESSION_KEY:Buffer.alloc(32).toString("base64url"),
    GITHUB_CLIENT_ID:"test",GITHUB_CLIENT_SECRET:"test"});
  const http=globalThis.fetch;
  const call=(action,cookie="",body,origin=url)=>http(url+"/api/blog?action="+action,{
    redirect:"manual",headers:{Cookie:cookie,Origin:origin,"Content-Type":"application/json"},
    ...(body && {method:"POST",body:JSON.stringify(body)}),
  });
  t.mock.method(globalThis,"fetch",async (endpoint,opts)=>{
    if (endpoint==="https://github.com/login/oauth/access_token"){
      assert.ok(opts.body.get("code_verifier"));
      return Response.json({access_token:"mock-secret"});
    }
    assert.equal(opts.headers.Authorization,"Bearer mock-secret");
    if (endpoint==="https://api.github.com/user") return Response.json({id});
    assert.ok(endpoint.startsWith("https://api.github.com/repos/NikhilMahalingam/NewPortfolio/contents/src/posts/"));
    assert.equal(opts.method,"PUT");
    write=JSON.parse(opts.body);
    return Response.json({},{status:201});
  });
  const login=await call("login");
  assert.equal(login.status,303);
  const params=new URL(login.headers.get("location")).searchParams;
  assert.equal(params.get("code_challenge_method"),"S256");
  const flow=login.headers.get("set-cookie").split(";")[0];
  const callback="callback&code=test&state="+params.get("state");
  assert.match((await call(callback+"x",flow)).headers.get("location"),/denied/);
  assert.match((await call(callback,flow)).headers.get("location"),/denied/);
  id=66707412;
  const response=await call(callback,flow);
  assert.match(response.headers.get("location"),/write/);
  const session=response.headers.getSetCookie().at(-1);
  assert.match(session,/HttpOnly/);
  assert.doesNotMatch(session,/mock-secret/);
  const cookie=session.split(";")[0];
  assert.equal((await (await call("session",cookie)).json()).owner,true);
  const data={date:"2026-10-03",author:"Nikhil",coauthors:["Sam","Lee"],text:"# Test 🌊\n\n$x$"};
  assert.equal((await call("posts","",data)).status,401);
  assert.equal((await call("posts",cookie+"bad",data)).status,401);
  assert.equal((await call("posts",cookie,data,"https://example.net")).status,403);
  assert.equal((await call("posts",cookie,{text:"no heading"})).status,400);
  id=123;
  assert.equal((await call("posts",cookie,data)).status,401);
  assert.equal(write,undefined);
  id=66707412;
  assert.equal((await call("posts",cookie,{...data,date:"2026-02-31"})).status,400);
  assert.equal((await call("posts",cookie,{...data,coauthors:[{}]})).status,400);
  id=66707412;
  assert.equal((await call("posts",cookie,data)).status,201);
  assert.equal(write.branch,"main");
  const post=JSON.parse(Buffer.from(write.content,"base64"));
  assert.deepEqual(post,{id:post.id,...data});
  assert.match((await call("logout",cookie,{})).headers.get("set-cookie"),/Max-Age=0/);
  assert.equal((await http(url+"/.env")).status,404);
});
