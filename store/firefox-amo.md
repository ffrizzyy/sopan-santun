# Firefox Add-ons (AMO) — submission sheet

Console: https://addons.mozilla.org/developers/ (free account)
The extension ships the AMO keys in `manifest.json` already: stable id `sopan-santun@ffrizzyy.dev`,
`strict_min_version: "142.0"`, `data_collection_permissions.required: ["none"]`.
The packed zip passes `web-ext lint` with 0 errors / 0 warnings.

## Basic information tab

| Field | Value |
| --- | --- |
| Add-on name | `Sopan Santun` |
| Suggested add-on URL | `sopan-santun` |
| Add-on summary (≤250 chars) | `A font that stops you from cursing. Renders posts in Sopan Sans and rewrites swears into polite words on 10 social sites — English and Indonesian.` (146 chars) |
| Categories | Social & Communication |
| Tags | font, swearing, profanity, polite, indonesian, english, social media, productivity |
| License | MIT License (applies to the extension code; the bundled Sopan Sans font is under the SIL Open Font License — `fonts/OFL.txt` ships in the package and is noted in the description) |
| Privacy policy | https://github.com/ffrizzyy/sopan-santun/blob/main/extension/PRIVACY.md |
| Homepage | https://github.com/ffrizzyy/sopan-santun |
| Support email / URL | https://github.com/ffrizzyy/sopan-santun/issues |
| Version notes | `Adds Threads support. Popup version now comes from the manifest. Adds MIT license and privacy policy.` |

### Description (paste as is)

```
Sopan Santun is built on the Sopan Sans font: it softens swearing on social media — English and Indonesian — in three ways you can toggle separately:

• Sopan font — renders posts, comments, captions and messages in Sopan Sans, so typed swears look like polite words ("what the fuck" shows as "what the freak", with a red squiggle). The text itself is unchanged.
• Rewrite feed — actually replaces swear words in what you read with the polite word for the context, so copy/paste gives clean text. Context is respected: "lu mau makan babi" (pork) is left alone while "ah babi" becomes "ah elah". Turning it off restores the original text.
• Rewrite on send — softens your post, comment or DM right before it goes out. A small toast tells you how many words were softened.

Works on X / Twitter, Instagram, Threads, TikTok, YouTube, Facebook / Messenger, Reddit, LinkedIn, WhatsApp Web and Telegram Web. Each site has its own pause pill in the popup.

Privacy: everything runs locally in your browser. Nothing is collected, sent or downloaded — no analytics, no network requests, no account. Your settings live in the browser's extension storage. The font is bundled.

Fan-made extension for the open-source Sopan Sans font by clarsbyte (SIL Open Font License). Not affiliated with any of the social networks it runs on. Extension code: MIT.
```

### Screenshots

Upload `store/screenshots/*.png` (the four 1280×800 shots; AMO accepts PNG/JPEG of any size and shows
them in a 3:2-ish frame). Replace the mockups with real captures before submitting — see `store/README.md`.
No promo images are required on AMO.

## Data collection tab

- The manifest declares `browser_specific_settings.gecko.data_collection_permissions.required = ["none"]`.
- In the form, select **No** for collecting/transferring any data (nothing is collected).
- Privacy policy consent: not required when nothing is collected; the link above is still provided.

## Notes to reviewer (English, paste as is)

```
Sopan Santun is a cosmetic text extension for social media. It bundles the Sopan Sans font (SIL Open Font License, fonts/OFL.txt) and a small local word-softening model (src/soften.js). No network requests, no remote code, no analytics, no data collection.

What it does:
- Overlay: adds a CSS class on supported sites and applies the bundled font to user-written content (posts, comments, captions, messages).
- Rewrite feed: rewrites swear words inside user-content text nodes in the feed, keeping the original text so turning the toggle off restores the page.
- Rewrite on send: softens the text of the composer just before the site sends it (keydown Enter, click on the send button, form submit).

Permissions:
- storage: stores the on/off toggles and the paused-sites list.
- activeTab + scripting: when the user clicks the toolbar icon, the popup injects the bundled content scripts into the already-open active tab (supported sites only) and reads back a word count.
- Content scripts are declared only for the 10 supported social media hosts. No host_permissions are requested.
- The bundled font is exposed via web_accessible_resources to those same hosts only.

How to test:
1. Install the add-on and open https://x.com (logged out is fine).
2. Click the Sopan Santun toolbar icon: the popup lists the sites and toggles.
3. On the page, open any post/comment text to see it rendered in the bundled font; toggle "Sopan font" off to see the original rendering.
4. Toggle the three switches in the popup: the page updates immediately (a class on <html> switches the bundled font on the content selectors, and the feed rewriter starts/stops); turning a feature off restores the original page.<br>
No account is required to inspect the code: all logic is in extension/src/content.js, selectors in extension/src/config.js, the local model in extension/src/soften.js.

Source code: https://github.com/ffrizzyy/sopan-santun (extension/, MIT license).
Site selectors live in extension/src/config.js; the feed rewriter is extension/src/content.js.
```

## Files & channels

- Upload file: `build/sopan-santun-v0.3.0.zip` (same zip as the Chrome Web Store; `manifest.json` at root).
- **Listed on AMO** (default): upload on the AMO developer hub, attach the source repo URL, submit for review (usually under a day).
- **Unlisted / self-distributed** (signed `.xpi`, no public listing):

```sh
npx web-ext sign --source-dir extension --channel unlisted \
  --api-key "$AMO_JWT_ISSUER" --api-secret "$AMO_JWT_SECRET"
```

The signed package is written to `web-ext-artifacts/` and installs permanently in regular Firefox.
