# Sopan Santun — a polite-words browser extension built on Sopan Sans

Sopan Santun takes the [Sopan Sans](../README.md) font and puts it to work on social media. It runs in Chrome/Chromium and Firefox, and does three things, each toggleable:

| Feature | What it does | Text changed? |
| --- | --- | --- |
| **Sopan font** (overlay) | Renders user-written content on the site in Sopan Sans, so typed swears *look* like polite words (`what the fuck` → `what the freak`, with the red squiggle) | No, visual only |
| **Rewrite feed** | Actually replaces swears in posts, comments, captions and messages as you read them — copy/paste gives the clean text | Yes (restored when turned off) |
| **Rewrite before sending** | Softens your post/comment/DM right before it goes out (Enter, send button, form submit), so other people receive the polite version | Yes (the draft) |

All three use the same model as the font (`dist/soften.js`, English + Indonesian), and run entirely locally in your browser — nothing is sent anywhere.

Supported sites: **X / Twitter, Instagram, Threads, TikTok, YouTube, Facebook / Messenger, Reddit, LinkedIn, WhatsApp Web, Telegram Web**.

## Install

No build step, no account, nothing to sign up for. Loading it takes about a minute.

1. Download the [latest release zip](https://github.com/ffrizzyy/sopan-santun/releases/latest) and unzip it — you get a folder with `manifest.json` directly inside. (Or just use this repo's `extension/` folder; it is the same thing.)
2. Pick your browser:

**Chrome / Edge / Brave**
1. Open `chrome://extensions` (or `edge://extensions`)
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and select the unzipped folder — the one that has `manifest.json` directly inside it (in the repo, that is the `extension/` folder, not the repo root)
4. Pin **Sopan Santun** to the toolbar and open any supported site

**Firefox** (Firefox 142 or newer)
1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on…** and choose the `manifest.json` inside the unzipped folder (or `extension/manifest.json` in the repo)
3. (Temporary add-ons are removed when Firefox restarts. For a persistent install the extension has to be signed on addons.mozilla.org, or loaded from a Developer Edition/Nightly profile with `xpinstall.signatures.required = false`)

If Chrome says *"Manifest file is missing or unreadable"*, you picked a folder that holds `manifest.json` one level deeper (e.g. the repo root instead of `extension/`) — select the folder with `manifest.json` directly inside.

**Rebuilding the zip**
`node extension/scripts/pack.mjs` writes `build/sopan-santun-v<version>.zip` — only the runtime files (plus `LICENSE` and the font's `OFL.txt`), with `manifest.json` at the root. That is the exact file attached to each GitHub release, ready to share or upload to the Chrome Web Store / Firefox Add-ons. The packed zip passes `npx web-ext lint` with 0 errors and 0 warnings. GitHub Actions (`.github/workflows/extension.yml`) runs the tests, the pack and web-ext lint on every push, and pushing a `v*` tag attaches the zip to that release.

Store submission prep lives in [`../store/`](../store/README.md): copy-paste listing fields for Chrome Web Store and Firefox Add-ons, permission justifications, privacy-practices answers, reviewer notes, screenshot drafts and a logged-in QA checklist.

## Using it

Click the toolbar icon to open the popup:

- **Master switch** — everything on/off.
- **Sopan font** — the visual font overlay on user content (posts, comments, captions, DMs, chat bubbles and compose boxes — site UI is left alone).
- **Rewrite feed** — rewrites swear words in content you read. Turning it off restores the original text.
- **Rewrite before sending** — softens drafts when you hit Enter, click the send/post button, or submit the form. A small toast tells you when words were softened.
- **Sites** — tap a site pill to pause or resume it; a red dot marks the tab you're on.
- **Already-open tabs** — opening the popup also injects the extension into the current tab if it was open before install/reload, so no refresh is needed. When the tab is active the popup shows a live count, e.g. `Active on X / Twitter · 2 rewritten`.

## How it works

```
extension/
├── manifest.json          Chrome + Firefox MV3 manifest (one content script for all sites)
├── LICENSE                MIT for the extension code (font + logo stay OFL)
├── PRIVACY.md             privacy policy: no data collected, no network requests
├── src/
│   ├── soften.js          vendored from ../dist/soften.js — the model (soften / find)
│   ├── config.js          per-site selectors: content, composers, sendButtons, sendLabels
│   ├── overlay.css        GENERATED from config.js: @font-face + per-site user-content font rules
│   └── content.js         settings sync, overlay toggle, feed rewriter, send rewriter, toast
├── fonts/                 SopanSans.woff2 + OFL.txt (vendored from ../dist)
├── popup/                 popup.html / popup.css / popup.js
├── icons/                 16 / 32 / 48 / 128 px icons + logo-small.svg, built from icons/source/ (Sopan Sans logo pack)
├── scripts/
│   ├── sync.mjs           copy upstream font + soften.js, regenerate overlay.css from config.js
│   ├── pack.mjs           build/sopan-santun-v<version>.zip: runtime files only, manifest at the zip root
│   └── make_icons.py      resize icons/source/ logo pack PNGs into the toolbar icons (Pillow)
└── test/
    ├── extension.test.mjs unit tests (node --test)
    └── harness.html       browser test page simulating an X-style feed + composers
```

- **Overlay** — the manifest injects `overlay.css` and the scripts into supported sites. `content.js` tags `<html data-sopan-santun-site="x">` and toggles `html.sopan-santun-font`. The CSS forces `font-family: "Sopan Santun"` + `font-feature-settings: "calt" 1` on the site's content selectors and their descendants, so the font's own GSUB rules swap the words. Site chrome (menus, buttons) keeps its original font.
- **Feed rewrite** — each content container's text nodes are read together as one string (with line breaks at `<br>` and block boundaries), softened with `Sopan.find()`, then written back per text node. That keeps context words working (`makan babi` stays literal) even when a site splits a tweet across several spans. A `MutationObserver` catches infinite scroll, SPA navigation and framework re-renders; every rewritten node remembers its original text, so turning the toggle off (or disabling the site) restores the DOM exactly.
- **Send rewrite** — capture-phase listeners (`keydown` Enter, `click` on send buttons, `submit`) run *before* the site's own handlers. The composer text is softened and written back so the site reads the polite version:
  - `textarea`/`input`: native value setter + `InputEvent`
  - `contenteditable` (X, Instagram, WhatsApp, Telegram, YouTube, Facebook, Reddit…): select-all + `document.execCommand("insertText")`, which fires real `beforeinput`/`input` events that Draft.js, Lexical, Quill and ProseMirror pick up.

## Adapting to site changes

Social sites change their DOM. When a selector stops matching, edit `src/config.js` for that site and run:

```sh
node extension/scripts/sync.mjs      # regenerates src/overlay.css from config.js
```

`config.js` fields per site:

- `content` — elements holding user-written text (used by the overlay and the feed rewriter)
- `composers` — editable elements where you type something to send (overlay + send rewriter)
- `sendButtons` — selectors for send/post/reply buttons (optional; `sendLabels` is the fallback regex matched against `aria-label` / visible text, e.g. `post|reply|send|kirim|balas`)
- `hosts` — domains the site matches

Selector status from the last live check (Dec 2026), done while logged out:

| Site | Live DOM |
| --- | --- |
| X / Twitter | verified — tweet text `article [lang][dir="auto"]`, names/bios `main [dir="auto"]` |
| Instagram | verified — `main [dir="auto"]`, `[role="dialog"] [dir="auto"]`, `article h1` |
| Threads | verified — posts/replies in `[data-pressable-container]`, text `span[dir="auto"]` (threads.net redirects to threads.com) |
| TikTok | verified — `[data-e2e="video-desc"]`, comments `[data-e2e="comment-level-1"]` |
| YouTube | title and description verified; comments did not render logged out, so those selectors are older and unconfirmed |
| Facebook | verified — `[role="article"] div[dir="auto"]`, `[role="main"] div[dir="auto"]` |
| Reddit | verified — post `shreddit-post [slot="text-body"]`, comments `shreddit-comment [slot="comment"]` (the old `[id^="comment-content"]` is gone) |
| LinkedIn | behind a login wall, not verifiable logged out |
| WhatsApp Web | needs a phone-linked session, not verifiable logged out |
| Telegram Web | QR login screen, not verifiable logged out |

Logged-out pages rarely show composers, so those selectors are best-effort across the board — if one stops matching, edit `src/config.js` and run `sync.mjs`.

## Develop & test

```sh
node extension/scripts/sync.mjs                    # re-vendor font/soften.js + rebuild overlay.css
node --test extension/test/extension.test.mjs      # unit tests: model examples, config, manifest, pack, CSS
node extension/scripts/pack.mjs                    # build build/sopan-santun-v<version>.zip (share / store upload)
npx web-ext lint --source-dir extension --ignore-files "test/**"   # Firefox add-on validation (0 errors, 0 warnings)
python extension/scripts/make_icons.py             # rebuild toolbar icons from icons/source/ (needs Pillow)
```

Browser harness: serve the repo (`python -m http.server 8765`) and open
`http://127.0.0.1:8765/extension/test/harness.html` (X-style feed + composers).
Add `?site=reddit` to exercise the Reddit-style `textarea` + form-submit path. The harness shims `chrome.storage`/`runtime` and the page's own send handlers run in the bubble phase, so capture-phase softening is exercised for real. `extension/popup/popup.html` can also be opened directly as a plain page (falls back to `localStorage`).

## Good to know

- **The font model works per line.** Like the font itself, `soften()` reads one line at a time; mood set on an earlier line is lost. This is upstream behaviour of Sopan Sans.
- **Creative spellings get through** (`anj*ng`, `k0ntol`), and slurs are not in the list — same as upstream.
- **Rewrite before sending is best-effort per editor.** It relies on the site processing native input events synchronously before its own send handler. If a site ever sends before the swap lands, press Shift+Enter to add a line break, or wait a beat and send again — the capture handlers still pre-soften on the next send.
- **Usernames and handles are not rewritten**, only content matched by the site's content selectors. (On Threads the handle sits inside the post's container, so a handle is treated like post text.)
- Feed rewriting modifies the DOM; a few sites may re-render a node back to the original text, in which case the observer re-softens it. Turning the toggle off restores originals.

## Credits & license

- Font, model and logo: [Sopan Sans](../README.md) by clarsbyte, SIL Open Font License (`fonts/OFL.txt`; icon sources in `icons/source/`); letters derived from Inter.
- Idea lineage: Slop Sans.
- Extension code in this fork: MIT (`LICENSE`); the `@font-face` font file and logo stay OFL.
- Privacy: nothing is collected, sent or downloaded at runtime — see [PRIVACY.md](PRIVACY.md).
