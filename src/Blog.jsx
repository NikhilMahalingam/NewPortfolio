import { useEffect, useId, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

const posts = Object.values(import.meta.glob("./posts/*.json", { eager:true, import:"default" }))
  .sort((a,b) => b.id.localeCompare(a.id));
const api = "/api/blog?action=";
function request(action, data) {
  return fetch(api + action, {
    credentials:"include", cache:"no-store", redirect:"error",
    signal:AbortSignal.timeout(15000),
    ...(data && {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data)}),
  });
}
const sample = String.raw`# How heat smooths a wave

The heat equation describes how a temperature profile changes over time. In one dimension, with diffusivity $1$, it takes the form

$$
\frac{\partial u}{\partial t} = \frac{\partial^2 u}{\partial x^2}.
$$

Start with a sine wave. Drag the time slider and watch what happens to its peaks.

:::heat

The shape stays the same, but the amplitude drops. For this initial condition the solution is $u(x,t)=e^{-t}\sin(x)$.`;

function Plot({ type }) {
  const gradient = useId();
  const [value, setValue] = useState(type === "heat" ? 0.3 : 2);
  const heat = type === "heat";
  const points = Array.from({length:501}, (_,i) => {
    const x = i / 500 * Math.PI * 2;
    const y = heat ? Math.exp(-value)*Math.sin(x) : Math.sin(value*x);
    return i + "," + (100 - 90*y);
  });
  return <figure>
    <svg viewBox="0 0 500 200" role="img" aria-label={heat ? "Decaying sine wave" : "Variable frequency sine wave"}>
      <defs><linearGradient id={gradient} x2="0%" y2="100%">
        {["#ff8500","#ff007f","#6a00ff","#001cff"].map((c,i) =>
          <stop key={c} offset={i/3} stopColor={c} />)}
      </linearGradient></defs>
      <path d="M0 100H500 M250 0V200" stroke="#ccc"/>
      <polyline points={points.join(" ")} stroke={"url(#"+gradient+")"} strokeWidth="3" fill="none"/>
    </svg>
    <label className="kicker">{heat ? "Time" : "Frequency"} / {value}
      <input type="range" min="0" max={heat ? 5 : 10} step=".05" value={value}
        onChange={e => setValue(e.target.valueAsNumber)} />
    </label>
  </figure>;
}

function Paragraph({children}) {
  if (children === ":::heat" || children === ":::wave") return <Plot type={children.slice(3)} />;
  return <p>{children}</p>;
}

function Body({text}) {
  return <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[[rehypeKatex,{trust:false,maxSize:10}]]}
    components={{p:Paragraph}}>{text}</Markdown>;
}

function Editor({onExpire}) {
  const [busy,setBusy] = useState(false);
  const [published,setPublished] = useState("");
  const [draft,setDraft] = useState(() => localStorage.getItem("nm-draft") ?? sample);
  const [message,setMessage] = useState("");
  const input = useRef(null);
  function insert(type) {
    const field = input.current;
    const block = "\n\n:::" + type + "\n\n";
    const end = field.selectionEnd;
    update(draft.slice(0,end) + block + draft.slice(end));
    field.focus();
    requestAnimationFrame(() => field.setSelectionRange(end + block.length,end + block.length));
  }
  function update(value) {
    setDraft(value);
    setMessage("");
    localStorage.setItem("nm-draft",value);
  }
  async function publish() {
    if (busy || !window.confirm("Publish this post publicly on nikhilmahalingam.com?")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await request("posts",{text:draft});
      if (response.status===401) return onExpire();
      if (response.status===409) return setMessage("Check GitHub for an existing post or a conflicting change.");
      if (response.status!==201) throw new Error();
      const {id} = await response.json();
      setPublished(id);
      localStorage.removeItem("nm-draft");
    } catch {
      setMessage("Publication could not be confirmed. Check the repository before retrying. Your draft is still here.");
    } finally { setBusy(false); }
  }
  if (published) return <article role="status">
    <h2>Post saved to GitHub.</h2>
    <p>Pages is rebuilding. Once it finishes, reload to see your post.</p>
    <code>https://nikhilmahalingam.com/#blog/{published}</code>
  </article>;
  return <>
    <div className="studio-grid"><div>
    <h2>Draft a post</h2>
    <p>Saved in this browser. Start with # Title. Use $…$ for inline math and $$ on separate lines for equations. Only Nikhil can publish through GitHub.</p>
    <button disabled={busy} onClick={()=>insert("heat")}>+ Heat decay</button>{" "}
    <button disabled={busy} onClick={()=>insert("wave")}>+ Wave</button>
    <textarea disabled={busy} ref={input} aria-label="Markdown draft" rows="14" value={draft} onChange={e=>update(e.target.value)}/>
    <button disabled={busy || !/^# \S/.test(draft) || draft.length>60000} onClick={publish}>
      {busy ? "Publishing…" : "Publish post ↗"}
    </button>
    <p role="status">{draft.length>60000 ? "Limit 60,000 characters." : message}</p>
    </div><article><span className="kicker">Live preview</span><Body text={draft}/></article></div>
  </>;
}

export default function Blog({route}) {
  const slug = route.split("/")[1];
  const [auth,setAuth] = useState("checking");
  useEffect(() => {
    if (import.meta.env.VITE_STATIC_PAGES==="true") return;
    let active = true;
    let latest = 0;
    async function check() {
      const version = ++latest;
      let next = "offline";
      try {
        const res = await request("session");
        if (res.ok) next = (await res.json()).owner===true ? "owner" : "guest";
      } catch { /* Leave the public blog readable during an outage. */ }
      if (active && latest===version) setAuth(next);
    }
    check();
    const timer = setInterval(check,60000);
    window.addEventListener("focus",check);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus",check);
    };
  },[slug]);
  async function logout() {
    setAuth("checking");
    try {
      if (!(await request("logout",{})).ok) throw new Error();
      setAuth("guest");
      location.hash = "blog";
    } catch { setAuth("logout-error"); }
  }
  const owner = auth==="owner";
  const controls = import.meta.env.VITE_STATIC_PAGES==="true" ? null : owner || auth==="logout-error" ? <>
    {owner && !slug && <a href="#blog/write">Draft studio ↗</a>}{" "}
    {auth==="logout-error" && "Could not confirm logout. "}
    <button onClick={logout}>Sign out</button>
  </> : auth==="guest" ? <a href={api+"login"}>Sign in with GitHub ↗</a> :
    <span>{auth==="checking" ? "Checking sign-in…" : "Sign-in unavailable"}</span>;
  const post = posts.find(p=>p.id===slug);
  return <section className={slug==="write" ? "reading studio" : "reading"}>
    {slug ? <><a className="kicker" href="#blog">← Blog</a>
      {slug==="write" || slug==="denied" ? controls===null ? <p>Post unavailable.</p> : <>
        <p>{slug==="denied" && "Owner authorization required. "}{controls}</p>
        {slug==="write" && owner && <Editor onExpire={()=>setAuth("guest")} />}
      </> : slug==="demo" ? <><p className="kicker">Interactive demo</p><Body text={sample}/></> :
        post ? <Body text={post.text}/> : <p>Post unavailable.</p>}</> :
      <>
        <span className="kicker">Field notes / Blog</span>
        <h1>Notes <em>& experiments.</em></h1>
        {posts.map(p=><article key={p.id}><small>{p.id.slice(0,10)}</small>
          <h2><a href={"#blog/"+p.id}>{p.text.split("\n")[0].slice(2)}</a></h2></article>)}
        <article><span className="kicker">Interactive demo / Mathematics</span>
          <h2><a href="#blog/demo">How heat smooths a wave ↗</a></h2>
          <p>Explore the heat equation with an adjustable temperature profile.</p>
        </article>
        <div className="kicker">{controls}</div>
      </>}
  </section>;
}
