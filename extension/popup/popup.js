(() => {
  "use strict";
  const CFG = globalThis.SOPAN_SANTUN_CONFIG;
  const DEFAULTS = { enabled: true, overlay: true, rewriteFeed: true, rewriteSend: true, disabledSites: {} };

  // chrome.storage works in both Chrome and Firefox (callback style).
  // The localStorage fallback only kicks in when popup.html is previewed as a plain page.
  const store = (() => {
    const area = globalThis.chrome && globalThis.chrome.storage && globalThis.chrome.storage.sync;
    if (area) {
      return {
        get: () => new Promise((res) => area.get(DEFAULTS, (v) => res({ ...DEFAULTS, ...(v || {}) }))),
        set: (obj) => new Promise((res) => area.set(obj, res)),
      };
    }
    const KEY = "sopan-santun-preview";
    const read = () => JSON.parse(localStorage.getItem(KEY) || "{}");
    return {
      get: async () => ({ ...DEFAULTS, ...read() }),
      set: async (obj) => localStorage.setItem(KEY, JSON.stringify({ ...read(), ...obj })),
    };
  })();

  const $ = (id) => document.getElementById(id);
  let settings = { ...DEFAULTS, disabledSites: {} };
  let currentSite = null;
  let tabId = null;
  let tabState = null;

  function render() {
    $("enabled").checked = !!settings.enabled;
    $("overlay").checked = !!settings.overlay;
    $("rewriteFeed").checked = !!settings.rewriteFeed;
    $("rewriteSend").checked = !!settings.rewriteSend;
    document.body.classList.toggle("off", !settings.enabled);
    document.querySelectorAll("#sites .site").forEach((pill) => {
      pill.setAttribute("aria-pressed", String(!settings.disabledSites[pill.dataset.site]));
    });

    const line = $("site-line");
    if (!currentSite) line.textContent = "Not on a supported site";
    else if (!settings.enabled) line.textContent = `Off · ${currentSite.name}`;
    else if (settings.disabledSites[currentSite.id]) line.textContent = `Paused on ${currentSite.name}`;
    else if (tabState && tabState.words > 0) line.textContent = `Active on ${currentSite.name} · ${tabState.words} rewritten`;
    else line.textContent = `Active on ${currentSite.name}`;
  }

  async function save(patch) {
    settings = { ...settings, ...patch };
    render();
    await store.set(patch);
    if (tabId != null && currentSite) {
      await new Promise((res) => setTimeout(res, 150));
      tabState = await pingState(tabId);
      render();
    }
  }

  for (const id of ["enabled", "overlay", "rewriteFeed", "rewriteSend"]) {
    $(id).addEventListener("change", (e) => save({ [id]: e.target.checked }));
  }

  for (const site of CFG.list()) {
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "site";
    pill.dataset.site = site.id;
    pill.textContent = site.name;
    pill.addEventListener("click", () => {
      const disabledSites = { ...settings.disabledSites };
      if (disabledSites[site.id]) delete disabledSites[site.id];
      else disabledSites[site.id] = true;
      save({ disabledSites });
    });
    $("sites").append(pill);
  }

  // Current tab: detect the site and inject the content scripts if the tab was open before the extension loaded.
  function activeTab() {
    const tabs = globalThis.chrome && globalThis.chrome.tabs;
    if (!tabs) return Promise.resolve(null);
    return new Promise((res) => {
      try {
        tabs.query({ active: true, currentWindow: true }, (list) => res((list && list[0]) || null));
      } catch {
        res(null);
      }
    });
  }

  function callScripting(method, details) {
    return new Promise((res) => {
      try {
        globalThis.chrome.scripting[method](details, (value) => {
          void globalThis.chrome.runtime.lastError;
          res(value);
        });
      } catch {
        res(undefined);
      }
    });
  }

  function pingState(id) {
    return callScripting("executeScript", {
      target: { tabId: id },
      func: () => globalThis.__sopanSantunState || null,
    }).then((res) => (res && res[0] ? res[0].result : null));
  }

  // Reads the content script's state; injects the scripts first if the tab was
  // opened before the extension loaded.
  async function injectInto(id) {
    if (!globalThis.chrome || !globalThis.chrome.scripting) return null;
    let state = await pingState(id);
    if (state) return state;
    await callScripting("insertCSS", { target: { tabId: id }, files: ["src/overlay.css"] });
    await callScripting("executeScript", {
      target: { tabId: id },
      files: ["src/soften.js", "src/config.js", "src/content.js"],
    });
    await new Promise((res) => setTimeout(res, 180));
    state = await pingState(id);
    return state || null;
  }

  (async () => {
    const manifest = globalThis.chrome?.runtime?.getManifest?.();
    if (manifest && manifest.version) $("version").textContent = `v${manifest.version}`;
    settings = await store.get();
    const tab = await activeTab();
    if (tab) {
      tabId = tab.id;
      let host = null;
      try {
        host = new URL(tab.url).hostname;
      } catch {}
      currentSite = host ? CFG.detect(host) : null;
      if (currentSite) {
        document.querySelector(`#sites .site[data-site="${currentSite.id}"]`)?.classList.add("current");
        render();
        tabState = await injectInto(tab.id);
      }
    } else if (!globalThis.chrome || !globalThis.chrome.tabs) {
      // Plain-page preview: pretend we are on X so the UI can be checked.
      currentSite = CFG.detect("x.com");
      document.querySelector(`#sites .site[data-site="${currentSite.id}"]`)?.classList.add("current");
    }
    render();
  })();
})();
