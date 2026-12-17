# Shared Documents

A small Cloudflare Worker that lists and displays single-page HTML documents stored in an R2 bucket.

- Sidebar lists every `.html` / `.htm` object in the bucket; selecting one loads it in the viewer.
- Toolbar: zoom out / reset / zoom in, back-to-top, and a light/dark theme toggle (dark by default).
- Documents are served sandboxed; external links open in a new tab.
- No built-in authentication or admin UI. Protect it with a Cloudflare Access policy if needed.

## Deploy to your Cloudflare account

Requirements: Node.js 18+ and a Cloudflare account.

1. Install dependencies and log in:
   ```
   npm install
   npx wrangler login
   ```
2. Create the R2 bucket (or change `bucket_name` in `wrangler.toml` to an existing one):
   ```
   npx wrangler r2 bucket create user-manual-docs
   ```
3. Deploy:
   ```
   npx wrangler deploy
   ```
   If you have several accounts, set `CLOUDFLARE_ACCOUNT_ID` first. Wrangler prints the `*.workers.dev` URL.

## Manage documents

Upload, replace or remove files directly in the bucket. The file name becomes the title (`Getting-Started.html` is shown as "Getting Started").

```
npx wrangler r2 object put user-manual-docs/Getting-Started.html --file ./Getting-Started.html --remote
npx wrangler r2 object delete user-manual-docs/Getting-Started.html --remote
```

You can also manage objects from the Cloudflare dashboard (R2 > bucket > Objects).

## Optional

- **Logo:** put `logo.svg` (or `logo.png`) in `public/` and redeploy.
- **Restrict access:** in Zero Trust > Access > Applications, add a self-hosted application for the Worker's hostname with the policy you want. The app itself needs no changes.
- **Custom domain:** add it under the Worker's Settings > Domains & Routes.

## Local development

```
npx wrangler dev
```
Local dev uses a local R2 simulation; add test files with `wrangler r2 object put ... --local`.
