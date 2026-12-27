# Logged-in smoke test (run before submitting)

The live selector audit was done logged out, so composers and the login-walled sites were never
confirmed. Run this once while logged in to your own accounts before uploading to a store.
Use a throwaway post / private chat or cancel the send where possible.

Legend: ✅ works · ⚠️ works with a caveat (write it down) · ❌ broken (fix the selector in
`extension/src/config.js`, then run `node extension/scripts/sync.mjs` and re-test)

For every site, check four things:

1. **Font** — with *Sopan font* on, posts/comments/messages render in Sopan Sans (swears look polite, red squiggle); toggling it off restores the site font. Site chrome (menus, buttons) stays untouched.
2. **Feed rewrite** — a post with a swear shows the polite word *as actual text* (select + copy to confirm); toggling *Rewrite feed* off restores the original wording.
3. **Send rewrite** — type `what the fuck` in the composer, press send; the toast "Sopan Santun softened 1 word" appears and the sent text is polite (for DMs, send to yourself / a test chat; for comments and posts you can delete after).
4. **Popup** — shows `Active on <site>`, the site pill carries the red dot, pausing the site stops all three effects, and the rewritten count goes up when posts are rewritten.

| Site | Font | Feed rewrite | Send rewrite (Enter / button) | Popup | Notes |
| --- | --- | --- | --- | --- | --- |
| X / Twitter | | | | | composer = inline reply + modal; test DM too |
| Instagram | | | | | caption in create dialog + comment box + DM |
| Threads | | | | | composer is a modal dialog; handle sits inside the post container |
| TikTok | | | | | caption text + comment box |
| YouTube | | | | | title/description verified; **comments + reply box unverified**; live chat input |
| Facebook / Messenger | | | | | post comments + Messenger chat composer |
| Reddit | | | | | new UI `shreddit` composer + old.reddit textarea + reply |
| LinkedIn | | | | | **never verified** (auth wall): feed posts, comments, comment box |
| WhatsApp Web | | | | | **never verified** (phone link): chat bubbles + footer input |
| Telegram Web | | | | | **never verified** (QR login): bubbles + `.input-message-input` |

Also quick-check on X (or any site):

- [ ] Master switch off → everything stops; on → resumes without a refresh.
- [ ] Reload the page with the extension on → effects come back automatically.
- [ ] Tab opened before enabling the extension → opening the popup injects it (no refresh needed).
- [ ] Dark mode / themed site: the toast is still readable, the font swap keeps colours.
- [ ] Arabic / RTL or emoji text in a post is not broken by the font overlay.
- [ ] No console errors in the page (`F12` → Console) caused by `content.js`.
