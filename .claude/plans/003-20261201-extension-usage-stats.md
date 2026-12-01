# 003: Anonymous usage stats in the Chrome extension

Written: 2026-12-01. Status: Draft
Related: plan 001 (character type), plan 002 (GA4 property, `/privacy` page on lipsum.phucbm.com). Run after both.
4.1.0 submitted to the Chrome Web Store for review on 2026-12-01 (permissions and data declarations unchanged; contextMenus justification updated for the Characters items).
Release decision (2026-12-01): 4.1.0 (plans 001/002, no privacy changes) ships first. This plan ships separately as **4.2.0** on its own branch, started once the owner has made the GA "Chrome extension" stream and API secret. GA property: "Lipsum Generator" `properties/566381388`; the web stream is `G-CJ88949HNC`.

## Goal

Learn which extension features are used and whether they work (popup and right-click menu), so improvements are based on real use. Stay inside the Chrome Web Store user data policy.

## Decisions (agreed 2026-12-01)

- Stats are **on by default**, with a **one-time notice in the popup** and an **off switch**. If it's off, nothing is sent.
- Scope is limited to **measuring the use and reliability of the extension's own features**. The policy carve-out (user data FAQ, "Limited uses") allows *"analytics or performance data where it is reasonably necessary to maintain, secure, or measure the performance and reliability of the extension's disclosed functionality"*, with clear disclosure, and data *"proportionate to the stated purpose"*. Market research or profiling (*"generalized market research … is not considered necessary"*) needs opt-in, so it stays out.
- **Never sent:** generated or typed text, page URLs, hostnames, page titles, anything from the page the user is on.
- The README and listing promise changes from "No data collection or tracking" to "No personal data. Anonymous feature-usage stats you can turn off."

## Policy checklist (checked 2026-12-01 against developer.chrome.com program policies)

- [ ] **Disclosure inside the extension**, not only in the privacy policy (FAQ Q10: *"must not be located only in a privacy policy"*). This is the popup notice below.
- [ ] **Privacy policy** linked in the Developer Dashboard (FAQ Q6). Use `https://lipsum.phucbm.com/privacy` from plan 002, extended with an Extension section. Mention the random persistent identifier (FAQ Q7 lists *"persistent identifiers"*).
- [ ] **Dashboard privacy tab:** declare the data collected (user activity / usage of the extension's features) and certify Limited Use. Done by the owner in the dashboard.
- [ ] **Listing description** gets one line about the anonymous stats and the off switch, so people see it before installing.
- [ ] No new permissions beyond what's needed. Prefer no `host_permissions` (see Sending).

## What gets measured

GA4 **Measurement Protocol** events (Manifest V3 forbids remote code, so no `gtag.js`; Google's "Use Google Analytics 4" extension guide shows the same method).

| Event | When | Parameters |
| --- | --- | --- |
| `ext_install` / `ext_update` | `runtime.onInstalled` | `reason`, `version`, `previous_version` |
| `popup_open` | popup opens | `type` (last used) |
| `copy_text` | Copy Text in the popup | `type`, `quantity`, `prefix`, `text_transform`, `auto_copy` |
| `copy_slug` | Copy Slug | `quantity` |
| `context_insert` | right-click item used | `type`, `quantity`, `target` (`input` / `textarea` / `contenteditable`) |
| `context_insert_failed` | insert couldn't run (no editable element, script injection blocked) | `type`, `reason` (fixed list of codes, no error messages, which might contain page data) |
| `stats_opt_out` | switch turned off; the last event before going silent | none |

- Slider and option changes aren't sent one by one (too noisy). The `copy_text` parameters show the options people actually use.
- `quantity` is sent as a number. For `character`, round to the nearest 10 to keep it coarse.
- Every event also gets `engagement_time_msec: 1` and a `session_id` so GA4 reports sessions. There's also `ext_version`.

## How it works

- **GA4:** use the "Lipsum Generator" property from plan 002. Add a second data stream, "Chrome extension", so reports can be split by stream. The owner creates a **Measurement Protocol API secret** in that stream (Admin → Data streams → stream → Measurement Protocol API secrets) and gives the agent the stream's `G-…` ID plus the secret.
- The API secret is visible to anyone who unpacks the extension, so fake events are possible. That's an accepted risk for a small extension. If spam shows up, add a hostname/stream filter in GA4 or a small Cloudflare Worker relay later.
- **Module:** `assets/js/stats.js` is shared by the popup, the background script and the content script path. Functions: `track(name, params)`, `getClientId()`, `isEnabled()`.
  - `client_id`: random UUID in `chrome.storage.local`, created on first run, and **deleted when stats are turned off** (a new one is made if they're turned back on).
  - The setting lives in `chrome.storage.local` (`statsEnabled`, default `true`; `statsNoticeSeen`). The popup's current settings use `localStorage` (`MyStorage`), which the background service worker can't read.
- **Sending:** from the background service worker only. The popup and content script send a `track` message, so there's one place to check the switch and one network path. Use `fetch('https://www.google-analytics.com/mp/collect?measurement_id=…&api_secret=…', {method: 'POST', body: JSON.stringify(payload)})`. First try it with no `host_permissions`. The Measurement Protocol returns 204 and the body isn't needed, so `mode: 'no-cors'` with a `text/plain` body is enough. Only add `host_permissions` for `https://www.google-analytics.com/*` if testing shows it's required, because that shows users a new permission warning on update.
- Failures are silent (no retries, no queue) and never block the popup or the insert.
- **Dev builds:** when unpacked (no `update_url` in the manifest), send to `/debug/mp/collect` instead and log the validation result to the console, so dev clicks don't fill real reports.
- `web.js` (plan 002) doesn't use this module. The web app keeps `gtag.js` behind its consent banner.

## Popup UI

- **Notice:** shown once, at the first popup open after install or update, while `statsNoticeSeen` is false. A small bar above the output: "Lipsum sends anonymous feature-usage stats to improve the extension. No text, no URLs. [Turn off] [Got it]". Either button marks it seen. "Turn off" switches stats off. Install/update events are sent before the popup opens; the listing line and privacy tab cover that.
- **Switch:** a checkbox "Share anonymous usage stats", below "Auto copy when open extension", with the same checkbox styling. Hidden on the web page (`for-extension` class / popup only after plan 002).
- **Link:** "Privacy" in the popup footer → `https://lipsum.phucbm.com/privacy#extension`.

## Changes per file

| File | Change |
| --- | --- |
| `assets/js/stats.js` | New module (above). The measurement ID and API secret come from Vite env (`VITE_EXT_GA_ID`, `VITE_EXT_GA_SECRET`) at build time, or a small `assets/js/stats-config.js` written by `scripts/export.js` if the extension files aren't built by Vite. Check how plan 002 leaves the build. |
| `background.js` | `onInstalled` events, `track` message handler, `context_insert` / `_failed` around `executeScript` / `sendMessage`. Load `stats.js` with `importScripts` or a module service worker (`"type": "module"` in the manifest). |
| `content.js` | Report the `target` kind and insert failures back to the background (codes only). |
| `popup.html`, `assets/js/main.js` | Notice bar, switch, Privacy link, `popup_open` / `copy_*` events. |
| `manifest.json` | Background `type: module` if used. `host_permissions` only if testing needs it. Version bump. |
| web `/privacy` (plan 002) | Add an Extension section: what's sent, the random ID, no text/URLs, how to turn it off, GA4 as processor, retention (set GA4 data retention to 14 months). |
| `README.md` | Privacy section rewritten to match. |
| `store/web-store-description.txt` | Change the "🔒 Privacy First" block (it currently says no data collection and no tracking) to describe the anonymous stats and the off switch. Paste it into the listing with the 4.2.0 upload. |
| `tests/stats.test.js` | Payload builder: no text/URL fields ever, `character` quantity rounded, nothing sent when off, client id cleared on opt-out. |

## Owner steps

1. In GA4: add the "Chrome extension" stream to the Lipsum Generator property and create the API secret. Give the agent the ID and secret.
2. Set GA4 data retention (Admin → Data retention) to 14 months.
3. After the build: in the Developer Dashboard, set the privacy policy URL, update the privacy tab declarations, add the line to the listing description, then upload the zip and submit for review.

## Verification

- `pnpm test` and `pnpm build` pass. The `pnpm export` zip loads unpacked.
- Unpacked build: events show valid in the debug endpoint's console output. Production stream: events appear in GA4 Realtime / DebugView with the right parameters.
- Turn the switch off: one `stats_opt_out` event, then no requests at all (DevTools → service worker → Network), and the `client_id` is gone from `chrome.storage.local`.
- Check that no payload ever contains a URL, hostname or text: test plus a manual look at the requests.
- Updating from v4.0.0 shows no new permission warning (or, if `host_permissions` was needed, the owner has accepted that).
- The notice appears once after install/update, and never again after Got it / Turn off.

## Out of scope

- Opt-in-only mode, A/B tests, crash/error reporting with stack traces (could contain page data).
- Firefox/Edge builds.
