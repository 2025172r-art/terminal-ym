(() => {
  "use strict";
  if (window.__CLASSROOM_GOOGLE_SEARCH_V3__) return;
  window.__CLASSROOM_GOOGLE_SEARCH_V3__ = true;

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
    "#classroom-google-search .cgs-form{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 14px}",
    "#classroom-google-search .cgs-nav{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:-5px 0 12px}",
    "#classroom-google-search .cgs-nav-button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:34px;padding:7px 11px;border:1px solid #cad8d0;border-radius:9px;background:#f4f8f5;color:#294b45;font:700 12px system-ui,sans-serif;cursor:pointer}",
    "#classroom-google-search .cgs-nav-button:disabled{opacity:.38;cursor:not-allowed}",
    "#classroom-google-search .cgs-nav-button:not(:disabled):hover{background:#e2efe8;border-color:#8eafa0}",
    "#classroom-google-search .cgs-web-viewer-nav{display:flex;align-items:center;gap:6px;min-width:0}",
    "#classroom-google-search .cgs-web-viewer-head{gap:8px}",
    "#classroom-google-search .cgs-web-viewer-title{flex:1}",
    "@media(max-width:540px){#classroom-google-search .cgs-nav-button{flex:1 1 auto;padding:7px 8px}#classroom-google-search .cgs-web-viewer-nav .cgs-nav-label{display:none}}",
    "#classroom-google-search .cgs-search-tabs{display:flex;gap:6px;overflow-x:auto;padding:7px 0 10px;margin:4px 0 10px;border-bottom:1px solid #e5ece7;scrollbar-width:thin}",
    "#classroom-google-search .cgs-tab{flex:0 0 auto;min-height:36px;padding:8px 12px;border:1px solid #d3ded7;border-radius:999px;background:#f5f8f5;color:#35514b;font:700 12px system-ui,sans-serif;cursor:pointer}",
    "#classroom-google-search .cgs-tab.active{border-color:#2f756a;background:#235f58;color:#fff;box-shadow:0 2px 8px #235f5830}",
    "#classroom-google-search .cgs-more-menu{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 10px;padding:10px;border:1px solid #dbe5df;border-radius:10px;background:#f5f8f5}",
    "#classroom-google-search .cgs-more-menu[hidden]{display:none}",
    "#classroom-google-search .cgs-more-option{padding:7px 11px;border:1px solid #cbd9d0;border-radius:8px;background:#fff;color:#35514b;font:600 12px system-ui,sans-serif;cursor:pointer}",
    "#classroom-google-search .cgs-image-grid,#classroom-google-search .cgs-product-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-top:14px}",
    "#classroom-google-search .cgs-image-card,#classroom-google-search .cgs-product-card{display:flex;flex-direction:column;gap:7px;min-width:0;padding:8px;border:1px solid #dbe5df;border-radius:12px;background:#fff;color:#263b38;text-decoration:none;cursor:pointer}",
    "#classroom-google-search .cgs-image-card img,#classroom-google-search .cgs-product-card img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:7px;background:#eef2ee}",
    "#classroom-google-search .cgs-card-title{font-size:12px;font-weight:700;line-height:1.45;overflow-wrap:anywhere}",
    "#classroom-google-search .cgs-card-sub{font-size:10px;color:#687a72;line-height:1.45}",
    "#classroom-google-search .cgs-result-date{display:inline-block;margin:4px 0;color:#77847f;font-size:10px}",
    "#classroom-google-search .cgs-input{flex:1 1 220px;min-width:0;min-height:44px;padding:10px 12px;border:1px solid #cbd8d1;border-radius:10px;font:inherit;color:#183336;background:#fff}",
    "#classroom-google-search .cgs-button,#classroom-google-search .cgs-link{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:9px 14px;border:1px solid #b6cbc0;border-radius:10px;background:#e8f1eb;color:#204d4b;font:700 13px system-ui,sans-serif;text-decoration:none;cursor:pointer}",
    "#classroom-google-search .cgs-note{padding:10px 12px;margin:10px 0;border:1px solid #d6e2da;border-radius:10px;background:#f2f7f3;color:#3f5752;line-height:1.55}",
    "#classroom-google-search .cgs-results{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:14px}",
    "#classroom-google-search .cgs-video{display:block;overflow:hidden;border:1px solid #dbe5df;border-radius:12px;background:#fff;color:#1c3032;text-decoration:none}",
    "#classroom-google-search .cgs-video img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#e8eeea}",
    "#classroom-google-search .cgs-video{display:block;width:100%;padding:0;text-align:left;border:1px solid #dbe5df;border-radius:12px;background:#fff;color:#1c3032;overflow:hidden;cursor:pointer;font:inherit}",
    "#classroom-google-search .cgs-video-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}",
    "#classroom-google-search .cgs-copy-embed{min-height:34px;padding:7px 10px;border:1px solid #a9c4b7;border-radius:9px;background:#e9f3ec;color:#204d43;font:700 12px system-ui,sans-serif;cursor:pointer}",
    "#classroom-google-search .cgs-copy-embed:disabled{opacity:.55;cursor:default}",
    "#classroom-google-search .cgs-video-actions{display:flex;gap:6px;min-width:0}",
    "#classroom-google-search .cgs-video-actions .cgs-copy-embed{flex:1;min-width:0;padding:7px 6px;font-size:11px}",
    "#classroom-google-search .cgs-player-copy{flex:0 0 auto;min-height:36px;padding:6px 10px}",
    "#classroom-google-search .cgs-player{position:absolute;inset:0;z-index:20;display:none;flex-direction:column;background:#071015;color:#fff}",
    "#classroom-google-search .cgs-player.open{display:flex}",
    "#classroom-google-search .cgs-player-head{height:54px;flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;background:#15353d;border-bottom:1px solid #42636b}",
    "#classroom-google-search .cgs-player-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:750}",
    "#classroom-google-search .cgs-player-close{flex:0 0 38px;width:38px;height:38px;border:1px solid #7a9ba0;border-radius:9px;background:#ffffff18;color:#fff;font-size:24px;cursor:pointer}",
    "#classroom-google-search .cgs-player-frame{display:block;flex:1 1 auto;width:100%;height:100%;min-height:0;border:0;background:#000}",
    "#classroom-google-search .cgs-player-note{flex:0 0 auto;margin:0;padding:8px 12px;background:#122b32;color:#d8e8e6;font-size:10px;line-height:1.45}",
    "#classroom-google-search .cgs-web-viewer{position:absolute;inset:0;z-index:19;display:none;flex-direction:column;background:#071015;color:#fff}",
    "#classroom-google-search .cgs-web-viewer.open{display:flex}",
    "#classroom-google-search .cgs-web-viewer-head{height:54px;flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;background:#15353d;border-bottom:1px solid #42636b}",
    "#classroom-google-search .cgs-web-viewer-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:750}",
    "#classroom-google-search .cgs-web-viewer-close{flex:0 0 38px;width:38px;height:38px;border:1px solid #7a9ba0;border-radius:9px;background:#ffffff18;color:#fff;font-size:24px;cursor:pointer}",
    "#classroom-google-search .cgs-web-viewer-frame{display:block;flex:1 1 auto;width:100%;height:100%;min-height:0;border:0;background:#fff}",
    "#classroom-google-search .cgs-web-viewer-note{flex:0 0 auto;margin:0;padding:7px 12px;background:#122b32;color:#d8e8e6;font-size:10px;line-height:1.4}",
    "#classroom-google-search .cgs-web-result{padding:12px 4px;border-bottom:1px solid #e5ece7}",
    "#classroom-google-search .cgs-web-result a{color:#165f93;font-weight:700;text-decoration:none;overflow-wrap:anywhere}",
    "#classroom-google-search .cgs-web-result p{margin:5px 0 0;color:#52615c;font-size:12px;line-height:1.5}",
    "#classroom-google-search .cgs-web-url{display:block;margin-top:4px;color:#77847f;font-size:10px;overflow-wrap:anywhere}",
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
    '<div class="cgs-content"><div class="cgs-frame"><div class="cgs-setup" id="cgs-setup" hidden></div><div id="cgs-search-root"></div></div></div>' +
    '<div class="cgs-player" id="cgs-player" aria-label="動画プレイヤー"><div class="cgs-player-head"><div class="cgs-player-title" id="cgs-player-title">動画を再生中</div><button class="cgs-copy-embed cgs-player-copy" id="cgs-player-copy" type="button" disabled>埋め込みURLをコピー</button><button class="cgs-player-close" id="cgs-player-close" type="button" aria-label="閉じてメニューに戻る">×</button></div><iframe class="cgs-player-frame" id="cgs-player-frame" title="CLASSROOM内YouTubeプレイヤー" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" referrerpolicy="strict-origin-when-cross-origin" ></iframe><p class="cgs-player-note">動画はCLASSROOM内で再生します。動画投稿者が埋め込みを禁止している場合や、YouTube側の年齢・地域制限がある場合は再生できないことがあります。</p></div>' +
    '<div class="cgs-web-viewer" id="cgs-web-viewer" aria-label="CLASSROOM内ウェブページ"><div class="cgs-web-viewer-head"><div class="cgs-web-viewer-nav"><button class="cgs-nav-button" id="cgs-page-back" type="button" aria-label="前のページへ戻る" title="戻る">←<span class="cgs-nav-label">戻る</span></button><button class="cgs-nav-button" id="cgs-page-forward" type="button" aria-label="次のページへ進む" title="進む">→<span class="cgs-nav-label">進む</span></button><button class="cgs-nav-button" id="cgs-page-reload" type="button" aria-label="ページを再読み込み" title="再読み込み">↻<span class="cgs-nav-label">再読み込み</span></button></div><div class="cgs-web-viewer-title" id="cgs-web-viewer-title">検索結果</div><button class="cgs-web-viewer-close" id="cgs-web-viewer-close" type="button" aria-label="閉じてメニューに戻る">×</button></div><iframe class="cgs-web-viewer-frame" id="cgs-web-viewer-frame" title="CLASSROOM内ウェブページ" sandbox="allow-scripts allow-forms allow-presentation" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="cgs-web-viewer-note">ページはCLASSROOM内に表示します。サイト側の埋め込み制限により表示できないページもあります。戻る・進むはCLASSROOM内で開いた検索結果ページの履歴を移動します。</p></div>';
  document.body.appendChild(panel);

  const closeButton = panel.querySelector("#cgs-close");
  const setup = panel.querySelector("#cgs-setup");
  const player = panel.querySelector("#cgs-player");
  const playerFrame = panel.querySelector("#cgs-player-frame");
  const playerTitle = panel.querySelector("#cgs-player-title");
  const playerClose = panel.querySelector("#cgs-player-close");
  const playerCopy = panel.querySelector("#cgs-player-copy");
  let currentYoutubeVideoId = null;
  const webViewer = panel.querySelector("#cgs-web-viewer");
  const webFrame = panel.querySelector("#cgs-web-viewer-frame");
  const webViewerTitle = panel.querySelector("#cgs-web-viewer-title");
  const webViewerClose = panel.querySelector("#cgs-web-viewer-close");
  const pageBack = panel.querySelector("#cgs-page-back");
  const pageForward = panel.querySelector("#cgs-page-forward");
  const pageReload = panel.querySelector("#cgs-page-reload");
  const webPageHistory = [];
  let webPageHistoryIndex = -1;
  let searchNavigation = null;

  function stopYoutubePlayer() {
    playerFrame.src = "about:blank";
    player.classList.remove("open");
    currentYoutubeVideoId = null;
    playerCopy.disabled = true;
    playerCopy.textContent = "埋め込みURLをコピー";
  }
  function stopWebViewer() {
    webFrame.src = "about:blank";
    webViewer.classList.remove("open");
  }

  function closeSearch(returnToMenu = true) {
    stopYoutubePlayer();
    stopWebViewer();
    panel.classList.remove("open");
    state.open = false;
    state.mode = "closed";
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    if (returnToMenu) document.dispatchEvent(new Event("classroom:return-terminal-menu"));
  }



  function clearRoot() {
    setup.hidden = true;
    const root = panel.querySelector("#cgs-search-root");
    root.replaceChildren();
    return root;
  }

  function makeInput(placeholder) {
    const input = document.createElement("input");
    input.className = "cgs-input";
    input.type = "search";
    input.placeholder = placeholder;
    input.autocomplete = "off";
    input.maxLength = 100;
    return input;
  }

  function makeLink(label, url) {
    const a = document.createElement("a");
    a.className = "cgs-link";
    a.textContent = label;
    a.href = "#";
    a.addEventListener("click", event => {
      event.preventDefault();
      openWebViewer(url, label);
    });
    return a;
  }

  function buildSearchInterface(initialTab = "all") {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    stopYoutubePlayer();
    stopWebViewer();
    state.mode = "search";
    panel.querySelector(".cgs-title").textContent = "CLASSROOM ／ SEARCH";
    panel.setAttribute("aria-label", "CLASSROOM検索");
    panel.classList.add("open");
    state.open = true;

    const root = clearRoot();
    const form = document.createElement("form");
    form.className = "cgs-form";
    const input = makeInput("検索する言葉を入力…");
    const submit = document.createElement("button");
    submit.className = "cgs-button";
    submit.type = "submit";
    submit.textContent = "検索";
    form.append(input, submit);

    const nav = document.createElement("div");
    nav.className = "cgs-nav";
    nav.setAttribute("aria-label", "検索履歴の操作");
    function makeNavButton(id, symbol, label, title) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cgs-nav-button";
      button.id = id;
      button.title = title;
      button.setAttribute("aria-label", title);
      button.innerHTML = symbol + '<span>' + label + '</span>';
      return button;
    }
    const searchBack = makeNavButton("cgs-search-back", "←", "戻る", "前の検索へ戻る");
    const searchForward = makeNavButton("cgs-search-forward", "→", "進む", "次の検索へ進む");
    const searchReload = makeNavButton("cgs-search-reload", "↻", "再読み込み", "現在の検索を再実行");
    nav.append(searchBack, searchForward, searchReload);

    const tabs = document.createElement("nav");
    tabs.className = "cgs-search-tabs";
    tabs.setAttribute("aria-label", "検索カテゴリ");
    const tabDefinitions = [
      ["all", "すべて"],
      ["images", "画像"],
      ["videos", "動画"],
      ["shopping", "ショッピング"],
      ["news", "ニュース"],
      ["shorts", "ショート動画"],
      ["more", "もっと見る"]
    ];
    const tabButtons = new Map();
    tabDefinitions.forEach(([id, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cgs-tab";
      button.textContent = label;
      button.addEventListener("click", () => {
        if (id === "more") {
          moreMenu.hidden = !moreMenu.hidden;
          return;
        }
        activeTab = id;
        moreMenu.hidden = true;
        updateTabs();
        if (input.value.trim()) runSearch();
        else {
          results.replaceChildren();
          note.textContent = label + "を検索できます。検索語を入力してください。";
        }
      });
      tabs.appendChild(button);
      tabButtons.set(id, button);
    });

    const moreMenu = document.createElement("div");
    moreMenu.className = "cgs-more-menu";
    moreMenu.hidden = true;
    const moreOptions = [
      ["maps", "地図・場所", "地図 場所 住所"],
      ["books", "書籍", "書籍 本"],
      ["learning", "学習", "学習 解説 教材"],
      ["forums", "フォーラム", "掲示板 フォーラム"]
    ];
    moreOptions.forEach(([id, label, suffix]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cgs-more-option";
      button.textContent = label;
      button.addEventListener("click", () => {
        activeTab = "more:" + id;
        moreMenu.hidden = true;
        updateTabs();
        if (input.value.trim()) runSearch();
        else note.textContent = label + "を探す言葉を入力してください。";
      });
      moreMenu.appendChild(button);
      button.dataset.querySuffix = suffix;
    });

    const note = document.createElement("div");
    note.className = "cgs-note";
    note.textContent = initialTab === "videos"
      ? "動画タブを選択しています。検索結果はCLASSROOM内プレイヤーで開きます。"
      : "検索結果はApps Script経由でCLASSROOM内に表示します。";
    const results = document.createElement("div");
    results.className = "cgs-web-results";

    let activeTab = initialTab;
    function updateTabs() {
      tabButtons.forEach((button, id) => {
        const active = id === activeTab || (id === "more" && activeTab.startsWith("more:"));
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    const searchHistory = [];
    let searchHistoryIndex = -1;
    function updateSearchNav() {
      searchBack.disabled = searchHistoryIndex <= 0;
      searchForward.disabled = searchHistoryIndex < 0 || searchHistoryIndex >= searchHistory.length - 1;
      searchReload.disabled = !input.value.trim();
    }
    function applySearchHistory(index) {
      if (index < 0 || index >= searchHistory.length) return;
      searchHistoryIndex = index;
      const entry = searchHistory[index];
      input.value = entry.query;
      activeTab = entry.tab;
      updateTabs();
      moreMenu.hidden = true;
      runSearch(false);
    }
    function runSearch(recordHistory = true) {
      const query = input.value.trim().slice(0, 120);
      if (!query) {
        note.textContent = "検索ワードを入力してください。";
        updateSearchNav();
        return;
      }
      if (recordHistory) {
        const entry = {query: query, tab: activeTab};
        const current = searchHistory[searchHistoryIndex];
        if (!current || current.query !== entry.query || current.tab !== entry.tab) {
          searchHistory.splice(searchHistoryIndex + 1);
          searchHistory.push(entry);
          searchHistoryIndex = searchHistory.length - 1;
        }
      }
      updateSearchNav();
      results.replaceChildren();
      if (activeTab === "videos") {
        searchYoutube(query, results, note, "youtube");
      } else if (activeTab === "shorts") {
        searchYoutube(query, results, note, "shorts");
      } else if (activeTab === "images") {
        searchWeb(query, results, note, "images");
      } else if (activeTab === "news") {
        searchWeb(query, results, note, "news");
      } else if (activeTab === "shopping") {
        searchWeb(query, results, note, "shopping");
      } else if (activeTab.startsWith("more:")) {
        const selected = moreOptions.find(([id]) => activeTab === "more:" + id);
        const suffix = selected ? selected[2] : "";
        searchWeb(query + " " + suffix, results, note, "web", selected ? selected[1] : "もっと見る");
      } else {
        searchWeb(query, results, note, "web");
      }
    }

    searchBack.addEventListener("click", () => applySearchHistory(searchHistoryIndex - 1));
    searchForward.addEventListener("click", () => applySearchHistory(searchHistoryIndex + 1));
    searchReload.addEventListener("click", () => {
      if (input.value.trim()) runSearch(false);
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      runSearch(true);
    });
    searchNavigation = {
      back: () => applySearchHistory(searchHistoryIndex - 1),
      forward: () => applySearchHistory(searchHistoryIndex + 1),
      reload: () => { if (input.value.trim()) runSearch(false); }
    };
    root.append(form, nav, tabs, moreMenu, note, results);
    updateTabs();
    updateSearchNav();
    input.focus({preventScroll:true});
  }

  function openSearch() {
    buildSearchInterface("all");
  }

  function openYoutubeSearch() {
    buildSearchInterface("videos");
  }

  function updatePageNavigation() {
    pageBack.disabled = webPageHistoryIndex <= 0;
    pageForward.disabled = webPageHistoryIndex < 0 || webPageHistoryIndex >= webPageHistory.length - 1;
    pageReload.disabled = webPageHistoryIndex < 0;
  }

  function showWebHistoryEntry(index) {
    if (index < 0 || index >= webPageHistory.length) return;
    webPageHistoryIndex = index;
    const entry = webPageHistory[index];
    webViewerTitle.textContent = entry.title;
    webFrame.src = entry.url;
    webViewer.classList.add("open");
    state.open = true;
    state.mode = "web-viewer";
    updatePageNavigation();
  }

  function openWebViewer(value, title, addHistory = true) {
    let url;
    try { url = new URL(String(value || ""), window.location.href); } catch (_) { return; }
    if (url.protocol !== "https:") return;
    stopYoutubePlayer();
    const entry = {
      url: url.href,
      title: String(title || url.hostname || "検索結果")
    };
    if (addHistory) {
      webPageHistory.splice(webPageHistoryIndex + 1);
      webPageHistory.push(entry);
      webPageHistoryIndex = webPageHistory.length - 1;
    }
    showWebHistoryEntry(webPageHistoryIndex);
  }

  pageBack.addEventListener("click", () => showWebHistoryEntry(webPageHistoryIndex - 1));
  pageForward.addEventListener("click", () => showWebHistoryEntry(webPageHistoryIndex + 1));
  pageReload.addEventListener("click", () => {
    if (webPageHistoryIndex < 0) return;
    const entry = webPageHistory[webPageHistoryIndex];
    webFrame.src = "about:blank";
    window.setTimeout(() => {
      if (webViewer.classList.contains("open")) webFrame.src = entry.url;
    }, 20);
  });
  updatePageNavigation();

  function safeHttpsUrl(value) {
    try {
      const url = new URL(String(value || ""));
      return url.protocol === "https:" ? url : null;
    } catch (_) {
      return null;
    }
  }

  function renderStandardWebResults(payload, results, kind) {
    const items = Array.isArray(payload.results) ? payload.results : [];
    if (!items.length) return;
    if (kind === "shopping") {
      const grid = document.createElement("div");
      grid.className = "cgs-product-grid";
      items.forEach(item => {
        if (!item || !item.title || !item.url) return;
        const url = safeHttpsUrl(item.url);
        if (!url) return;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "cgs-product-card";
        const image = safeHttpsUrl(item.image || (item.images && item.images[0] && item.images[0].url));
        if (image) {
          const img = document.createElement("img");
          img.src = image.href;
          img.alt = "";
          img.loading = "lazy";
          img.referrerPolicy = "no-referrer";
          card.appendChild(img);
        }
        const title = document.createElement("span");
        title.className = "cgs-card-title";
        title.textContent = String(item.title);
        const snippet = document.createElement("span");
        snippet.className = "cgs-card-sub";
        snippet.textContent = String(item.snippet || "");
        const metaText = [item.price || "", item.source || "", item.rating ? ("評価 " + item.rating) : ""].filter(Boolean).join(" ・ ");
        if (metaText) {
          const meta = document.createElement("span");
          meta.className = "cgs-card-sub";
          meta.style.fontWeight = "700";
          meta.textContent = metaText;
          card.append(title, meta, snippet);
        } else {
          card.append(title, snippet);
        }
        card.addEventListener("click", () => openWebViewer(url.href, item.title));
        grid.appendChild(card);
      });
      results.appendChild(grid);
      return;
    }

    items.forEach(item => {
      if (!item || !item.title || !item.url) return;
      const url = safeHttpsUrl(item.url);
      if (!url) return;
      const article = document.createElement("article");
      article.className = "cgs-web-result";
      const link = document.createElement("a");
      link.href = "#";
      link.textContent = String(item.title);
      link.addEventListener("click", event => {
        event.preventDefault();
        openWebViewer(url.href, item.title);
      });
      const snippet = document.createElement("p");
      snippet.textContent = String(item.snippet || "");
      article.appendChild(link);
      if (item.publishedDate) {
        const date = document.createElement("span");
        date.className = "cgs-result-date";
        date.textContent = String(item.publishedDate);
        article.appendChild(date);
      }
      article.appendChild(snippet);
      const domain = document.createElement("span");
      domain.className = "cgs-web-url";
      domain.textContent = url.hostname;
      article.appendChild(domain);
      results.appendChild(article);
    });
  }

  function searchWeb(query, results, note, kind = "web", moreLabel = "") {
    const q = String(query || "").trim().slice(0, 180);
    if (!q) {
      note.textContent = "検索ワードを入力してください。";
      return;
    }
    const endpoint = String(config.GAS_WEB_SEARCH_URL || "").trim();
    if (!endpoint || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(?:\?.*)?$/.test(endpoint)) {
      note.textContent = "Apps ScriptのWeb検索URLが設定されていません。";
      return;
    }
    results.replaceChildren();
    const labels = {web:"ウェブ", images:"画像", news:"ニュース", shopping:"ショッピング"};
    note.textContent = (labels[kind] || moreLabel || "検索") + "を検索しています…";
    const callback = "__classroomWebSearchCallback_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
    let finished = false;
    const script = document.createElement("script");
    const cleanup = () => {
      finished = true;
      window.clearTimeout(timer);
      script.remove();
      try { delete window[callback]; } catch (_) { window[callback] = undefined; }
    };
    const timer = window.setTimeout(() => {
      if (finished) return;
      cleanup();
      note.textContent = "検索サーバーに接続できませんでした。Apps Scriptの公開設定を確認してください。";
    }, 20000);
    window[callback] = payload => {
      if (finished) return;
      cleanup();
      if (!payload || payload.ok !== true) {
        note.textContent = (payload && payload.error) || "検索結果を取得できませんでした。Apps Script側の設定を確認してください。";
        return;
      }
      if (kind === "images") {
        const imageItems = Array.isArray(payload.images) ? payload.images : [];
        note.textContent = "「" + q + "」の画像候補：" + imageItems.length + "件";
        const grid = document.createElement("div");
        grid.className = "cgs-image-grid";
        imageItems.forEach(item => {
          const imageValue = typeof item === "string" ? item : (item && item.url);
          const imageUrl = safeHttpsUrl(imageValue);
          if (!imageUrl) return;
          const card = document.createElement("button");
          card.type = "button";
          card.className = "cgs-image-card";
          const img = document.createElement("img");
          img.src = imageUrl.href;
          img.alt = "";
          img.loading = "lazy";
          img.referrerPolicy = "no-referrer";
          const caption = document.createElement("span");
          caption.className = "cgs-card-sub";
          caption.textContent = String((item && item.description) || "画像を開く");
          card.append(img, caption);
          card.addEventListener("click", () => openWebViewer(imageUrl.href, caption.textContent));
          grid.appendChild(card);
        });
        results.appendChild(grid);
        if (!imageItems.length) note.textContent += "。画像が返されませんでした。";
        return;
      }
      const items = Array.isArray(payload.results) ? payload.results : [];
      note.textContent = "「" + q + "」の検索結果：" + items.length + "件";
      if (kind === "shopping") {
        note.textContent += payload.provider === "serpapi"
          ? "（商品検索結果。価格・在庫は各ショップで最終確認してください）"
          : "（商品ページ候補。価格・在庫の構造化データは未接続です）";
      } else if (kind === "news") {
        note.textContent += "（ニュース検索）";
      } else if (moreLabel) {
        note.textContent += "（" + moreLabel + "関連）";
      }
      renderStandardWebResults(payload, results, kind);
      if (kind === "images" && !Array.isArray(payload.images)) {
        note.textContent += "。画像データがありません。";
      }
    };
    script.onerror = () => {
      if (finished) return;
      cleanup();
      note.textContent = "Apps Scriptから検索結果を取得できませんでした。";
    };
    const separator = endpoint.includes("?") ? "&" : "?";
    script.src = endpoint + separator + "type=" + encodeURIComponent(kind) +
      "&q=" + encodeURIComponent(q) +
      "&callback=" + encodeURIComponent(callback) + "&_=" + Date.now();
    document.head.appendChild(script);
  }

  function extractYoutubeVideoId(value) {
    try {
      const url = new URL(String(value || ""), window.location.href);
      const host = url.hostname.toLowerCase().replace(/^www\./, "");
      if (host === "youtu.be") return (url.pathname.split("/").filter(Boolean)[0] || "").slice(0, 11);
      if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        const queryId = url.searchParams.get("v");
        if (queryId) return queryId.slice(0, 11);
        const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})(?:[/?#]|$)/);
        if (match) return match[1];
      }
    } catch (_) {}
    return "";
  }

  function youtubeEmbedUrl(videoId) {
    const id = String(videoId || "");
    return /^[A-Za-z0-9_-]{11}$/.test(id)
      ? "https://www.youtube.com/embed/" + encodeURIComponent(id)
      : "";
  }

  async function copyYoutubeEmbedUrl(videoId, button) {
    const url = youtubeEmbedUrl(videoId);
    if (!url) return false;
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      const field = document.createElement("textarea");
      field.value = url;
      field.setAttribute("readonly", "");
      field.setAttribute("aria-hidden", "true");
      field.style.position = "fixed";
      field.style.left = "-10000px";
      field.style.top = "0";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.focus();
      field.select();
      field.setSelectionRange(0, field.value.length);
      try { copied = document.execCommand("copy") === true; } catch (_) {}
      field.remove();
    }
    if (button) {
      button.textContent = copied ? "コピーしました" : "コピーできません";
      button.disabled = copied;
      window.setTimeout(() => {
        if (!button.isConnected) return;
        button.textContent = button === playerCopy ? "埋め込みURLをコピー" : "埋め込みURLをコピー";
        button.disabled = false;
      }, 1800);
    }
    return copied;
  }

  function openYoutubePlayer(videoId, title) {
    const id = String(videoId || "");
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    stopWebViewer();
    currentYoutubeVideoId = id;
    playerCopy.disabled = false;
    playerCopy.textContent = "埋め込みURLをコピー";
    playerTitle.textContent = String(title || "YouTube動画");
    const origin = encodeURIComponent(window.location.origin);
    playerFrame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) +
      "?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=" + origin;
    player.classList.add("open");
    state.open = true;
  }

  function searchYoutube(query, results, note, kind = "youtube") {
    const q = String(query || "").trim().slice(0, 100);
    if (!q) {
      note.textContent = "検索ワードを入力してください。";
      return;
    }
    const endpoint = String(config.GAS_YOUTUBE_SEARCH_URL || "").trim();
    if (!endpoint || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(?:\?.*)?$/.test(endpoint)) {
      note.textContent = "GASのウェブアプリURLがまだ設定されていません。";
      return;
    }
    results.replaceChildren();
    note.textContent = kind === "shorts"
      ? "ショート動画候補を検索しています…"
      : "埋め込み再生に対応したYouTube動画を検索しています…";
    const callback = "__classroomYouTubeCallback_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
    let finished = false;
    const script = document.createElement("script");
    const cleanup = () => {
      finished = true;
      window.clearTimeout(timer);
      script.remove();
      try { delete window[callback]; } catch (_) { window[callback] = undefined; }
    };
    const timer = window.setTimeout(() => {
      if (finished) return;
      cleanup();
      note.textContent = "GASへの接続がタイムアウトしました。デプロイURLとアクセス権限を確認してください。";
    }, 15000);
    window[callback] = payload => {
      if (finished) return;
      cleanup();
      if (Array.isArray(payload)) payload = {ok:true, videos:payload};
      if (!payload || payload.ok !== true || !Array.isArray(payload.videos)) {
        note.textContent = (payload && payload.error) || "YouTube検索に失敗しました。GASのYouTubeサービス設定を確認してください。";
        return;
      }
      note.textContent = "「" + q + "」の検索結果：" + payload.videos.length + "件";
      if (kind === "shorts") {
        note.textContent += "（4分未満の短尺候補。すべてがYouTube Shortsとは限りません）";
      }
      payload.videos.forEach(video => {
        if (!video || !video.videoId) return;
        const videoId = String(video.videoId || "");
        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;
        const wrap = document.createElement("div");
        wrap.className = "cgs-video-wrap";
        const card = document.createElement("button");
        card.type = "button";
        card.className = "cgs-video";
        const img = document.createElement("img");
        const thumbnail = safeHttpsUrl(video.thumbnail);
        if (thumbnail && /(^|\.)ytimg\.com$/i.test(thumbnail.hostname)) img.src = thumbnail.href;
        img.alt = "";
        img.loading = "lazy";
        const title = document.createElement("span");
        title.textContent = String(video.title || "YouTube動画");
        card.append(img, title);
        card.addEventListener("click", () => openYoutubePlayer(videoId, video.title));
        const copyButton = document.createElement("button");
        copyButton.type = "button";
        copyButton.className = "cgs-copy-embed";
        copyButton.textContent = "埋め込みURLをコピー";
        copyButton.addEventListener("click", async event => {
          event.preventDefault();
          event.stopPropagation();
          const copied = await copyYoutubeEmbedUrl(videoId, copyButton);
          note.textContent = copied
            ? "埋め込みURLをコピーしました。映画館の「埋め込みURL」欄に貼り付けてください。"
            : "コピーできませんでした。もう一度押すか、動画プレビューのコピー操作を試してください。";
        });
        const useCinemaButton = document.createElement("button");
        useCinemaButton.type = "button";
        useCinemaButton.className = "cgs-copy-embed";
        useCinemaButton.textContent = "映画館にセット";
        useCinemaButton.addEventListener("click", event => {
          event.preventDefault();
          event.stopPropagation();
          const cinemaInput = document.getElementById("cinema-embed-url");
          if (!cinemaInput) {
            note.textContent = "映画館のURL欄が見つかりません。映画館パネルを開いてから、もう一度押してください。";
            return;
          }
          cinemaInput.value = youtubeEmbedUrl(videoId);
          cinemaInput.dispatchEvent(new Event("input", { bubbles: true }));
          cinemaInput.dispatchEvent(new Event("change", { bubbles: true }));
          cinemaInput.focus({ preventScroll: true });
          note.textContent = "URLを映画館の入力欄にセットしました。映画館パネルの「完了」を押すと予約できます。";
        });
        const actions = document.createElement("div");
        actions.className = "cgs-video-actions";
        actions.append(copyButton, useCinemaButton);
        wrap.append(card, actions);
        results.appendChild(wrap);
      });
    };
    script.onerror = () => {
      if (finished) return;
      cleanup();
      note.textContent = "GASを読み込めませんでした。デプロイURL・公開範囲・ネットワーク制限を確認してください。";
    };
    const separator = endpoint.includes("?") ? "&" : "?";
    script.src = endpoint + separator + "type=" + encodeURIComponent(kind) +
      "&q=" + encodeURIComponent(kind === "shorts" ? q + " #shorts" : q) +
      "&callback=" + encodeURIComponent(callback) + "&_=" + Date.now();
    document.head.appendChild(script);
  }

  function openPanel(mode) {
    if (mode === "youtube" || mode === "video") return openYoutubeSearch();
    return openSearch();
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

  // Keep YouTube watch/short links inside CLASSROOM even when legacy UI creates anchors.
  document.addEventListener("click", event => {
    const link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!link || panel.contains(link)) return;
    const videoId = extractYoutubeVideoId(link.href);
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    openYoutubePlayer(videoId, link.textContent || "YouTube動画");
  }, true);

  playerCopy.addEventListener("click", async () => {
    if (!currentYoutubeVideoId) return;
    const copied = await copyYoutubeEmbedUrl(currentYoutubeVideoId, playerCopy);
    if (copied) player.querySelector(".cgs-player-note").textContent = "埋め込みURLをコピーしました。映画館の「埋め込みURL」欄に貼り付けてください。";
  });
  closeButton.addEventListener("click", () => closeSearch(true));
  playerClose.addEventListener("click", () => closeSearch(true));
  webViewerClose.addEventListener("click", () => closeSearch(true));
  document.addEventListener("classroom:open-search", openSearch);
  document.addEventListener("classroom:open-youtube-search", openYoutubeSearch);
  document.addEventListener("classroom:close-media", () => closeSearch(true));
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
      closeSearch(true);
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
    const videoId = extractYoutubeVideoId(url.href);
    if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      openYoutubePlayer(videoId, label || "YouTube動画");
      return true;
    }
    if (isSearchEngineUrl(url)) {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      openWebViewer(url.href, "検索結果");
      return true;
    }
    if (isLegacyProxyUrl(target.href) || target.getAttribute("href") === "#open-google-search") {
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      openPanel("search");
      return true;
    }
    return false;
  }

  function isSearchEngineUrl(url) {
    const host = String(url && url.hostname || "").toLowerCase().replace(/^www\./, "");
    return /(^|\.)google\.[a-z.]+$/.test(host) || host === "bing.com" || host.endsWith(".bing.com") ||
      host === "duckduckgo.com" || host.endsWith(".duckduckgo.com") ||
      host === "search.yahoo.com" || host === "search.yahoo.co.jp" || host.endsWith(".yahoo.co.jp") || host === "search.brave.com" || host === "yandex.com" || host.endsWith(".yandex.com");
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
      const videoId = extractYoutubeVideoId(url);
      if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        openYoutubePlayer(videoId, "YouTube動画");
        return null;
      }
      const parsed = new URL(String(url || ""), window.location.href);
      if (isLegacyProxyUrl(url)) {
        openPanel("search");
        return null;
      }
      if (isSearchEngineUrl(parsed)) {
        openWebViewer(parsed.href, "検索結果");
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
    openYoutubeSearch: openYoutubeSearch,
    close: closeSearch
  });
  window.openClassroomGoogleSearch = openSearch;
  window.openClassroomYoutubeSearch = openYoutubeSearch;
})();