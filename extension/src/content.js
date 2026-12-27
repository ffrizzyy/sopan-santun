// Sopan Santun content script.
// 1. Font overlay: Sopan Sans renders swears inside user content as polite words (visual only).
// 2. Feed rewrite: actually rewrites swears in posts/comments into polite words (restorable).
// 3. Send rewrite: softens the text of a post/comment/DM right before it is sent.
(() => {
  "use strict";
  if (globalThis.__sopanSantunLoaded) return;
  globalThis.__sopanSantunLoaded = true;

  const CFG = globalThis.SOPAN_SANTUN_CONFIG;
  const ext = globalThis.SOPAN_SANTUN_MOCK || (globalThis.chrome && globalThis.chrome.storage ? globalThis.chrome : globalThis.browser);
  if (!CFG || !ext || typeof Sopan === "undefined" || !document.documentElement) return;

  const SITE = CFG.detect(location.hostname);
  if (!SITE) return;

  const CONTENT_SEL = SITE.content.join(",");
  const COMPOSER_SEL = SITE.composers.join(",");
  const SEND_SEL = SITE.sendButtons.join(",");
  const CLICK_BTN_SEL = [...SITE.sendButtons, "button", '[role="button"]'].join(",");
  const SEND_LABEL = new RegExp(`^(${SITE.sendLabels})$`, "i");
  const SKIP_SEL = 'script,style,noscript,textarea,select,option,[contenteditable="true"],[data-sopan-santun-ignore]';
  const ROOT = document.documentElement;
  ROOT.dataset.sopanSantunSite = SITE.id;

  const DEFAULTS = { enabled: true, overlay: true, rewriteFeed: true, rewriteSend: true, disabledSites: {} };
  let settings = { ...DEFAULTS, disabledSites: {} };

  const isActive = () => !!(settings.enabled && !(settings.disabledSites && settings.disabledSites[SITE.id]));

  // ---------- 1. Font overlay ----------

  function applyOverlay() {
    ROOT.classList.toggle("sopan-santun-font", isActive() && !!settings.overlay);
  }

  // ---------- 2. Feed rewrite ----------

  const feed = {
    observer: null,
    records: new Map(), // Text node -> { orig, written, count }
    dirty: new Set(),
    timer: 0,
    pruneTimer: 0,
  };

  function syncState() {
    let words = 0;
    for (const rec of feed.records.values()) words += rec.count || 0;
    globalThis.__sopanSantunState = {
      loaded: true,
      active: isActive(),
      rewriteFeed: !!settings.rewriteFeed,
      words,
    };
  }

  function isSkippedText(node) {
    const parent = node.parentElement;
    return !parent || !!parent.closest(SKIP_SEL);
  }

  // Applies Sopan.find() hits (offsets into the container's combined text) back
  // onto its text nodes. Hits that straddle two nodes are left alone.
  function rewriteRanges(ranges, combined) {
    if (combined.length < 3 || !/[A-Za-z]/.test(combined)) return;
    const hits = Sopan.find(combined);
    if (!hits.length) return;
    let hi = 0;
    for (const r of ranges) {
      while (hi < hits.length && hits[hi].end <= r.start) hi++;
      let out = "";
      let last = r.start;
      let count = 0;
      for (let j = hi; j < hits.length && hits[j].start < r.end; j++) {
        const h = hits[j];
        if (h.start < r.start || h.end > r.end) continue;
        out += combined.slice(last, h.start) + h.word;
        last = h.end;
        count++;
      }
      if (!count) continue;
      out += combined.slice(last, r.end);
      const cur = r.node.data;
      if (out === cur) continue;
      r.node.data = out;
      feed.records.set(r.node, { orig: cur, written: out, count });
    }
    syncState();
  }

  const INLINE_DISPLAY = new Set(["inline", "inline-block", "inline-flex", "inline-grid", "inline-table", "contents"]);

  // The nearest non-inline ancestor inside the container (paragraphs, list items...).
  function blockOf(node, container) {
    let el = node.parentElement;
    while (el && el !== container) {
      if (!INLINE_DISPLAY.has(getComputedStyle(el).display)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function hasBrBetween(a, b) {
    try {
      const range = document.createRange();
      range.setStartAfter(a);
      range.setEndBefore(b);
      return !!range.cloneContents().querySelector("br");
    } catch {
      return false;
    }
  }

  // Rewrites one user-content container. The container's whole text is softened
  // together (so context words like "makan babi" still count even when a site
  // splits the text across spans), then the result is written back per node.
  function rewriteContainer(container) {
    if (!container || !container.isConnected) return;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let total = 0;
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!n.data || isSkippedText(n)) continue;
      nodes.push(n);
      total += n.data.length;
    }
    if (!nodes.length) return;
    if (total > 8000) {
      for (const n of nodes) {
        const rec = feed.records.get(n);
        if (rec && rec.written === n.data) continue;
        rewriteRanges([{ node: n, start: 0, end: n.data.length }], n.data);
      }
      return;
    }
    const ranges = [];
    let combined = "";
    let prev = null;
    let prevBlock;
    for (const node of nodes) {
      const block = blockOf(node, container);
      if (prev && (block !== prevBlock || hasBrBetween(prev, node))) combined += "\n";
      const start = combined.length;
      combined += node.data;
      ranges.push({ node, start, end: combined.length });
      prev = node;
      prevBlock = block;
    }
    rewriteRanges(ranges, combined);
  }

  // Rewrites everything inside `el` that sits in a user-content container.
  function processRoot(el) {
    if (el.nodeType === 3) {
      const parent = el.parentElement;
      const container = parent && parent.closest(CONTENT_SEL);
      if (container) rewriteContainer(container);
      return;
    }
    if (el.nodeType !== 1 || !el.isConnected) return;
    const container = el.closest(CONTENT_SEL);
    if (container) {
      rewriteContainer(container);
      return;
    }
    for (const c of el.querySelectorAll(CONTENT_SEL)) rewriteContainer(c);
  }

  function onMutations(mutations) {
    for (const m of mutations) {
      if (m.type === "characterData") {
        if (m.target.parentElement && m.target.parentElement.closest(CONTENT_SEL)) feed.dirty.add(m.target);
      } else {
        for (const n of m.addedNodes) {
          if (n.nodeType === 3) {
            if (n.parentElement && n.parentElement.closest(CONTENT_SEL)) feed.dirty.add(n);
          } else if (n.nodeType === 1 && !n.hasAttribute("data-sopan-santun-ignore")) {
            feed.dirty.add(n);
          }
        }
      }
    }
    if (feed.dirty.size && !feed.timer) feed.timer = setTimeout(flushFeed, 80);
  }

  function flushFeed() {
    feed.timer = 0;
    const roots = [...feed.dirty];
    feed.dirty.clear();
    for (const r of roots) {
      try {
        processRoot(r);
      } catch {}
    }
  }

  function pruneRecords() {
    let pruned = false;
    for (const node of feed.records.keys()) {
      if (!node.isConnected) {
        feed.records.delete(node);
        pruned = true;
      }
    }
    if (pruned) syncState();
  }

  function startFeed() {
    if (feed.observer) return;
    feed.observer = new MutationObserver(onMutations);
    feed.observer.observe(document.body || ROOT, { childList: true, subtree: true, characterData: true });
    for (const container of document.querySelectorAll(CONTENT_SEL)) rewriteContainer(container);
    feed.pruneTimer = setInterval(pruneRecords, 60000);
  }

  function stopFeed() {
    if (feed.observer) {
      feed.observer.disconnect();
      feed.observer = null;
    }
    clearTimeout(feed.timer);
    feed.timer = 0;
    clearInterval(feed.pruneTimer);
    feed.pruneTimer = 0;
    feed.dirty.clear();
    for (const [node, rec] of feed.records) {
      if (node.isConnected && node.data === rec.written) node.data = rec.orig;
    }
    feed.records.clear();
    syncState();
  }

  // ---------- 3. Send rewrite ----------

  let lastComposer = null;

  const isField = (el) => el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;

  function composerText(el) {
    return isField(el) ? el.value : el.innerText ?? el.textContent ?? "";
  }

  function composerOf(node) {
    const el = node instanceof Element ? node : node && node.parentElement;
    return el && el.closest ? el.closest(COMPOSER_SEL) : null;
  }

  function usableComposer(el) {
    return !!el && el.isConnected && !el.disabled && !el.readOnly && composerText(el).trim().length > 0;
  }

  function setComposerText(el, text) {
    if (isField(el)) {
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
      el.focus();
      setter.call(el, text);
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
      return;
    }
    el.focus();
    const sel = window.getSelection();
    if (sel) {
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    let ok = false;
    try {
      ok = document.execCommand("insertText", false, text);
    } catch {}
    if (!ok) {
      el.textContent = text;
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
    }
  }

  function softenComposer(el) {
    if (!el || !el.isConnected || el.disabled || el.readOnly) return false;
    const before = composerText(el);
    if (!before || before.length < 3 || before.length > 10000 || !/[A-Za-z]/.test(before)) return false;
    const hits = Sopan.find(before);
    if (!hits.length) return false;
    let after = "";
    let last = 0;
    for (const h of hits) {
      after += before.slice(last, h.start) + h.word;
      last = h.end;
    }
    after += before.slice(last);
    if (after === before) return false;
    setComposerText(el, after);
    toast(`Sopan Santun softened ${hits.length} word${hits.length > 1 ? "s" : ""}`);
    return true;
  }

  function buttonLabel(el) {
    const raw = (el.getAttribute && (el.getAttribute("aria-label") || el.getAttribute("title"))) || el.innerText || el.textContent || "";
    return raw.trim().split("\n")[0].trim();
  }

  function isSendButton(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SEND_SEL) {
      try {
        if (el.matches(SEND_SEL)) return true;
      } catch {}
    }
    return SEND_LABEL.test(buttonLabel(el));
  }

  // Finds the composer a send button belongs to: inside the same form, else in the
  // nearest ancestor, else the most recently focused composer.
  function findComposerFor(btn) {
    const form = btn.closest("form");
    if (form) {
      const hit = [...form.querySelectorAll(COMPOSER_SEL)].reverse().find(usableComposer);
      if (hit) return hit;
    }
    let a = btn.parentElement;
    for (let depth = 0; a && depth < 40 && a !== document.body; a = a.parentElement, depth++) {
      let hit = null;
      try {
        hit = [...a.querySelectorAll(COMPOSER_SEL)].reverse().find(usableComposer);
      } catch {}
      if (hit) return hit;
    }
    return usableComposer(lastComposer) ? lastComposer : null;
  }

  const eventTarget = (e) => {
    const path = e.composedPath ? e.composedPath() : null;
    return path && path[0] instanceof Element ? path[0] : e.target;
  };

  document.addEventListener(
    "focusin",
    (e) => {
      const c = composerOf(eventTarget(e));
      if (c) lastComposer = c;
    },
    true
  );

  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return;
      if (!isActive() || !settings.rewriteSend) return;
      const el = composerOf(eventTarget(e));
      if (el) softenComposer(el);
    },
    true
  );

  document.addEventListener(
    "click",
    (e) => {
      if (!isActive() || !settings.rewriteSend) return;
      const t = eventTarget(e);
      if (!(t instanceof Element)) return;
      const btn = t.closest(CLICK_BTN_SEL);
      if (!btn || !isSendButton(btn)) return;
      const el = findComposerFor(btn);
      if (el) softenComposer(el);
    },
    true
  );

  document.addEventListener(
    "submit",
    (e) => {
      if (!isActive() || !settings.rewriteSend) return;
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      for (const c of form.querySelectorAll(COMPOSER_SEL)) softenComposer(c);
    },
    true
  );

  // ---------- Toast ----------

  let toastHost = null;
  let toastTimer = 0;

  function toast(message) {
    if (!toastHost) {
      toastHost = document.createElement("div");
      toastHost.id = "sopan-santun-toast-host";
      toastHost.setAttribute("data-sopan-santun-ignore", "");
      toastHost.style.cssText =
        "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;";
      const shadow = toastHost.attachShadow({ mode: "open" });
      const pill = document.createElement("div");
      pill.style.cssText =
        "font:600 13px/1.4 system-ui,sans-serif;color:#fcf5e6;background:#12101a;padding:9px 16px;border-radius:999px;" +
        "box-shadow:0 6px 24px rgba(0,0,0,.25);opacity:0;transition:opacity .18s ease,transform .18s ease;transform:translateY(6px);";
      shadow.append(pill);
      (document.body || ROOT).append(toastHost);
    }
    const pill = toastHost.shadowRoot.firstChild;
    pill.textContent = message;
    pill.style.opacity = "1";
    pill.style.transform = "translateY(0)";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      pill.style.opacity = "0";
      pill.style.transform = "translateY(6px)";
    }, 2400);
  }

  // ---------- Settings ----------

  function refresh() {
    applyOverlay();
    if (isActive() && settings.rewriteFeed) startFeed();
    else stopFeed();
    syncState();
  }

  syncState();

  try {
    ext.storage.sync.get(DEFAULTS, (got) => {
      settings = { ...DEFAULTS, ...(got || {}) };
      refresh();
    });
  } catch {
    refresh();
  }

  if (ext.storage.onChanged && ext.storage.onChanged.addListener) {
    ext.storage.onChanged.addListener((changes, area) => {
      if (area && area !== "sync") return;
      let touched = false;
      for (const key of Object.keys(DEFAULTS)) {
        if (key in changes) {
          settings[key] = changes[key].newValue ?? DEFAULTS[key];
          touched = true;
        }
      }
      if (touched) refresh();
    });
  }
})();
