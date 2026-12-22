(() => {
  "use strict";
  if (window.__CLASSROOM_GOOGLE_SEARCH_V1__) return;
  window.__CLASSROOM_GOOGLE_SEARCH_V1__ = true;

  const config = window.CLASSROOM_CONFIG || {};
  const state = { loaded: false, loading: false, open: false };

  const style = document.createElement("style");
  style.id = "classroom-google-search-style";
  style.textContent = [
    "#classroom-google-search{position:fixed;z-index:2147483001;inset:0;display:none;width:100vw;height:100vh;height:100dvh;margin:0;padding:0;border:0;border-radius:0;background:#f7f8f5;color:#1c3032;font:14px system-ui,sans-serif;overflow:hidden}",
    "#classroom-google-search.open{display:flex;flex-direction:column}",
    "#classroom-google-search *{box-sizing:border-box}",
    "#classroom-google-search .cgs-header{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;min-height:54px;padding:8px 14px 8px 18px;background:linear-gradient(100deg,#1b4650,#286b62);color:#fff;box-shadow:0 3px 12px #173b3b30}",
    "#classroom-google-search .cgs-title{font-weight:750;font-size:14px;letter-spacing:.09em}",
    "#classroom-google-search .cgs-close{width:38px;height:38px;border:1px solid #a4c9bf;border-radius:10px;color:#fff;background:#ffffff18;font:24px/1 system-ui,sans-serif;cursor:pointer}",
    "#classroom-google-search .cgs-content{min-height:0;flex:1 1 auto;overflow:auto;padding:clamp(10px,2vw,24px);overscroll-behavior:contain}",
    "#classroom-google-search .cgs-frame{width:min(1120px,100%);min-height:100%;margin:0 auto;padding:clamp(10px,2vw,22px);border:1px solid #dbe3dd;border-radius:15px;background:#fff;box-shadow:0 5px 24px #203b3210}",
    "#classroom-google-search .cgs-setup{margin:0 0 14px;padding:12px 14px;border:1px solid #e7c98d;border-radius:10px;background:#fff5df;color:#604719;line-height:1.55}",
    "#classroom-google-search .gcse-search,#classroom-google-search .gsc-control-cse{width:100%!important;border:0!important;padding:0!important;background:transparent!important}",
    "#classroom-google-search .gsc-control-cse{font-family:system-ui,sans-serif!important}",
    "#classroom-google-search .gsc-input-box,#classroom-google-search .gsc-search-button-v2{min-height:38px;border-radius:8px!important}",
    "#classroom-google-search .gsc-webResult.gsc-result{padding:12px 4px!important}",
    "@media(max-width:650px){#classroom-google-search .cgs-content{padding:7px}#classroom-google-search .cgs-frame{padding:9px;border-radius:10px}}"
  ].join("\n");
  document.head.appendChild(style);

  const panel = document.createElement("section");
  panel.id = "classroom-google-search";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", "Google検索");
  panel.innerHTML =
    '<header class="cgs-header"><div class="cgs-title">CLASSROOM　／　GOOGLE SEARCH</div><button class="cgs-close" id="cgs-close" type="button" aria-label="閉じる">×</button></header>' +
    '<div class="cgs-content"><div class="cgs-frame"><div class="cgs-setup" id="cgs-setup" hidden></div><div id="cgs-search-root"></div></div></div>';
  document.body.appendChild(panel);

  const closeButton = panel.querySelector("#cgs-close");
  const setup = panel.querySelector("#cgs-setup");

  function closeSearch() {
    panel.classList.remove("open");
    state.open = false;
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  }

  function loadSearchEngine() {
    const cx = String(config.GOOGLE_CSE_CX || "").trim();
    if (!cx || cx.startsWith("PASTE_")) {
      setup.hidden = false;
      setup.textContent = "Google Programmable Search Engineの検索エンジンID（cx）が未設定です。検索結果を表示するには、Googleで検索エンジンを作成し、public/classroom-config.js の GOOGLE_CSE_CX にIDを設定してください。";
      return;
    }
    setup.hidden = true;
    if (state.loaded) {
      try {
        const element = window.google && window.google.search && window.google.search.cse && window.google.search.cse.element;
        if (element && element.go) element.go("cgs-search-root");
      } catch (error) {
        console.warn("Google Search refresh failed", error);
      }
      return;
    }
    if (state.loading) return;
    state.loading = true;

    let rendered = false;
    const renderSearch = () => {
      if (rendered) return;
      const element = window.google && window.google.search && window.google.search.cse && window.google.search.cse.element;
      if (!element || typeof element.render !== "function") return;
      try {
        element.render({ div: "cgs-search-root", tag: "search" });
        rendered = true;
        state.loaded = true;
        state.loading = false;
      } catch (error) {
        state.loading = false;
        setup.hidden = false;
        setup.textContent = "Google検索の初期化に失敗しました。検索エンジンID（cx）とGoogle側の設定を確認してください。";
        console.error("Google CSE render failed", error);
      }
    };

    window.__gcse = {
      parsetags: "explicit",
      initializationCallback: () => {
        if (document.readyState === "complete") {
          renderSearch();
        } else if (window.google && window.google.setOnLoadCallback) {
          window.google.setOnLoadCallback(renderSearch, true);
        } else {
          window.setTimeout(renderSearch, 0);
        }
      }
    };

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cse.google.com/cse.js?cx=" + encodeURIComponent(cx);
    script.onerror = () => {
      state.loading = false;
      setup.hidden = false;
      setup.textContent = "Google検索を読み込めませんでした。インターネット接続と検索エンジンID（cx）を確認してください。";
    };
    document.head.appendChild(script);

    window.setTimeout(() => {
      if (!rendered && state.loading) {
        renderSearch();
      }
    }, 1200);
  }

  function openSearch() {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    panel.classList.add("open");
    state.open = true;
    loadSearchEngine();
  }

  function looksLikeSearchControl(target) {
    if (!target || !target.closest) return false;
    const control = target.closest('button,[role="button"],[data-action],a');
    if (!control || panel.contains(control)) return false;
    const action = String(control.getAttribute("data-action") || "").trim().toLowerCase();
    const label = String(
      control.getAttribute("aria-label") ||
      control.getAttribute("title") ||
      control.textContent ||
      ""
    ).replace(/\s+/g, " ").trim();
    return action === "open-search" ||
      action === "google-search" ||
      /^(検索|google検索|google search|search)$/i.test(label);
  }

  closeButton.addEventListener("click", closeSearch);
  document.addEventListener("classroom:open-search", openSearch);
  document.addEventListener("click", (event) => {
    if (!looksLikeSearchControl(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
    openSearch();
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.open) {
      event.preventDefault();
      closeSearch();
    }
  });


  // Chat panel visibility controller: hiding never deletes messages or local DOM.
  const chatState = { panel: null, observer: null };
  const chatStyle = document.createElement("style");
  chatStyle.id = "classroom-chat-visibility-style";
  chatStyle.textContent = [
    ".classroom-chat-collapsed{display:none!important;visibility:hidden!important;pointer-events:none!important}",
    ".classroom-chat-close{position:absolute!important;top:8px!important;right:8px!important;z-index:2147483000!important;width:30px!important;height:30px!important;border:1px solid #9db6b0!important;border-radius:8px!important;background:#234b4d!important;color:#fff!important;font:20px/1 system-ui,sans-serif!important;cursor:pointer!important;display:grid!important;place-items:center!important}"
  ].join("\n");
  document.head.appendChild(chatStyle);

  function textOf(el) {
    if (!el) return "";
    const cls = typeof el.className === "string" ? el.className : "";
    return [
      el.id || "", cls, el.getAttribute && (el.getAttribute("aria-label") || ""),
      el.getAttribute && (el.getAttribute("data-panel") || "")
    ].join(" ").toLowerCase();
  }

  function visibleElement(el) {
    if (!el || !el.isConnected) return false;
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return rect.width > 120 && rect.height > 80 &&
      style.display !== "none" && style.visibility !== "hidden";
  }

  function containsChatComposer(el) {
    return !!el.querySelector('textarea,input:not([type="hidden"]):not([type="button"]):not([type="submit"]),[contenteditable="true"],[role="textbox"]');
  }

  function chatPanelCandidates() {
    const selector = [
      '[id*="chat" i]','[class*="chat" i]','[aria-label*="chat" i]',
      '[id*="チャット"]','[class*="チャット"]','[aria-label*="チャット"]',
      '[id*="message" i]','[class*="message" i]',
      '[aria-label*="メッセージ"]'
    ].join(",");
    return Array.from(document.querySelectorAll(selector))
      .filter(el => containsChatComposer(el) && visibleElement(el))
      .sort((a,b) => {
        const ar=a.getBoundingClientRect(), br=b.getBoundingClientRect();
        return (br.width*br.height)-(ar.width*ar.height);
      });
  }

  function getChatPanel() {
    if (chatState.panel && chatState.panel.isConnected) return chatState.panel;
    const candidate = chatPanelCandidates()[0];
    if (!candidate) return null;
    let root = candidate;
    for (let parent=candidate.parentElement; parent && parent !== document.body; parent=parent.parentElement) {
      const markerText = textOf(parent);
      const parentRect = parent.getBoundingClientRect();
      const isChatMarked = /(chat|message|チャット|メッセージ)/i.test(markerText);
      const isFloating = ["fixed","absolute"].includes(window.getComputedStyle(parent).position);
      const largeEnough = parentRect.width >= 230 && parentRect.height >= 150;
      if (containsChatComposer(parent) && largeEnough && (isChatMarked || isFloating)) root=parent;
      if (parent === document.body) break;
    }
    chatState.panel = root;
    return root;
  }

  function ensureChatCloseButton(panelEl) {
    if (!panelEl || panelEl.querySelector(":scope > .classroom-chat-close")) return;
    panelEl.classList.add("classroom-chat-panel-managed");
    if (window.getComputedStyle(panelEl).position === "static") panelEl.style.position = "relative";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "classroom-chat-close";
    close.textContent = "×";
    close.setAttribute("aria-label","チャットを閉じる");
    close.title = "チャットを閉じる";
    close.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      panelEl.classList.add("classroom-chat-collapsed");
    });
    panelEl.appendChild(close);
  }

  function collapseInitialChat() {
    const panelEl = getChatPanel();
    if (!panelEl) return;
    ensureChatCloseButton(panelEl);
    if (!panelEl.dataset.classroomChatInitialized) {
      panelEl.dataset.classroomChatInitialized = "1";
      panelEl.classList.add("classroom-chat-collapsed");
    }
  }

  function openChatPanel() {
    const panelEl = getChatPanel();
    if (!panelEl) return false;
    ensureChatCloseButton(panelEl);
    panelEl.classList.remove("classroom-chat-collapsed");
    return true;
  }

  function isChatLauncher(el) {
    if (!el || panel.contains(el)) return false;
    const label = [
      el.getAttribute("aria-label") || "",
      el.getAttribute("title") || "",
      el.textContent || "",
      el.getAttribute("data-action") || ""
    ].join(" ").replace(/\s+/g," ").trim();
    return /(チャット|メッセージ|open chat|show chat|chat)/i.test(label) &&
      !/(閉じる|close)/i.test(label);
  }

  function interceptLegacySearchClick(event) {
    const target = event.target && event.target.closest
      ? event.target.closest('a[href],button,[role="button"],[data-action]') : null;
    if (!target || panel.contains(target)) return false;
    const action = String(target.getAttribute("data-action") || "").trim().toLowerCase();
    const label = String(target.getAttribute("aria-label") || target.getAttribute("title") || target.textContent || "").replace(/\s+/g," ").trim();
    const isSearchButton = action === "open-search" || action === "google-search" || /^(検索|google検索|google search|search)$/i.test(label);
    if (isSearchButton) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      openPanel("search");
      return true;
    }
    if (target.tagName !== "A" || !target.href) return false;
    let url;
    try { url = new URL(target.href, window.location.href); } catch (_) { return false; }
    if (isLegacyProxyUrl(target.href) || target.getAttribute("href") === "#open-google-search") {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      openPanel("search");
      return true;
    }
    return false;
  }

  function isLegacyProxyUrl(value) {
    try {
      const parsed = new URL(String(value || ""), window.location.href);
      return parsed.hash === "#open-google-search" || /(^|\.)onlineproxy\.eu$/i.test(parsed.hostname);
    } catch (_) {
      return false;
    }
  }

  // Stop legacy iframe assignments before the external page can load.
  try {
    const frameProto = window.HTMLIFrameElement && window.HTMLIFrameElement.prototype;
    const srcDescriptor = frameProto && Object.getOwnPropertyDescriptor(frameProto, "src");
    if (srcDescriptor && srcDescriptor.get && srcDescriptor.set && srcDescriptor.configurable) {
      Object.defineProperty(frameProto, "src", {
        configurable: true,
        enumerable: srcDescriptor.enumerable,
        get: srcDescriptor.get,
        set(value) {
          if (isLegacyProxyUrl(value)) {
            openPanel("search");
            return;
          }
          return srcDescriptor.set.call(this, value);
        }
      });
    }
    const nativeSetAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function(name, value) {
      if (this instanceof HTMLIFrameElement && String(name).toLowerCase() === "src" && isLegacyProxyUrl(value)) {
        openPanel("search");
        return;
      }
      return nativeSetAttribute.call(this, name, value);
    };
  } catch (error) {
    console.warn("Legacy search iframe interception unavailable", error);
  }

  const nativeWindowOpen = window.open.bind(window);
  window.open = function(url, target, features) {
    try {
      const parsed = new URL(String(url || ""), window.location.href);
      if (isLegacyProxyUrl(url)) {
        openPanel("search");
        return null;
      }
    } catch (_) {}
    return nativeWindowOpen(url, target, features);
  };

  function watchLegacyIframes(root) {
    const frames = [];
    if (root && root.matches && root.matches("iframe[src]")) frames.push(root);
    if (root && root.querySelectorAll) frames.push(...root.querySelectorAll("iframe[src]"));
    for (const frame of frames) {
      let parsed;
      try { parsed = new URL(frame.src, window.location.href); } catch (_) { continue; }
      if (isLegacyProxyUrl(frame.src)) {
        frame.removeAttribute("src");
        frame.classList.add("classroom-legacy-search-replaced");
        frame.style.display = "none";
        openPanel("search");
      }
    }
  }

  document.addEventListener("click", event => {
    if (interceptLegacySearchClick(event)) return;
    const target = event.target && event.target.closest
      ? event.target.closest('button,[role="button"],[data-action],a') : null;
    if (target && isChatLauncher(target)) {
      window.setTimeout(() => {
        if (!chatState.panel || !chatState.panel.isConnected) {
          const candidates=chatPanelCandidates();
          if (candidates.length) chatState.panel=candidates[0];
        }
        openChatPanel();
      }, 80);
      return;
    }
  }, true);

  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#open-google-search") {
      openPanel("search");
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  });

  document.addEventListener("classroom:open-chat", () => openChatPanel());
  document.addEventListener("DOMContentLoaded", collapseInitialChat);
  window.setTimeout(collapseInitialChat, 0);
  window.setTimeout(collapseInitialChat, 500);

  if (window.MutationObserver && document.body) {
    chatState.observer = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) watchLegacyIframes(node);
        }
      }
      if (!chatState.panel || !chatState.panel.isConnected) chatState.panel=null;
      collapseInitialChat();
    });
    chatState.observer.observe(document.body,{childList:true,subtree:true});
  }
  watchLegacyIframes(document);

  window.ClassroomMediaHub = Object.freeze({
    open: openSearch,
    openSearch: openSearch,
    close: closeSearch
  });
  window.openClassroomGoogleSearch = openSearch;
})();