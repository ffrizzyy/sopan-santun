// Per-site selectors for Sopan Santun. Shared by the content script and the popup.
// content    – elements that hold user-written text (posts, comments, captions, messages)
// composers  – editable elements where the user writes text to send
// sendButtons– buttons that submit a composer (best effort; labels are a fallback)
// sendLabels – regex (source) for send-ish button labels, matched against aria-label and text
globalThis.SOPAN_SANTUN_CONFIG = {
  version: 1,
  sites: {
    x: {
      id: "x",
      name: "X / Twitter",
      hosts: ["x.com", "twitter.com", "mobile.twitter.com"],
      content: [
        'article [lang][dir="auto"]',
        'main [dir="auto"]',
        '[role="dialog"] [dir="auto"]',
        '[data-testid="tweetText"]',
        '[data-testid="UserDescription"]',
      ],
      composers: [
        'div[role="textbox"][contenteditable="true"]',
        '[data-testid^="tweetTextarea_"][contenteditable="true"]',
        "[contenteditable=\"true\"]",
        "textarea",
      ],
      sendButtons: [
        '[data-testid="tweetButtonInline"]',
        '[data-testid="tweetButton"]',
        '[data-testid="dmComposerSendButton"]',
      ],
      sendLabels: "post( text)?|post reply|reply|send|kirim|balas",
    },
    instagram: {
      id: "instagram",
      name: "Instagram",
      hosts: ["instagram.com", "www.instagram.com"],
      content: [
        'main [dir="auto"]',
        '[role="dialog"] [dir="auto"]',
        "article h1",
      ],
      composers: [
        'div[role="textbox"][contenteditable="true"]',
        'form textarea',
      ],
      sendButtons: [],
      sendLabels: "post|share|send|reply|comment|kirim|balas|bagikan",
    },
    threads: {
      id: "threads",
      name: "Threads",
      hosts: ["threads.com", "www.threads.com", "threads.net", "www.threads.net"],
      content: [
        '[data-pressable-container] span[dir="auto"]',
        '[role="dialog"] span[dir="auto"]',
      ],
      composers: [
        'div[role="textbox"][contenteditable="true"]',
        '[contenteditable="true"][data-lexical-editor="true"]',
        "textarea",
      ],
      sendButtons: [],
      sendLabels: "post|share|send|reply|comment|kirim|balas|bagikan",
    },
    tiktok: {
      id: "tiktok",
      name: "TikTok",
      hosts: ["tiktok.com", "www.tiktok.com"],
      content: [
        '[data-e2e="browse-video-desc"]',
        '[data-e2e="video-desc"]',
        '[data-e2e="comment-level-1"]',
        '[data-e2e="comment-level-2"]',
        '[data-e2e="search-comment"]',
        '[data-e2e="message-text"]',
        '[data-e2e="chat-message"]',
      ],
      composers: [
        '[data-e2e="comment-input"] [contenteditable="true"]',
        '.public-DraftEditor-content[contenteditable="true"]',
        'div[role="textbox"][contenteditable="true"]',
      ],
      sendButtons: ['[data-e2e="comment-post"]'],
      sendLabels: "post|send|reply|comment|kirim|balas",
    },
    youtube: {
      id: "youtube",
      name: "YouTube",
      hosts: ["youtube.com", "www.youtube.com", "m.youtube.com"],
      content: [
        "ytd-comment-view-model #content-text",
        "ytd-comment-renderer #content-text",
        "ytd-watch-metadata #description-inline-expander",
        "ytd-watch-metadata #title h1",
        "yt-live-chat-text-message-renderer #message",
        "ytd-post-view-model #content-text",
        "ytd-backstage-post-thread-renderer #content-text",
      ],
      composers: [
        "ytd-commentbox #contenteditable-root",
        'ytd-commentbox div[contenteditable="true"]',
        'yt-live-chat-message-input-renderer div[contenteditable="true"]',
        'div[role="textbox"][contenteditable="true"]',
      ],
      sendButtons: [
        "ytd-commentbox #submit-button button",
        "ytd-commentbox #submit-button",
        "yt-live-chat-message-input-renderer #send-button button",
      ],
      sendLabels: "comment|send|reply|kirim|balas",
    },
    facebook: {
      id: "facebook",
      name: "Facebook / Messenger",
      hosts: ["facebook.com", "www.facebook.com", "m.facebook.com", "messenger.com", "www.messenger.com"],
      content: [
        '[role="article"] div[dir="auto"]',
        '[role="main"] div[dir="auto"]',
        '[data-ad-preview="message"] div[dir="auto"]',
      ],
      composers: [
        'div[role="textbox"][contenteditable="true"]',
        'div[contenteditable="true"]',
      ],
      sendButtons: [],
      sendLabels: "post|send|comment|reply|share|kirim|balas|bagikan",
    },
    reddit: {
      id: "reddit",
      name: "Reddit",
      hosts: ["reddit.com", "www.reddit.com", "old.reddit.com", "new.reddit.com"],
      content: [
        'shreddit-post [slot="text-body"]',
        'shreddit-comment [slot="comment"]',
        '[data-testid="post-content"]',
        '[data-testid="comment"]',
        '[data-testid="comment-content"]',
        'div[data-click-id="text"]',
        "div.md",
      ],
      composers: [
        'div[role="textbox"][contenteditable="true"]',
        "shreddit-composer textarea",
        'textarea[name="text"]',
        'textarea[data-testid="comment-text-area"]',
      ],
      sendButtons: [
        'button[type="submit"]',
        '[data-testid="comment-submit-button"]',
      ],
      sendLabels: "comment|reply|post|send|kirim|balas",
    },
    linkedin: {
      id: "linkedin",
      name: "LinkedIn",
      hosts: ["linkedin.com", "www.linkedin.com"],
      content: [
        ".update-components-text",
        ".feed-shared-update-v2 .break-words",
        ".comments-comment-item__main-content",
        ".comments-comment-item-content-body",
        ".feed-shared-inline-show-more-text",
        ".attributed-text-segment-list__content",
      ],
      composers: [
        'div[role="textbox"][contenteditable="true"]',
        '.ql-editor[contenteditable="true"]',
      ],
      sendButtons: [
        ".comments-comment-box__submit-button",
        "button.share-actions__primary-action",
      ],
      sendLabels: "post|comment|send|reply|kirim|balas",
    },
    whatsapp: {
      id: "whatsapp",
      name: "WhatsApp Web",
      hosts: ["web.whatsapp.com"],
      content: [
        "#main .copyable-text span.selectable-text",
        "#main span.selectable-text",
      ],
      composers: [
        '#main footer div[contenteditable="true"][data-tab]',
        '#main footer div[contenteditable="true"]',
      ],
      sendButtons: [
        'button[aria-label="Send"]',
        '[data-icon="send"]',
        '[data-icon="send-light"]',
      ],
      sendLabels: "send|kirim",
    },
    telegram: {
      id: "telegram",
      name: "Telegram Web",
      hosts: ["web.telegram.org"],
      content: [
        ".text-content",
        ".translatable-message",
      ],
      composers: [
        "#editable-message-text",
        '.input-message-input[contenteditable="true"]',
        '.message-input [contenteditable="true"]',
        '.new-message-wrapper [contenteditable="true"]',
      ],
      sendButtons: [
        ".send",
        "button.send",
        ".btn-send",
      ],
      sendLabels: "send|kirim",
    },
  },

  // Returns the site entry (with id) for a hostname, or null.
  detect(hostname) {
    if (globalThis.SOPAN_SANTUN_SITE_OVERRIDE) {
      const forced = this.sites[globalThis.SOPAN_SANTUN_SITE_OVERRIDE];
      if (forced) return forced;
    }
    const host = String(hostname || "").toLowerCase();
    for (const site of Object.values(this.sites)) {
      for (const h of site.hosts) {
        if (host === h || host.endsWith("." + h)) return site;
      }
    }
    return null;
  },

  list() {
    return Object.values(this.sites);
  },
};
