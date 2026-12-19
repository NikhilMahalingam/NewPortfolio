import { useEffect, useState } from "react";

export const api = "/api/blog?action=";
export function request(action, data) {
  return fetch(api + action, {
    credentials:"include", cache:"no-store", redirect:"error",
    signal:AbortSignal.timeout(15000),
    ...(data && {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data)}),
  });
}

export function useBlogAuth() {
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
  },[]);
  async function logout() {
    setAuth("checking");
    try {
      if (!(await request("logout",{})).ok) throw new Error();
      setAuth("guest");
      location.hash = "blog";
    } catch { setAuth("logout-error"); }
  }
  return {auth,logout,expire:()=>setAuth("guest")};
}
