import { Buffer } from "node:buffer";
import express from "express";
import { fileURLToPath } from "node:url";
import { EncryptJWT, jwtDecrypt, base64url } from "jose";


const repo = "/repos/NikhilMahalingam/NewPortfolio";
const encoder = new TextEncoder();
async function github(path, token, options = {}) {
  return fetch("https://api.github.com"+path, {
    ...options, signal:AbortSignal.timeout(10000), redirect:"error",
    headers: { Authorization:"Bearer "+token, "User-Agent":"NM-Blog",
      Accept:"application/vnd.github+json", "Content-Type":"application/json" },
  });
}

async function owner(token) {
  if (!token) return false;
  const user = await github("/user",token);
  return user.ok && (await user.json()).id === 66707412;
}

export function createApp(env) {
  const site = new URL(env.SITE_URL).origin;
  const secure = site.startsWith("https://");
  if (!secure && !["localhost","127.0.0.1"].includes(new URL(site).hostname)) {
    throw new Error("Use HTTPS outside localhost");
  }
  const key = base64url.decode(env.SESSION_KEY);
  if (key.length!==32) throw new Error("SESSION_KEY must be 32 random bytes in base64url");
  const session = secure ? "__Host-blog" : "local-blog";
  const flow = secure ? "__Host-flow" : "local-flow";
  const callback = site+"/api/blog";
  const app = express();
  app.disable("x-powered-by");
  app.use((req,res,next)=>{
    res.set({"Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"});
    if (req.get("host")!==new URL(site).host) return res.sendStatus(403);
    next();
  });
  app.all("/api/blog", express.json({limit:300000}), async (request,res)=>{
    res.set("Cache-Control","no-store");
    const action = request.query.action ?? "callback";
    const searchParams = new URL(request.originalUrl,site).searchParams;
    const send = (status,data)=>res.status(status).json(data);
    const redirect = url=>res.redirect(303,url);
    const cookie = (name,value,seconds)=>res.cookie(name,value,{
      secure,httpOnly:true,sameSite:"lax",path:"/",maxAge:seconds*1000,
    });
    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return send(503,{});
    const seal = (audience,data,ttl) => new EncryptJWT(data)
      .setProtectedHeader({alg:"dir",enc:"A256GCM"}).setAudience(audience)
      .setExpirationTime(Math.floor(Date.now()/1000)+ttl).encrypt(key);
    async function read(name) {
      const value = request.get("Cookie")?.split(/;\s*/).find(v=>v.startsWith(name+"="));
      if (!value) return {};
      try {
        return (await jwtDecrypt(value.slice(name.length+1),key,{
          audience:name, keyManagementAlgorithms:["dir"],contentEncryptionAlgorithms:["A256GCM"],
        })).payload;
      } catch { return {}; }
    }

    if (request.method==="GET" && action==="login") {
      const state = crypto.randomUUID();
      const verifier = base64url.encode(crypto.getRandomValues(new Uint8Array(32)));
      const challenge = base64url.encode(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(verifier))));
      cookie(flow,await seal(flow,{state,verifier},600),600);
      return redirect("https://github.com/login/oauth/authorize?"+new URLSearchParams({
        client_id:env.GITHUB_CLIENT_ID,redirect_uri:callback,state,
        code_challenge:challenge,code_challenge_method:"S256",
      }));
    }
    if (request.method==="GET" && action==="callback") {
      const {state,verifier} = await read(flow);
      cookie(flow,"",0);
      const code = searchParams.get("code");
      if (!code || !state || state!==searchParams.get("state")) return redirect(site+"/#blog/denied");
      const response = await fetch("https://github.com/login/oauth/access_token",{
        method:"POST",signal:AbortSignal.timeout(10000),redirect:"error",headers:{Accept:"application/json"},
        body:new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,
          code,redirect_uri:callback,code_verifier:verifier}),
      });
      const token = response.ok && (await response.json()).access_token;
      if (!await owner(token)) return redirect(site+"/#blog/denied");
      cookie(session,await seal(session,{token},3600),3600);
      return redirect(site+"/#blog/write");
    }

    if (request.method==="POST" && request.get("Origin")!==site) return send(403,{});
    if (request.method==="POST" && request.get("Content-Type")!=="application/json") return send(415,{});
    if (request.method==="POST" && action==="logout") {
      cookie(session,"",0);
      return send(200,{owner:false});
    }
    const {token} = await read(session);
    const allowed = await owner(token);
    if (request.method==="GET" && action==="session") return send(200,{owner:allowed});
    if (!allowed) return send(401,{});
    if (request.method!=="POST" || action!=="posts") return send(404,{});
    const {text,date="",author="",coauthors=[]} = request.body ?? {};
    const validDate = typeof date==="string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
    if (date!=="" && !validDate) return send(400,{});
    if (typeof author!=="string" || author.length>100 || !Array.isArray(coauthors)
        || coauthors.some(name=>typeof name!=="string") || coauthors.join(",").length>500)
      return send(400,{});
    if (typeof text!=="string" || !/^# \S/.test(text) || text.length>60000) return send(400,{});
    // Identical retries on the same day resolve to the same create-only path.
    const digest = await crypto.subtle.digest("SHA-256",encoder.encode(text));
    const id = new Date().toISOString().slice(0,10)+"-"+base64url.encode(new Uint8Array(digest)).slice(0,16);
    const content = JSON.stringify({id,text,date:date || id.slice(0,10),author:author.trim(),
      coauthors:coauthors.map(name=>name.trim()).filter(Boolean)},null,2)+"\n";
    const result = await github(repo+"/contents/src/posts/"+id+".json",token,{
      method:"PUT",body:JSON.stringify({branch:"main",message:"Publish blog post "+id,
        content:Buffer.from(content).toString("base64")}),
    });
    if (result.status===201) return send(201,{id});
    return send([409,422].includes(result.status)?409:502,{});
  });
  app.use(express.static(fileURLToPath(new URL("../dist/",import.meta.url)),{dotfiles:"deny"}));
  app.use((error,req,res,next)=>{
    if (res.headersSent) return next(error);
    res.status([400,413,415].includes(error.status)?error.status:503).json({});
  });
  return app;
}
