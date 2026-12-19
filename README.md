# Portfolio and private blog editor

The public site stays on GitHub Pages. Run the Node server locally to use GitHub sign-in and publish without a hosted backend. Requires Node 24+ and npm.

## One-time setup

1. Create a [private GitHub App](https://github.com/settings/apps/new) under NikhilMahalingam. Use homepage `https://nikhilmahalingam.com` and callback `http://127.0.0.1:3000/api/blog`. Disable the webhook. Grant repository Contents read and write, leave other optional permissions off, and install it only on NewPortfolio. The app uses user authorization, so no installation private key is needed.
2. If .env already exists, keep it. Otherwise copy .env.example to .env and generate SESSION_KEY with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. Fill GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env from the app settings. Use the Client ID, not the numeric App ID. Keep the file private. Never prefix secrets with VITE_.
4. Run `npm ci`, `npm run build`, then `npm start`. Restart after changing .env. Visit [the local blog](http://127.0.0.1:3000/#blog) using this exact host and select Sign in with GitHub. Sessions last one hour. The numeric owner ID is checked by the server.

## Publishing

Start with a # heading. Use $x$ inline or $$ on lines around a display equation. Insert :::heat or :::wave as a separate paragraph. The editor saves a draft in local storage on this browser, which survives logout. Use a private OS profile on shared machines.

Publish post creates a JSON file in src/posts on GitHub main. The normal push deployment rebuilds the public site automatically. Repository rules must allow the owner to commit to main. Pull main and rebuild to refresh the local copy after publishing. Edit or remove a JSON file in Git to revise or withdraw a post.

Use `npm test` for mocked GitHub integration checks and `npm run lint` for lint. Vite dev and preview alone do not run the authentication server.

## Optional live hosting

To serve the editor online, run npm start behind a TLS reverse proxy preserving the Host header. Set SITE_URL to the exact HTTPS origin and update the GitHub App callback to that origin plus /api/blog. Serve the normal build there. The Pages workflow builds with VITE_STATIC_PAGES=true to skip authentication on static hosting.
