# Publishing Genesis: The 56-Day Odyssey to GitHub & marsbase.win

This project is pre-configured with relative asset paths (`base: './'` + `assetUrl(...)`) and an automated GitHub Pages workflow (`.github/workflows/deploy.yml`) so it works identically on GitHub Pages, a `marsbase.win` subdomain, or embedded inside your `marsbase.win` web page.

---

## Step 1: Move the App to GitHub

### Option A (Fastest — Inside Google AI Studio)
1. Click the **Save to GitHub** (GitHub icon) button in the top-right toolbar of Google AI Studio.
2. Sign in to your GitHub account, create a new repository (for example, `genesis-56-day-odyssey`), and push to the `main` branch.

### Option B (Manual Push from Your Computer)
1. Click **Download app** (zip) in Google AI Studio and unzip it on your computer.
2. Create an empty repository on GitHub (e.g., `genesis-56-day-odyssey`), then run inside the unzipped folder:

```bash
git init
git branch -M main
git add .
git commit -m "Initial commit: Genesis 56-Day Odyssey"
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/genesis-56-day-odyssey.git
git push -u origin main
```

---

## Step 2: Enable GitHub Pages (Auto-Deploy)

1. Open your GitHub repository → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Wait ~1 minute for the **Deploy Genesis 56-Day Odyssey to GitHub Pages** workflow under the **Actions** tab to turn green.
4. Your live game URL will appear at:
   `https://YOUR_GITHUB_USERNAME.github.io/genesis-56-day-odyssey/`

---

## Step 3: Make It Accessible on `marsbase.win`

Choose whichever setup fits your existing `marsbase.win` website best:

### Option 1: Dedicated Subdomain (`genesis.marsbase.win`) — Recommended (Keeps your existing `marsbase.win` homepage intact)
1. In your DNS provider for `marsbase.win` (Cloudflare, Namecheap, Porkbun, etc.), add a DNS record:
   - **Type:** `CNAME`
   - **Name / Host:** `genesis`
   - **Target / Value:** `YOUR_GITHUB_USERNAME.github.io`
2. In your GitHub repo → **Settings** → **Pages** → **Custom domain**, enter `genesis.marsbase.win`, click **Save**, and enable **Enforce HTTPS**.
3. On your main `marsbase.win` web page, add a link card or button pointing to `https://genesis.marsbase.win/`.

### Option 2: Embed Directly Inside a `marsbase.win` Web Page
Paste this responsive embed block anywhere in your `marsbase.win` HTML (using either your GitHub Pages URL or `https://genesis.marsbase.win/`):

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
      Open Genesis: The 56-Day Odyssey Fullscreen →
    </a>
  </p>
</section>
```

### Option 3: Host Under a Subfolder (`https://marsbase.win/genesis/`)
If you host `marsbase.win` on your own web server or static host (Cloudflare Pages, Netlify, cPanel):
1. Run `npm install && npm run build`.
2. Upload the contents of the generated `dist/` folder into a `/genesis/` folder on your `marsbase.win` host.
3. Because every video, audio, and script asset uses relative `./` paths, `https://marsbase.win/genesis/` will work out of the box.
