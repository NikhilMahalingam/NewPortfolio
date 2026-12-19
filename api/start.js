import process from "node:process";
import {createApp} from "./blog.js";

const url = new URL(process.env.SITE_URL);
const port = Number(process.env.PORT || url.port || 3000);
createApp(process.env).listen(port,"127.0.0.1",()=>{
  console.log("Portfolio listening on 127.0.0.1 port "+port+" for "+url.origin);
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET)
    console.warn("Add GitHub App credentials to .env and restart to enable sign-in.");
});
