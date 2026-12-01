# 001: Generate text with an exact character count

Written: 2026-12-01. Status: Done 2026-12-01

## Goal

UI/UX designers need sample text that fits a field's limit exactly (from a Chrome Web Store review, 8 Nov 2026: "Being able to enter an exact number of characters would be really helpful"). Add a **Character** type that outputs exactly N characters, in the popup / web app and in the right-click menu.

## Decisions (agreed 2026-12-01)

- **Counting:** every character counts, spaces and punctuation included. That's what `maxlength`, Figma and the popup's existing `data-output-length` count.
- **Ending:** whole words ending with `.`, and the total is exactly N. No cutting mid-word and no ellipsis.
- **Popup range:** 1–1000. Default 100.
- **Context menu presets:** 20 / 50 / 100 / 150 / 280 characters.
- Plain text only. No HTML, no line breaks.

## Algorithm: `getByLength(n)` in `assets/js/lipsum.js`

Target body length is `n - 1`, so the final `.` makes it exactly N.

1. **Tiny N.** If N = 1, return one letter (`"a"`, capitalised by the transform). If N = 2, return a letter plus `.`, e.g. `"A."`.
2. **Build.** Start empty. Keep adding random source words (single space between them, no repeats until the source runs out) while `current + 1 + word.length <= n - 1`.
3. **Fill the gap exactly.** Let `gap = (n - 1) - current.length`.
   - `gap == 0`: done.
   - Otherwise look for a source word whose length is exactly `gap - 1`, so a space plus the word fills the gap. For the first word, look for length `gap`.
   - If none exists, swap the **last** word for one that is `gap` characters longer: find a word of length `last.length + gap`.
   - If that fails too, insert a sentence break (`. ` + capitalised word) or try a few rebuilds with a new random seed. The source has words from 1 (`a`) to 13 characters, so a match almost always exists. Keep a guaranteed fallback: trim the last word to fit. That cuts mid-word, but only in a near-impossible case, and must be covered by a test.
4. **Long N (> ~120).** Split into sentences of 6–12 words (`". "` between them, each capitalised) so it reads like copy, not one endless sentence. Only the last sentence's end uses the exact-fill step.
5. Return `body + "."`.

### Interaction with existing options (in `get()`)

- **Prefix** ("Lorem ipsum dolor sit amet") replaces the first words, so the length changes. For `type === 'character'`, seed the build with the prefix words *before* filling, then don't run `setPrefix()` afterwards. If N is shorter than the prefix, use as many prefix words as fit, then fill.
- **Text transform** (uppercase / lowercase / capitalize) doesn't change length, so it still runs after.
- **Slug copy:** stays disabled for this type, like sentence and paragraph.

## Changes per file

| File | Change |
| --- | --- |
| `assets/js/lipsum.js` | Add `'character'` to `types` and `defaultQuantity` (100). Add `getByLength()`. Branch for it in `get()`, handling prefix as above. Bump the version header. |
| `assets/js/main.js` | `rangeConfig.character = {min: 1, max: 1000}`, `rangeQuantity.character = 100`. Change the copy toast to "Copied N characters". Old saved settings have no `character` key, so merge the defaults instead of replacing them. |
| `index.html` | Add a 5th button, `data-type="character"`, in the indicator button group. Add a typeable number field (1–1000) next to the slider. It stays in sync both ways with the slider, so users can enter exactly 87 without dragging. Check whether the field is shown for every type or only for Character; showing it everywhere is simpler and also helps words. |
| `assets/css/style.css` / `extension-ui.css` | Fit 5 buttons in the group at the extension popup width (check the indicator animation in `extension-ui.js`). Style the number field. |
| `assets/js/extension-ui.js` | Only if the slider helper needs an API to set a value from the number field (it has `set(val, trigger)` already; probably enough). |
| `background.js` | Add separator-3 and items `characters-20/50/100/150/280` titled "20 Characters" and so on. |
| `content.js` | Add `'characters': 'character'` to `typeMap`. |
| `README.md` | Add the feature to the Features list (popup + right-click). Update the meta description in `index.html` ("5 types of content"). |
| `manifest.json` / `package.json` / `scripts/export.js` | Version bump (minor, e.g. 4.1.0). `export.js` has the version typed in by hand. In `package.json`, also add `vitest` + `jsdom` and the `test` script. |
| `vite.config.js` | Add the `test` block (`environment: 'jsdom'`), or a separate `vitest.config.js`. |
| `tests/` | New: `lipsum.test.js` (existing behaviour) and `character.test.js` (new type). |

## Test setup (new; the repo had no tests before this plan)

Decided 2026-12-01: Vitest unit tests only. No CI and no browser tests for now.

- Add `vitest` as a dev dependency and `"test": "vitest run"` to `package.json`.
- `lipsum.js` is an IIFE that attaches to a global `Lipsum` (set by `<script>` in the popup and injected by `executeScript` in `content.js`). Don't turn it into an ES module, because the extension loads it as a plain script. In tests, load it with `environment: 'jsdom'` (needed anyway for the `document` that `setPrefix` uses for lists) and evaluate the file so `globalThis.Lipsum` is set. Add `jsdom` as a dev dependency.
- `tests/lipsum.test.js` covers the existing behaviour first, so the refactor has a safety net:
  - word, sentence, paragraph and list return the right count (words, `. `-separated sentences, `\n\n` paragraphs, `<li>` items).
  - With prefix on, the output starts with "Lorem ipsum…"; for list, it's inside the first `<li>`.
  - Each text transform: uppercase, lowercase, capitalize, first word per sentence.
- `tests/character.test.js` covers the new type.

## Verification

- `pnpm test` passes. For the character type, check every N from 1 to 1000 × 20 runs × each transform × prefix on and off:
  - `result.length === N`
  - N ≥ 3 ends with a whole word followed by `.`, and no fragment of a word appears (every token is in the source list).
  - It never hangs: cap the number of loop iterations.
- `pnpm build` (vite) passes. Run the existing `scripts/export.js` packaging if part of the release.
- Manual check in the popup and on a page with `<input maxlength>`, a textarea and a contenteditable. Per the global rules, the browser is driven only with the owner's permission. Otherwise the owner checks it.

## Out of scope / later

- Word-count target or "max N characters" (≤ N) mode.
- A custom N in the right-click menu (would need a prompt UI in the page).
- Replying to the reviewer on the Chrome Web Store once it ships.
