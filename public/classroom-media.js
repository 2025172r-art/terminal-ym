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
    '<div class="cgs-content"><div class="cgs-frame"><div class="cgs-setup" id="cgs-setup" hidden></div><div class="gcse-search"></div></div></div>';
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
      setup.textContent = "Google Programmable Search Engineの検索エンジンID（cx）が未設定です。作成後、public/classroom-config.js の GOOGLE_CSE_CX に設定してください。";
      return;
    }
    setup.hidden = true;
    if (state.loaded || state.loading) return;
    state.loading = true;
    window.__gcse = window.__gcse || {};
    window.__gcse.parsetags = "onload";
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cse.google.com/cse.js?cx=" + encodeURIComponent(cx);
    script.onload = () => { state.loaded = true; state.loading = false; };
    script.onerror = () => {
      state.loading = false;
      setup.hidden = false;
      setup.textContent = "Google検索を読み込めませんでした。検索エンジンIDとネットワーク接続を確認してください。";
    };
    document.head.appendChild(script);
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

  window.ClassroomMediaHub = Object.freeze({
    open: openSearch,
    openSearch: openSearch,
    close: closeSearch
  });
  window.openClassroomGoogleSearch = openSearch;
})();