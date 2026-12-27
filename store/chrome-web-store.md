# Chrome Web Store — submission sheet

Console: https://chrome.google.com/webstore/devconsole (one-time $5 developer registration)

## Package

| Field | Value |
| --- | --- |
| Upload file | `build/sopan-santun-v0.3.0.zip` (16 files, `manifest.json` at the zip root) |
| Version | `0.3.0` (from `extension/manifest.json`) |
| Icon | taken from the package (`icons/icon128.png`) |

## Store listing tab

| Field | Value |
| --- | --- |
| Store name (from manifest) | `Sopan Santun` |
| Short description (≤132 chars, from manifest) | `A font that stops you from cursing. Renders and rewrites swears into polite words on social media — English and Indonesian.` (123 chars) |
| Category | Social Networking |
| Language | English |
| Homepage URL | https://github.com/ffrizzyy/sopan-santun |
| Support URL | https://github.com/ffrizzyy/sopan-santun/issues |
| Privacy policy URL | https://github.com/ffrizzyy/sopan-santun/blob/main/extension/PRIVACY.md |
| Mature content | No |
| Screenshots | `store/screenshots/01-feed-font-1280x800.png`, `02-feed-rewrite-1280x800.png`, `03-popup-1280x800.png`, `04-send-rewrite-1280x800.png` — replace with real captures first, see `store/README.md` |
| Small promo tile | `store/screenshots/small-promo-440x280.png` |
| Pricing | Free |
| Visibility | Public |
| Regions | All |

### Detailed description (paste as is)

```
Sopan Santun is a browser extension built on the Sopan Sans font: it softens swearing on social media — English and Indonesian — in three ways you can toggle separately.

• Sopan font — renders posts, comments, captions and messages in Sopan Sans, so typed swears look like polite words ("what the fuck" shows as "what the freak", with a red squiggle). The text itself is unchanged.
• Rewrite feed — actually replaces swear words in what you read with the polite word for the context, so copy/paste gives clean text. Context is respected: "lu mau makan babi" (pork) is left alone while "ah babi" becomes "ah elah". Turning it off restores the original text.
• Rewrite on send — softens your post, comment or DM right before it goes out, so other people receive the polite version. A small toast tells you how many words were softened.

Where it works: X / Twitter, Instagram, Threads, TikTok, YouTube, Facebook / Messenger, Reddit, LinkedIn, WhatsApp Web and Telegram Web. Each site has its own on/off pill in the popup, next to a master switch and the three feature toggles.

Privacy: everything runs locally in your browser. Nothing is collected, sent or downloaded — no analytics, no network requests, no account. Your settings (a few on/off switches) are kept in the browser's extension storage. The font is bundled with the extension.

Sopan Santun is a fan-made extension for the open-source Sopan Sans font by clarsbyte (SIL Open Font License) and is not affiliated with any of the social networks it runs on. Extension code: MIT.
```

## Privacy practices tab

**Single purpose (paste as is):**

```
Softens swearing on social media: renders user-written content in the Sopan Sans font and rewrites swear words into polite words both in the feed and right before a post or message is sent.
```

**Permission justifications:**

| Permission | Justification (paste as is) |
| --- | --- |
| `storage` | Stores the user's on/off settings: the master switch, the three feature toggles and the list of paused sites. No browsing data is stored. |
| `activeTab` | When the user opens the popup, the extension reads the active tab's URL to detect whether it is a supported site, and injects the bundled content scripts into that already-open tab so the user does not have to refresh it. |
| `scripting` | Injects the bundled content scripts and stylesheet into the already-open active tab when the popup is opened, and reads the content script's softened-word count to display in the popup. |
| Host permissions | None requested. Content scripts are declared statically only for the 10 supported sites: x.com, twitter.com, mobile.twitter.com, instagram.com, threads.com, threads.net, tiktok.com, youtube.com, m.youtube.com, facebook.com, m.facebook.com, messenger.com, reddit.com, old.reddit.com, new.reddit.com, linkedin.com, web.whatsapp.com, web.telegram.org (and their www. / m. hosts). |

**Remote code:** No, I am not using Remote Code.

**Data usage (what user data do you plan to collect?):** leave every category unchecked. The extension processes page text locally in memory only; it transmits nothing.

**Certifications:** tick all three (data is not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not used or transferred to determine creditworthiness or for lending purposes).

**Privacy policy:** the policy URL above (the file is `extension/PRIVACY.md` in the repo).

**Account / publisher notes**

- One-time $5 registration fee; verify the contact email before submitting.
- EU Digital Services Act section: select **non-trader** unless you are publishing commercially.
- Review typically takes 1–3 days; "Rewrite feed" modifies the DOM, so if a reviewer asks, point at `extension/README.md` → "How it works" (the toggle restores originals; no data leaves the page).
- After the first approval, later versions are a single zip upload on the Package tab.
