# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
## Writing a post

Open /#blog/write. The editor saves one draft in local storage on this browser and origin. The sample is a demo. Replace it with a Markdown document starting with a single # heading. Use $x$ inline or put $$ on lines above and below a display equation. Insert :::heat or :::wave on a separate paragraph for an interactive diagram. Markdown images use standard ![description](https://example.org/image.webp) syntax. Raw HTML and scripts are disabled.

After this branch is merged into main, choose Copy post, then Open GitHub. Sign in as NikhilMahalingam. Run the deployment workflow on main and paste the copied JSON string into Post. Leave Post empty for an ordinary redeployment. The encoded post limit is 60,000 characters. Only submit content intended for public release.

The workflow commits a JSON file to src/posts and builds that revision. It needs Actions write access to contents and permission to push to main. Limit direct writes and workflow changes to trusted accounts. A failed deployment after a successful commit should be retried with an empty Post to avoid duplicates. Edit or remove the corresponding JSON file in the repository to update or withdraw a post.

Run node scripts/test-save-post.mjs to check the publishing script locally.
