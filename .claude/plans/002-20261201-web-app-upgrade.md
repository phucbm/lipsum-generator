# 002: Upgrade the web app and move it to lipsum.phucbm.com

Written: 2026-12-01. Status: Done 2026-12-01 (owner follow-ups below)
Related: plan 001 (character type and the Vitest setup; this plan builds on both, so run 001 first)
Run decisions (2026-12-01): run 001 + 002 end to end on a feature branch, commit after each step, no push. The Cloudflare deploy is approved. Stop and show the live site before the Netlify redirect, stopping Netlify builds and turning off GitHub Pages.

## Progress (2026-12-01)

- Live: https://lipsum.phucbm.com (Worker `lipsum-generator`). Lighthouse on the live site: performance 94, accessibility 100, best practices 82, SEO 100. Best practices is low only because of Cloudflare's own bot-detection script (`/cdn-cgi/challenge-platform/…`, a zone setting on phucbm.com).
- Netlify: `lipsum-generator.netlify.app/*` → 301 → `lipsum.phucbm.com/*` (paths and queries kept). Builds stopped (`stop_builds: true`).
- GitHub Pages: turned off (phucbm.github.io/lipsum-generator → 404).
- GA4: `G-CJ88949HNC`, property "Lipsum Generator" `properties/566381388`, in `.env.production`. Loaded with `gtag.js` directly; the GTM container `GTM-NCGS2RD8` the owner made holds the same tag and is **not** used (loading both would count every visit twice). Checked on the live site: before consent, `page_view` with `gcs=G100` and no `_ga` cookie. After Accept, `_ga` cookies, `gcs=G101` (ads denied), and `preset_click` / `copy_text` carry params with no text. Realtime showed no rows yet right after setup (new property).
- Owner follow-ups:
  - GA4 stream → Enhanced measurement → turn off "Page changes based on browser history events". The app updates the URL on every setting change, and each update counts as an extra `page_view`.
  - Check GA Realtime.
  - Give the perxel-gsc-ga4 service account Viewer on the property if it isn't already (it can read the property now).
  - Search Console: add `lipsum.phucbm.com` and submit `/sitemap.xml`.
  - Share image through perxel-blog-covers (`public/og.jpg` is the old v3 screenshot).
  - Chrome Web Store website field → `https://lipsum.phucbm.com`.
  - Release extension v4.1.0 (`pnpm export`).
- Not done from the plan: the `is-web` CSS/JS branches in the popup are still there (harmless). No CSP header.

## Goal

Turn the web version from "the extension popup centred on a page" into a web-first tool that:
1. Is better to use on desktop and mobile.
2. Ranks for "lorem ipsum generator"-type searches with real page content.
3. Brings visitors to the Chrome extension.

It moves to **lipsum.phucbm.com** on Cloudflare. The old addresses redirect there.

## Where things stand (checked 2026-12-01)

- One `index.html` serves both the extension popup (`manifest.json` → `default_popup`) and the web. `main.js` adds `is-web` / `is-extension` classes, and about 8 CSS rules switch between them. The web layout is the 500px popup.
- **lipsum-generator.netlify.app serves v3**, which is stale. Its last deploy was 2022-01-21. The site is still set to build from the repo, but the GitHub link is broken (no deploy statuses or webhooks), so v4 never reached it. The README "Web App" links and `og:url` point there.
- **phucbm.github.io/lipsum-generator serves v4** through GitHub Pages (legacy, `master` root). It's a second copy of the same content.
- The `og:image` is a raw GitHub URL (`media/v3/1280-web-app.jpg`). The title is "Lipsum Generator v4". The page has no text besides the tool.
- `phucbm.com` DNS is on Cloudflare (`kyle`/`ulla.ns.cloudflare.com`). `lipsum.phucbm.com` doesn't exist yet.
- There's no analytics, and the README promises "No data collection or tracking". The **extension** keeps that promise. The **web app** gets GA4 behind a consent banner (decided 2026-12-01, see "Analytics (GA4)" below).

## Decisions (agreed 2026-12-01)

- Purpose: **the tool plus content for search traffic**.
- Code: **shared core, separate web page**. `lipsum.js` and `helper.js` stay shared (one generator, one test suite). The web gets its own HTML, CSS and layout. Vanilla JS + Vite, no framework.
- Web-only features: **UI field presets, export formats, settings in the URL, works offline and installable (PWA)**.
- Address: **lipsum.phucbm.com on Cloudflare**, with redirects from Netlify (and GitHub Pages).

## Structure

Split the pages with Vite's multi-page build:

| File | Role |
| --- | --- |
| `popup.html` | The extension popup (today's `index.html`, minus the web-only parts). `manifest.json` `default_popup` → `popup.html`. `scripts/export.js` packs it instead of `index.html`. |
| `index.html` | The new web page. |
| `assets/js/lipsum.js`, `helper.js` | Shared. Unchanged apart from plan 001. |
| `assets/js/main.js` | Popup app. Drop the `is-web` branches. |
| `assets/js/web.js` | Web app: presets, export, settings in the URL, PWA registration. It reuses the same generator calls. |
| `assets/css/web.css` | Web layout. Reuse the variables in `extension-variables.css` so both look like one product. |
| `public/manifest.webmanifest`, `public/sw.js`, icons | PWA files. They go into the web build only, not the extension zip. |
| `vite.config.js` | `input: { web: index.html, popup: popup.html }`. |

Remove the `is-web` CSS rules and the Product Hunt badge logic from the popup side. Check that the extension zip from `pnpm export` still works: load it unpacked, open the popup, use the right-click menu.

## Web page

### Tool (top of the page, above the fold on desktop)

- Two columns on desktop: controls on the left, a large output on the right. One column on mobile, with the output under the type tabs. Sticky Copy button on mobile.
- The same controls as the popup (type, quantity, prefix, text transform), plus a number field for exact values (from plan 001).
- **UI field presets:** chips that set `type=character` and N in one click. Examples: Button 20, Nav item 15, Title 60, Meta title 60, Meta description 155, Card body 150, Tweet 280, Push notification 110. Keep the list in one array in `web.js` so it's easy to edit.
- **Export formats:** Copy as plain text, HTML (`<p>…</p>` per paragraph, `<ul><li>` for lists), Markdown (blank-line paragraphs, `- ` lists) or a JSON array (one string per item). These are format functions in a small shared module with unit tests. Slug copy stays.
- **Settings in the URL:** the state is mirrored in the query string (`?type=character&n=120&prefix=1&case=upper&format=html`) with `history.replaceState`. Reading it on load wins over localStorage. A "Copy link" button. Clamp invalid values to defaults.
- Character count shown live, as today.

### Content (below the tool)

The page text is in English, written as a plain, useful guide:
- H1: "Lorem Ipsum Generator". Short intro: words, sentences, paragraphs, lists, exact character count.
- How to use it (3 steps).
- "Placeholder text for UI design": why exact character counts matter, with the presets table. This is the reviewer's use case.
- Get the Chrome extension: the right-click menu GIF (`media/v4/v4-context-menu.gif`, converted to video/webp), with a link to the Web Store.
- FAQ: what lorem ipsum is, its origin (Cicero, *de Finibus*), whether it's free, whether it works offline, whether it tracks you (no).
- Footer: GitHub, extension, author.

### Metadata and SEO

- `<title>`: "Lorem Ipsum Generator - Exact Words, Characters & Paragraphs". Rewrite the meta description and add a canonical `https://lipsum.phucbm.com/`.
- Open Graph and Twitter tags with absolute URLs on the new domain. Make the share image (1200×630) with the **perxel-blog-covers** skill (global rule: share images always go through it), not a screenshot from raw GitHub.
- JSON-LD: `WebApplication` (free, offline, browser) + `FAQPage`.
- `robots.txt`, `sitemap.xml` (one URL), favicon set, `theme-color`.
- Performance: the only third-party script is GA4 (`gtag.js`, async, see below). The Product Hunt badge becomes a local image or a plain link; it currently loads an image from api.producthunt.com. Self-hosted Roboto, as today. Target Lighthouse ≥ 95 in all four categories.

### Offline / installable (PWA)

- `manifest.webmanifest` (name, icons 192/512 + maskable, `display: standalone`, theme colours).
- `sw.js`: cache-first precache of the built files (hashed names from the Vite build). A version string bumps the cache on each deploy. Write it by hand, since the site is small; no Workbox.
- Don't show an "install" prompt that gets in the way. A small "Install app" link appears only when `beforeinstallprompt` fires.

## Analytics (GA4, web app only)

Decided 2026-12-01: a new GA4 property, a consent banner with Consent Mode v2, and a few custom events.

- **Property:** the owner creates the property ("Lipsum Generator", in the account "PHUC'S PROJECTS" `accounts/205962499`) and a web stream for `https://lipsum.phucbm.com`, then gives the agent the `G-…` measurement ID. The agent's GA access (the perxel-gsc-ga4 service account) is read-only and can't create properties. Afterwards, give that service account Viewer access on the new property so reports can be read from here.
- **Build:** the ID comes from `VITE_GA_ID` (`.env.production`; it's a public ID, fine to commit). With no ID, no GA code is output at all. The popup build (`popup.html`) never includes it. `scripts/export.js` must not pack any GA file.
- **Consent Mode v2 (advanced):** before `gtag.js` loads, the default is `analytics_storage`, `ad_storage`, `ad_user_data` and `ad_personalization` all `denied`. This sends cookieless pings only. The banner (small, bottom of the page, not a full-screen wall) offers Accept and Decline. Accept sets `analytics_storage: granted` (ads stay denied). The choice is saved in localStorage, and the footer has a "Cookie settings" link to change it. Load `gtag.js` async after first paint so the Lighthouse target holds.
- **Events** (the generated text is never sent):
  - `copy_text`: `{type, quantity, format}`
  - `copy_link`
  - `preset_click`: `{preset}`
  - `extension_click`: outbound link to the Chrome Web Store
  - `pwa_install`: from the `appinstalled` event
- **Service worker:** never cache or intercept `googletagmanager.com` / `google-analytics.com` requests. Only same-origin GETs are handled.
- **Privacy text:** add a short `/privacy` section or page covering what GA4 collects, consent, and how to opt out, and that the extension collects nothing. Change the FAQ ("Does it track you?") and the README's Privacy section to say: the extension collects nothing; the web app uses Google Analytics only with consent. Check the wording against Vietnam's Decree 356 and the PDPL (the vn-law-check skill can review it).
- **Verify:** GA4 DebugView / Realtime shows `page_view` before consent as cookieless (no `_ga` cookie). After Accept, the `_ga` cookie is set and the events arrive with their parameters. The extension zip contains no `gtag`.

## Hosting and redirects

### Cloudflare (lipsum.phucbm.com)

- Use Workers with static assets: a `wrangler.jsonc` with `assets.directory: "./dist"` and `routes: [{ pattern: "lipsum.phucbm.com", custom_domain: true }]`. `wrangler deploy` creates the DNS record and certificate, so the dashboard isn't needed.
- Add `wrangler` as a dev dependency and `"deploy": "vite build && wrangler deploy"` to `package.json`.
- Wrangler checked 2026-12-01: already logged in (wrangler 4.169.1, account "Phuc Bui" `8ea3c7b85496699b18a90c5f1d4366be`, with workers/routes/ssl_certs write and zone read). The `phucbm.com` zone is active in that same account, so `custom_domain: true` can attach `lipsum.phucbm.com`. No Worker with "lipsum" in its name exists yet. No owner login step remains. Add `"account_id"` to `wrangler.jsonc` so the deploy can't pick another account.
- Deploys run from the Mac (`pnpm deploy`) to start with. Auto-deploy on push (Workers Builds connected to GitHub, or a GitHub Action with an API token) is a later option and needs the owner's token or dashboard click.
- Response headers (`_headers`): long cache for hashed files, `no-cache` for `index.html` and `sw.js`, and basic security headers.

### Netlify (lipsum-generator.netlify.app → new domain)

- That site isn't connected to the repo. Deploy a redirect-only site to it: a folder holding just `_redirects` with `/*  https://lipsum.phucbm.com/:splat  301!`.
- Keep this folder outside `dist/` (e.g. `deploy/netlify-redirect/`). Cloudflare also reads `_redirects`, and the file must never end up in the Cloudflare build, or the new site would redirect to itself.
- Netlify CLI checked 2026-12-01: already logged in on this Mac (keychain, "phucbm's team"), so no login step. Site `lipsum-generator`, id `e472906a-3df7-4e0f-9515-9c55ba356c28`. It's still set to build from `github.com/phucbm/lipsum-generator` `master` (builds not stopped, publish dir `/`), but its last deploy was 2022-01-21. The GitHub link is broken (no Netlify hook or app on the repo), which is why v4 never shipped there.
- Deploy: `npx netlify-cli@27 deploy --prod --dir deploy/netlify-redirect --site e472906a-3df7-4e0f-9515-9c55ba356c28`. Then turn off builds from the repo (owner's go; Site configuration → Build & deploy → Stop builds, or the `updateSite` API with `build_settings.stop_builds: true`). Otherwise reconnecting GitHub later would replace the redirect with a git build.
- Don't run `netlify init` / `netlify link` here. They install Netlify agent skills and an MCP server into the Claude setup, and only a deploy is needed.
- Show the owner the exact deploy before it goes out, since it changes a public site.

### GitHub Pages (phucbm.github.io/lipsum-generator)

- GitHub Pages can't send a 301. Options: replace the served root with a small redirect page (meta refresh plus `rel=canonical` to the new domain), or turn Pages off. Recommend turning it off after the new domain is live, since nothing should link to it. Confirm with the owner before turning it off; it's a public change.

### Links to update

README (badges block, "Web App" links), the popup footer, `og:url`, the Chrome Web Store listing's website field (owner, in the store dashboard), and any Product Hunt link if editable.

## Steps

1. Run plan 001 first (character type, Vitest).
2. Split `popup.html` from `index.html`. Point the manifest and export script at it. Check that the extension still works.
3. Build the web page: layout, presets, export formats (with tests), settings in the URL.
4. Content, metadata, JSON-LD, robots/sitemap, share image (perxel-blog-covers).
5. PWA (manifest, service worker, install link).
6. Cloudflare (already logged in): `wrangler.jsonc`, first deploy (approved 2026-12-01; a new address, nothing existing changes), check `https://lipsum.phucbm.com`.
7. Netlify redirect (already logged in): deploy after the owner's go, stop builds, check that `curl -I` returns a 301 to the new domain.
8. GitHub Pages: turn off or redirect (owner's go).
9. GA4: wire up the consent banner and events. The build reads the ID from `VITE_GA_ID`, and with no ID the page has no GA at all, so the run doesn't wait for it. Redeploy once the owner gives the G- ID.
10. Update the README and links. Add the site to Google Search Console (perxel-gsc-ga4 can read it later) and submit the sitemap.
11. Version bump (4.2.0 or 5.0.0 if the owner wants to mark the web relaunch).

## Verification

- `pnpm test` (new tests for export formats and URL state parsing) and `pnpm build` pass.
- The extension zip loads unpacked. The popup and right-click menu work as before.
- Web: works at 375 / 768 / 1280 / 1920 widths. Copy works in each format. A URL with settings restores the exact setup. After one visit, the page works offline (DevTools → Offline). Installable in Chrome.
- Lighthouse on the live URL ≥ 95 in all four categories. The Rich Results test passes for the FAQ and WebApplication markup.
- `curl -I https://lipsum-generator.netlify.app/anything` → 301 to `https://lipsum.phucbm.com/anything`.
- Browser checks happen only with the owner's permission (global rule). Otherwise the owner does them.

## Out of scope / later

- Other languages or generator languages (e.g. Vietnamese placeholder text).
- Analytics in the extension (never; Manifest V3 doesn't allow remote code, and it would break the extension's promise).
- Auto-deploy from GitHub.
- A Firefox/Edge build of the extension.
