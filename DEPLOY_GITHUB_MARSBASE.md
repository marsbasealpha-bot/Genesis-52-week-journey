# Deploying Genesis: The 56-Day Odyssey to GitHub & Cloudflare Pages (`marsbase.win`)

This project is pre-configured for **GitHub → Cloudflare Pages → `marsbase.win`**:
- Every static file (including the embryology video) is under Cloudflare Pages' **25 MiB single-file limit** and optimized with `+faststart` for instant web streaming.
- All video, audio, and script paths use relative `./` URLs (`vite.config.ts` `base: './'`).
- `wrangler.jsonc` and `public/_headers` are included so Cloudflare Pages builds automatically and allows clean embedding on `marsbase.win`.

---

## Step 1: Push the App to GitHub

1. Click **Save to GitHub** in Google AI Studio's top-right toolbar and push to a new repo (e.g., `genesis-56-day-odyssey`, branch `main`).
   - *Or download the zip and run:*
     ```bash
     git init && git branch -M main
     git add . && git commit -m "Initial commit: Genesis 56-Day Odyssey"
     git remote add origin https://github.com/YOUR_GITHUB_USERNAME/genesis-56-day-odyssey.git
     git push -u origin main
     ```

---

## Step 2: Connect GitHub to Cloudflare Pages

1. Log in to the **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your `genesis-56-day-odyssey` repository and click **Begin setup**.
3. Enter these exact build settings:
   - **Production branch:** `main`
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - *(Optional environment variable if needed: `NODE_VERSION` = `22`)*
4. Click **Save and Deploy**. Cloudflare will build and publish the game at `https://genesis-56-day-odyssey.pages.dev` (and auto-redeploy on every future GitHub push!).

---

## Step 3: Make It Accessible on `marsbase.win`

### Option A: Subdomain (`genesis.marsbase.win`) — Recommended (1-Click on Cloudflare, keeps your existing `marsbase.win` homepage)
1. Open your Cloudflare Pages project → **Custom domains** → **Set up a custom domain**.
2. Enter **`genesis.marsbase.win`** and click **Continue** → **Activate domain**.
   - Because `marsbase.win` is on Cloudflare, Cloudflare automatically creates the proxied `CNAME` DNS record and SSL certificate for you.
3. On your main `marsbase.win` page, add a link or button pointing to **`https://genesis.marsbase.win/`**.

### Option B: Embed Directly on Your `marsbase.win` Web Page
Paste this responsive embed block anywhere on `marsbase.win` (`public/_headers` already authorizes `marsbase.win` as a `frame-ancestor`):

```html
<section style="max-width: 1200px; margin: 24px auto;">
  <iframe
    src="https://genesis.marsbase.win/"
    title="Genesis: The 56-Day Odyssey"
    style="width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 12px;"
    allow="autoplay; fullscreen"
    allowfullscreen
  ></iframe>
  <p style="text-align: right; margin-top: 8px;">
    <a href="https://genesis.marsbase.win/" target="_blank" rel="noopener">
      Launch Genesis: The 56-Day Odyssey Fullscreen →
    </a>
  </p>
</section>
```

### Option C: Direct CLI Deploy via Wrangler (No GitHub Wait)
If you ever want to deploy straight from your terminal:
```bash
npm install
npm run build
npx wrangler pages deploy dist --project-name=genesis-56-day-odyssey
```
