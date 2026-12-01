<div align="center">
  <img src="assets/img/128.png" alt="Lipsum Generator" width="64" height="64">

  # Lipsum Generator

  ### Generate and insert lorem ipsum placeholder text instantly

  [![release](https://badgen.net/github/release/phucbm/lipsum-generator/?cache=600)](https://github.com/phucbm/lipsum-generator/releases/latest)
  [![users](https://badgen.net/chrome-web-store/users/fepopmflofkppphpkfjdbmimglkeifna)](https://chrome.google.com/webstore/detail/lipsum-generator/fepopmflofkppphpkfjdbmimglkeifna)
  [![rating](https://badgen.net/chrome-web-store/rating/fepopmflofkppphpkfjdbmimglkeifna)](https://chrome.google.com/webstore/detail/lipsum-generator/fepopmflofkppphpkfjdbmimglkeifna)
  [![Made in Vietnam](https://raw.githubusercontent.com/webuild-community/badge/master/svg/made.svg)](https://webuild.community)

  [Chrome Extension](https://chrome.google.com/webstore/detail/lipsum-generator/fepopmflofkppphpkfjdbmimglkeifna) • [Web App](https://lipsum.phucbm.com) • [Report Bug](https://github.com/phucbm/lipsum-generator/issues)

  <a href="https://www.producthunt.com/posts/lipsum-generator?utm_source=badge-featured&utm_medium=badge&utm_souce=badge-lipsum-generator" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=325264&theme=light" alt="Lipsum Generator - Generate lorem ipsum dummy text in a drop of a hat. | Product Hunt" style="width: 250px; height: 50px;" width="250" height="50" /></a>

</div>

---

## ✨ Features

### 🖱️ Right-Click Context Menu
Instantly insert lorem ipsum text into any editable field on any website:
- **Right-click** inside any input, textarea, or contenteditable element
- Choose from **Words** (1, 5, 10), **Sentences** (1, 3, 5), **Paragraphs** (1, 3), or **Characters** (20, 50, 100, 150, 280)
- Text is inserted at cursor position or replaces selected text
- Perfect for quick fills in forms, emails, Google Docs, and more

### 🎨 Popup Interface
Full customization with preview:
- Generate **Words**, **Sentences**, **Paragraphs**, **HTML Lists**, or an exact number of **Characters**
- **Exact character count** (1–1000): whole words ending with a period, perfect for UI fields with a max length
- Type an exact quantity or use the slider
- Text transformation: Capitalize, UPPERCASE, lowercase
- Custom quantity for each type
- Slug generation from words
- Auto-copy on open
- "Lorem ipsum dolor sit amet" prefix option

### 🌐 Web App
[lipsum.phucbm.com](https://lipsum.phucbm.com), built for the browser:
- **UI field presets**: Button 20, Headline 60, Meta description 155, Tweet 280 and more, in one click
- **Copy as** plain text, HTML, Markdown or JSON
- **Shareable settings**: every option is kept in the URL (e.g. `?type=character&n=120&format=html`)
- **Works offline** and can be installed as an app (PWA)

### 🔒 Privacy
- The generated text never leaves your device
- **Extension:** collects no data; settings are stored in your browser
- **Web app:** Google Analytics with a consent banner (cookieless until you accept). See the [privacy page](https://lipsum.phucbm.com/privacy)
- Open source

## 📸 Screenshots

<div align="center">
  <img src="media/v4/v4-context-menu.gif" alt="Context Menu in Action" width="80%">
  <p><b>🖱️ Right-Click Context Menu - Instantly Insert Text</b></p>
</div>

<table>
  <tr>
    <td width="50%">
      <img src="media/v3/1280-ext.jpg" alt="Extension Popup" width="100%">
      <p align="center"><b>Popup Interface</b></p>
    </td>
    <td width="50%">
      <img src="media/v3/1280-word.jpg" alt="Words Generation" width="100%">
      <p align="center"><b>Word Generation</b></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="media/v3/1280-sentence.jpg" alt="Sentences" width="100%">
      <p align="center"><b>Sentence Generation</b></p>
    </td>
    <td width="50%">
      <img src="media/v3/1280-paragraph.jpg" alt="Paragraphs" width="100%">
      <p align="center"><b>Paragraph Generation</b></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="media/v3/1280-list.jpg" alt="HTML Lists" width="100%">
      <p align="center"><b>HTML List Generation</b></p>
    </td>
    <td width="50%">
      <img src="media/v3/1280-web-app.jpg" alt="Web App" width="100%">
      <p align="center"><b>Web App Version</b></p>
    </td>
  </tr>
</table>

## 🚀 Installation

**Chrome Extension** (Works Offline)
[Install from Chrome Web Store →](https://chrome.google.com/webstore/detail/lipsum-generator/fepopmflofkppphpkfjdbmimglkeifna)

**Web Version** (All Browsers)
[Open Web App →](https://lipsum.phucbm.com)

## Development

```bash
pnpm install
pnpm dev          # web app at http://localhost:3000 (the popup is at /popup.html)
pnpm test         # Vitest unit tests
pnpm build        # web app → dist/
pnpm export       # extension zip → extension/lipsum-extension-<version>.zip
pnpm run deploy:web   # build + deploy the web app by hand (not needed: see below)
```

- `assets/js/lipsum.js` is the generator shared by the extension and the web app.
- Extension: `popup.html`, `assets/`, `background.js`, `content.js`, `manifest.json` (packed by `scripts/export.js`, not by Vite).
- Web app: `index.html`, `privacy.html`, `src/web/`, `public/`. GA4 is added only when `VITE_GA_ID` is set at build time.
- Deploys: every push to `master` is built and deployed by Cloudflare Workers Builds (`pnpm test && pnpm build`, then `npx wrangler deploy`). A failing test stops the deploy.

## License

[MIT License](https://github.com/phucbm/lipsum-generator/blob/main/LICENSE)

Copyright (c) 2026 [@phucbm](https://github.com/phucbm) - [Lipsum Generator](https://github.com/phucbm/lipsum-generator)
