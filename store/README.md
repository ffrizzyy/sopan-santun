# Store listing kit (preparation only)

Everything needed to submit Sopan Santun to the Chrome Web Store and Firefox Add-ons is drafted here.
Nothing here has been uploaded, paid for or submitted yet.

```
store/
├── chrome-web-store.md     copy-paste listing, privacy practices, permission justifications
├── firefox-amo.md          AMO listing, data-collection answers, reviewer notes, signing commands
├── smoke-test.md           logged-in QA checklist to run before submitting
└── screenshots/
    ├── 01-feed-font-1280x800.png
    ├── 02-feed-rewrite-1280x800.png
    ├── 03-popup-1280x800.png
    ├── 04-send-rewrite-1280x800.png
    ├── small-promo-440x280.png
    ├── mockups/            HTML sources for the PNGs above (real font, real popup page)
    └── render.mjs          regenerate PNGs: node store/screenshots/render.mjs
```

The upload file for both stores is the release zip, `build/sopan-santun-v<version>.zip`
(built by `node extension/scripts/pack.mjs`; `manifest.json` at the root).

## Screenshots are drafts

The PNGs in `screenshots/` are rendered from the real Sopan Sans font, the real `overlay.css`
and the real popup page, but the feed around them is a mockup, not a live x.com capture.
The Chrome Web Store expects screenshots of the extension actually running, so before submitting
retake 3–5 real ones and replace the files (keep them 1280×800, 24-bit PNG or JPEG, no alpha):

1. Load `extension/` unpacked in Chrome and open `x.com` logged in.
2. Set the window to 1280×800 (or use DevTools device toolbar with a 1280×800 viewport).
3. With **Sopan font** on, capture a feed with mixed posts → use as `01-feed-font-1280x800.png`.
4. Turn **Rewrite feed** on (or toggle it off/on) and capture a post that was rewritten → `02-...`.
5. Open the toolbar popup on a supported site → `03-...`.
6. Type a swear into the composer, press Post, capture the toast → `04-...`.

The small promo tile (`small-promo-440x280.png`) is not a screenshot and can be uploaded as is.
Regenerate any of the mockups with `node store/screenshots/render.mjs` (needs Chrome or Edge;
set `CHROME=` to override the path; Python + Pillow flattens the PNGs to 24-bit RGB).

## Before you submit — checklist

**Accounts & money (one-time)**
- [ ] Chrome Web Store developer account — one-time $5: https://chrome.google.com/webstore/devconsole
- [ ] Verify the contact email; publisher name (e.g. `ffrizzyy`)
- [ ] Firefox Add-ons (AMO) developer account — free: https://addons.mozilla.org/developers/
- [ ] Optional, only for self-distributed signed `.xpi` (unlisted channel): create AMO API keys at https://addons.mozilla.org/developers/addon/api/key/

**Build**
- [ ] Bump `version` in `extension/manifest.json` if anything changed since the last release, commit, and push a `v<version>` tag — `.github/workflows/extension.yml` runs the tests, packs the zip, runs web-ext lint and attaches the zip to the GitHub release
- [ ] Or locally: `node --test extension/test/extension.test.mjs && node extension/scripts/pack.mjs && npx web-ext lint --source-dir extension --ignore-files "test/**"`
- [ ] Confirm `build/sopan-santun-v<version>.zip` is the file you upload

**QA**
- [ ] Run through [smoke-test.md](smoke-test.md) while logged in (covers the sites and composers that could not be verified logged out: LinkedIn, WhatsApp Web, Telegram Web, YouTube comments, Threads composer)

**Submit**
- [ ] Chrome Web Store: paste fields from [chrome-web-store.md](chrome-web-store.md), upload the zip, screenshots + small promo tile, fill the Privacy practices tab
- [ ] Firefox addons.mozilla.org: paste fields from [firefox-amo.md](firefox-amo.md), upload the same zip, answer the Data collection section, submit for review
- [ ] After approval, add the store links to the Install section of `README.md` and `extension/README.md`

## Firefox signing without listing (unlisted channel)

For a signed `.xpi` that can be shared directly (installs permanently in regular Firefox, no AMO listing):

```sh
npx web-ext sign --source-dir extension --channel unlisted \
  --api-key "$AMO_JWT_ISSUER" --api-secret "$AMO_JWT_SECRET"
```

The signed `.xpi` lands in `web-ext-artifacts/`; share that file.
