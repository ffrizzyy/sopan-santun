(() => {
  "use strict";
  const CFG = globalThis.SOPANKAN_CONFIG;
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
    const KEY = "sopankan-preview";
    const read = () => JSON.parse(localStorage.getItem(KEY) || "{}");
    return {
      get: async () => ({ ...DEFAULTS, ...read() }),
      set: async (obj) => localStorage.setItem(KEY, JSON.stringify({ ...read(), ...obj })),
    };
  })();

  const $ = (id) => document.getElementById(id);
  let settings = { ...DEFAULTS, disabledSites: {} };
  let currentSite = null;

  const enabledFor = (site) => !!(settings.enabled && !settings.disabledSites[site.id]);

  function render() {
    $("enabled").checked = !!settings.enabled;
    $("overlay").checked = !!settings.overlay;
    $("rewriteFeed").checked = !!settings.rewriteFeed;
    $("rewriteSend").checked = !!settings.rewriteSend;
    document.body.classList.toggle("off", !settings.enabled);
    document.querySelectorAll("#sites input").forEach((box) => {
      box.checked = !settings.disabledSites[box.dataset.site];
    });

    const line = $("site-line");
    if (!currentSite) line.textContent = "Not on a supported site";
    else if (!settings.enabled) line.textContent = `Off · ${currentSite.name}`;
    else if (settings.disabledSites[currentSite.id]) line.textContent = `Paused on ${currentSite.name}`;
    else line.textContent = `Active on ${currentSite.name}`;
  }

  async function save(patch) {
    settings = { ...settings, ...patch };
    render();
    await store.set(patch);
  }

  for (const id of ["enabled", "overlay", "rewriteFeed", "rewriteSend"]) {
    $(id).addEventListener("change", (e) => save({ [id]: e.target.checked }));
  }

  // Sites list
  for (const site of CFG.list()) {
    const label = document.createElement("label");
    label.className = "site";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.dataset.site = site.id;
    box.addEventListener("change", () => {
      const disabledSites = { ...settings.disabledSites };
      if (box.checked) delete disabledSites[site.id];
      else disabledSites[site.id] = true;
      save({ disabledSites });
    });
    const name = document.createElement("span");
    name.textContent = site.name;
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.hidden = true;
    tag.textContent = "this tab";
    label.append(box, name, tag);
    $("sites").append(label);
  }

  // Playground: the textarea renders in Sopan Sans (visual demo), the line below shows the real rewrite.
  const tryBox = $("try");
  const tryMeta = $("try-meta");
  function updateTry() {
    const text = tryBox.value;
    if (!text.trim()) {
      tryMeta.textContent = "";
      return;
    }
    const hits = Sopan.find(text);
    if (!hits.length) {
      tryMeta.textContent = "Nothing to soften here.";
      return;
    }
    tryMeta.replaceChildren(
      document.createTextNode("Rewritten: "),
      Object.assign(document.createElement("strong"), { textContent: Sopan.soften(text) })
    );
  }
  tryBox.addEventListener("input", updateTry);

  // Current tab
  function detectCurrentSite() {
    const tabs = globalThis.chrome && globalThis.chrome.tabs;
    if (!tabs) {
      // Plain-page preview: pretend we are on X so the UI can be checked.
      return Promise.resolve(CFG.detect("x.com"));
    }
    return new Promise((res) => {
      try {
        tabs.query({ active: true, currentWindow: true }, (list) => {
          const url = list && list[0] && list[0].url;
          if (!url) return res(null);
          try {
            res(CFG.detect(new URL(url).hostname));
          } catch {
            res(null);
          }
        });
      } catch {
        res(null);
      }
    });
  }

  (async () => {
    settings = await store.get();
    currentSite = await detectCurrentSite();
    if (currentSite) {
      const label = document.querySelector(`#sites input[data-site="${currentSite.id}"]`)?.closest(".site");
      if (label) {
        label.classList.add("current");
        const tag = label.querySelector(".tag");
        if (tag) tag.hidden = false;
      }
    }
    render();
  })();
})();
