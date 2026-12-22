(() => {
  "use strict";

  if (window.__CLASSROOM_MEDIA_HUB_V1__) return;
  window.__CLASSROOM_MEDIA_HUB_V1__ = true;

  const cfg = window.CLASSROOM_CONFIG || {};
  const state = {
    activeTab: "search",
    pseLoaded: false,
    ytApiPromise: null,
    player: null,
    currentVideoId: "",
    theaterChannel: null,
    supabaseClient: null,
    clientId: "viewer-" + Math.random().toString(36).slice(2),
    theaterLeaderId: null,
    applyingRemote: false,
    progressTimer: null,
    pendingRemoteAction: null
  };

  const css = [
    "#classroom-media-launcher{position:fixed;z-index:2147483000;left:18px;bottom:18px;border:1px solid #4d827f;background:linear-gradient(135deg,#173d46,#25645e);color:#f5fffc;border-radius:15px;padding:11px 16px;font:600 14px system-ui;box-shadow:0 8px 28px #001c2480;cursor:pointer}",
    "#classroom-media-launcher:hover{filter:brightness(1.15)}",
    "#classroom-media-panel{position:fixed;z-index:2147483001;inset:3.5vh 3vw 3.5vh 3vw;background:#122a32;color:#edf7f4;border:1px solid #47716f;border-radius:18px;box-shadow:0 20px 80px #000b;display:none;overflow:hidden;font:14px system-ui,sans-serif}",
    "#classroom-media-panel.open{display:flex;flex-direction:column}",
    "#classroom-media-panel *{box-sizing:border-box}",
    ".clm-header{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:linear-gradient(90deg,#183f48,#255b58);border-bottom:1px solid #416866;gap:12px}",
    ".clm-brand{font-size:15px;font-weight:750;letter-spacing:.08em}.clm-header small{display:block;color:#b8d8d0;font-size:11px;font-weight:500;letter-spacing:0}",
    ".clm-close,.clm-btn,.clm-tab{border:1px solid #527a76;background:#244b50;color:#f1faf7;border-radius:10px;padding:9px 12px;cursor:pointer;font:600 13px system-ui}",
    ".clm-close{font-size:19px;line-height:1;padding:7px 11px}.clm-tabs{display:flex;gap:8px;padding:10px 14px;background:#19383f;border-bottom:1px solid #355b5c}",
    ".clm-tab.active{background:#d2a45e;color:#1a2e31;border-color:#e4c18b}",
    ".clm-view{display:none;min-height:0;flex:1;overflow:auto;padding:14px;background:#f4f0e8;color:#1f3134}.clm-view.active{display:block}",
    "#clm-cse-root{min-height:100%;background:#fff;border-radius:12px;padding:12px;color:#222;overflow:auto}",
    ".clm-note{padding:12px 14px;border-radius:11px;background:#fff3d9;border:1px solid #e7c989;color:#634719;margin-bottom:12px;line-height:1.5}",
    ".clm-searchbar{display:flex;gap:8px;margin-bottom:12px}.clm-searchbar input{min-width:0;flex:1;padding:12px;border:1px solid #b5c4bd;border-radius:10px;font:14px system-ui}",
    ".clm-btn.primary{background:#276e68;border-color:#276e68;color:white}.clm-btn.gold{background:#b87933;border-color:#b87933;color:#fff}",
    "#clm-video-results{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}",
    ".clm-video-card{display:flex;flex-direction:column;gap:7px;background:#fff;border:1px solid #d9ded8;border-radius:12px;padding:9px;text-align:left;color:#243538;cursor:pointer;min-width:0}",
    ".clm-video-card:hover{border-color:#2c8a7d;box-shadow:0 4px 16px #356b5c20}",
    ".clm-video-card img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;background:#d7ded8}",
    ".clm-video-title{font-size:13px;font-weight:700;line-height:1.45}.clm-video-meta{font-size:11px;color:#647775;line-height:1.4}",
    "#clm-player-wrap{display:none;margin-top:14px;background:#10252a;border-radius:13px;padding:10px;color:#f0f7f5}",
    "#clm-player-wrap.visible{display:block}.clm-player-frame{width:100%;aspect-ratio:16/9;background:#071316;border-radius:9px;overflow:hidden}",
    "#clm-player-frame iframe{width:100%;height:100%;border:0}.clm-player-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}",
    "#clm-status{font-size:12px;color:#526966;margin:8px 0;min-height:18px}.clm-empty{padding:24px;text-align:center;color:#5b716d;background:#fff;border-radius:12px}",
    "@media(max-width:700px){#classroom-media-panel{inset:1vh 1vw 1vh 1vw;border-radius:12px}.clm-view{padding:9px}.clm-tabs{padding:8px}.clm-tab{flex:1;padding:9px 5px}.clm-video-results{grid-template-columns:1fr}}",
    "@media(prefers-reduced-motion:no-preference){#classroom-media-panel{transition:opacity .12s ease}}"
  ].join("\n");

  const style = document.createElement("style");
  style.id = "classroom-media-hub-style";
  style.textContent = css;
  document.head.appendChild(style);

  const launcher = document.createElement("button");
  launcher.id = "classroom-media-launcher";
  launcher.type = "button";
  launcher.textContent = "▣ メディア";
  launcher.setAttribute("aria-label", "CLASSROOMメディアを開く");

  const panel = document.createElement("section");
  panel.id = "classroom-media-panel";
  panel.setAttribute("aria-label", "CLASSROOMメディア");
  panel.innerHTML =
    '<header class="clm-header"><div class="clm-brand">CLASSROOM MEDIA<small>SEARCH / VIDEO</small></div><button class="clm-close" id="clm-close" type="button" aria-label="閉じる">×</button></header>' +
    '<nav class="clm-tabs"><button class="clm-tab active" type="button" data-clm-tab="search">Google検索</button><button class="clm-tab" type="button" data-clm-tab="video">動画ライブラリ</button></nav>' +
    '<section id="clm-search-view" class="clm-view active"><div id="clm-search-note" class="clm-note" hidden></div><div id="clm-cse-root"><div class="gcse-search"></div></div></section>' +
    '<section id="clm-video-view" class="clm-view"><div class="clm-note">YouTubeで検索し、埋め込み再生が許可された動画を表示します。検索はYouTube Data API、再生は公式YouTubeプレイヤーを使用します。</div>' +
    '<form id="clm-video-form" class="clm-searchbar"><input id="clm-video-query" type="search" maxlength="120" placeholder="動画を検索…" autocomplete="off" required><button class="clm-btn primary" type="submit">検索</button></form>' +
    '<div id="clm-status" role="status" aria-live="polite">検索語を入力してください。</div><div id="clm-video-results"></div>' +
    '<div id="clm-player-wrap"><div class="clm-player-frame" id="clm-player-frame"><div id="clm-yt-player"></div></div><div class="clm-player-actions"><button class="clm-btn gold" id="clm-share-theater" type="button">映画館で全員に共有</button><button class="clm-btn" id="clm-stop-share" type="button">共有を停止</button></div><p id="clm-theater-status" class="clm-video-meta">個人視聴中</p></div></section>';

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  const byId = (id) => document.getElementById(id);
  const setStatus = (value) => { byId("clm-status").textContent = value; };

  function closePanel() {
    panel.classList.remove("open");
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  }

  function openPanel(tab) {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    panel.classList.add("open");
    if (tab) switchTab(tab);
  }

  function switchTab(tab) {
    state.activeTab = tab;
    panel.querySelectorAll("[data-clm-tab]").forEach((button) => {
      button.classList.toggle("active", button.getAttribute("data-clm-tab") === tab);
    });
    byId("clm-search-view").classList.toggle("active", tab === "search");
    byId("clm-video-view").classList.toggle("active", tab === "video");
    if (tab === "search") loadProgrammableSearch();
    if (tab === "video") ensureYouTubeApi().catch((error) => setStatus(error.message));
  }

  function loadProgrammableSearch() {
    const cx = String(cfg.GOOGLE_CSE_CX || "").trim();
    const note = byId("clm-search-note");
    if (!cx || cx.indexOf("PASTE_") === 0) {
      note.hidden = false;
      note.textContent = "Google Programmable Search Engine ID（cx）が未設定です。public/classroom-config.js に検索エンジンIDを設定してください。";
      return;
    }
    note.hidden = true;
    if (state.pseLoaded) return;
    state.pseLoaded = true;
    window.__gcse = window.__gcse || {};
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cse.google.com/cse.js?cx=" + encodeURIComponent(cx);
    script.onerror = () => {
      state.pseLoaded = false;
      note.hidden = false;
      note.textContent = "Google検索を読み込めませんでした。CSE IDとネットワーク設定を確認してください。";
    };
    document.head.appendChild(script);
  }

  function ensureYouTubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (state.ytApiPromise) return state.ytApiPromise;
    state.ytApiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof previous === "function") {
          try { previous(); } catch (error) { console.warn("Previous YouTube callback failed", error); }
        }
        if (window.YT && window.YT.Player) resolve(window.YT);
        else reject(new Error("YouTubeプレイヤーAPIを初期化できませんでした。"));
      };
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.onerror = () => reject(new Error("YouTube IFrame APIの読み込みに失敗しました。"));
        document.head.appendChild(script);
      }
    });
    return state.ytApiPromise;
  }

  function setPlayerVideo(videoId, autoplay) {
    state.currentVideoId = videoId;
    byId("clm-player-wrap").classList.add("visible");
    ensureYouTubeApi().then((YT) => {
      if (state.player && typeof state.player.loadVideoById === "function") {
        if (autoplay) state.player.loadVideoById(videoId);
        else state.player.cueVideoById(videoId);
        return;
      }
      state.player = new YT.Player("clm-yt-player", {
        width: "100%",
        height: "100%",
        videoId: videoId,
        playerVars: {
          playsinline: 1,
          rel: 0,
          enablejsapi: 1,
          origin: window.location.origin
        },
        events: {
          onReady: function (event) {
            if (state.pendingRemoteAction) {
              const pending = state.pendingRemoteAction;
              state.pendingRemoteAction = null;
              setTimeout(() => handleRemoteTheater(pending), 0);
            } else if (autoplay) {
              event.target.playVideo();
            }
          },
          onStateChange: function (event) {
            onLocalPlayerState(event.data);
          },
          onError: function () {
            byId("clm-theater-status").textContent = "この動画は埋め込み再生できません。別の動画を選んでください。";
          }
        }
      });
    }).catch((error) => {
      byId("clm-theater-status").textContent = error.message;
    });
  }

  function onLocalPlayerState(playerState) {
    if (state.applyingRemote || !state.theaterLeaderId || state.theaterLeaderId !== state.clientId || !state.theaterChannel) return;
    if (!window.YT) return;
    if (playerState === window.YT.PlayerState.PLAYING) {
      sendTheater("play", { videoId: state.currentVideoId, time: safeCurrentTime() });
    } else if (playerState === window.YT.PlayerState.PAUSED) {
      sendTheater("pause", { videoId: state.currentVideoId, time: safeCurrentTime() });
    }
  }

  function safeCurrentTime() {
    try { return state.player ? Number(state.player.getCurrentTime()) || 0 : 0; }
    catch (_) { return 0; }
  }

  async function searchVideos(query) {
    const key = String(cfg.YOUTUBE_API_KEY || "").trim();
    if (!key || key.indexOf("PASTE_") === 0) {
      setStatus("YouTube Data APIキーが未設定です。public/classroom-config.js を設定してください。");
      return;
    }
    const results = byId("clm-video-results");
    results.replaceChildren();
    setStatus("YouTubeを検索しています…");
    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      q: query,
      maxResults: "12",
      safeSearch: "strict",
      videoEmbeddable: "true",
      videoSyndicated: "true",
      regionCode: "JP",
      relevanceLanguage: "ja",
      key: key
    });
    try {
      const response = await fetch("https://youtube.googleapis.com/youtube/v3/search?" + params.toString(), { method: "GET" });
      const body = await response.json();
      if (!response.ok) {
        const message = body && body.error && body.error.message ? body.error.message : "YouTube APIエラー";
        throw new Error(message);
      }
      const items = Array.isArray(body.items) ? body.items : [];
      if (!items.length) {
        results.innerHTML = '<div class="clm-empty">埋め込み可能な動画が見つかりませんでした。</div>';
        setStatus("検索が完了しました。");
        return;
      }
      items.forEach((item) => {
        const videoId = item && item.id ? item.id.videoId : "";
        const snippet = item && item.snippet ? item.snippet : {};
        if (!videoId) return;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "clm-video-card";
        const thumb = document.createElement("img");
        thumb.loading = "lazy";
        thumb.alt = "";
        thumb.src = snippet.thumbnails && snippet.thumbnails.medium ? snippet.thumbnails.medium.url : "";
        const title = document.createElement("span");
        title.className = "clm-video-title";
        title.textContent = snippet.title || "タイトルなし";
        const channel = document.createElement("span");
        channel.className = "clm-video-meta";
        channel.textContent = snippet.channelTitle || "";
        card.append(thumb, title, channel);
        card.addEventListener("click", () => {
          state.theaterLeaderId = null;
          byId("clm-theater-status").textContent = "個人視聴中";
          setPlayerVideo(videoId, false);
        });
        results.appendChild(card);
      });
      setStatus(items.length + "件の動画が見つかりました。動画を選んでください。");
    } catch (error) {
      setStatus("検索に失敗しました: " + error.message + "（APIキー制限・API有効化・割当量を確認してください）");
    }
  }

  function sendTheater(action, data) {
    if (!state.theaterChannel) return;
    state.theaterChannel.send({
      type: "broadcast",
      event: "theater",
      payload: Object.assign({
        action: action,
        senderId: state.clientId,
        sentAt: Date.now()
      }, data || {})
    }).catch((error) => console.warn("Theater broadcast failed", error));
  }

  function startProgressSync() {
    if (state.progressTimer) clearInterval(state.progressTimer);
    state.progressTimer = setInterval(() => {
      if (state.theaterLeaderId !== state.clientId || !state.player || !window.YT) return;
      if (state.player.getPlayerState && state.player.getPlayerState() === window.YT.PlayerState.PLAYING) {
        sendTheater("progress", { videoId: state.currentVideoId, time: safeCurrentTime() });
      }
    }, 4000);
  }

  async function connectTheater() {
    if (state.theaterChannel) return;
    const url = String(cfg.SUPABASE_URL || "").trim();
    const key = String(cfg.SUPABASE_PUBLISHABLE_KEY || "").trim();
    if (!url || !key) {
      byId("clm-theater-status").textContent = "映画館の同期設定がありません。";
      return;
    }
    try {
      if (!window.supabase || !window.supabase.createClient) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
          script.onload = resolve;
          script.onerror = () => reject(new Error("Supabase Realtimeライブラリを読み込めませんでした。"));
          document.head.appendChild(script);
        });
      }
      if (!state.supabaseClient) state.supabaseClient = window.supabase.createClient(url, key);
      const channelName = String(cfg.THEATER_CHANNEL || "classroom-global-theater");
      state.theaterChannel = state.supabaseClient.channel(channelName, {
        config: { private: false, broadcast: { self: false } }
      });
      state.theaterChannel.on("broadcast", { event: "theater" }, ({ payload }) => {
        if (!payload || payload.senderId === state.clientId) return;
        handleRemoteTheater(payload);
      });
      state.theaterChannel.subscribe((status) => {
        if (status === "SUBSCRIBED") {
          byId("clm-theater-status").textContent = "映画館の同期に接続しました。";
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          byId("clm-theater-status").textContent = "映画館の同期に接続できません。";
        }
      });
    } catch (error) {
      byId("clm-theater-status").textContent = "同期エラー: " + error.message;
    }
  }

  function handleRemoteTheater(payload) {
    if (payload.action === "stop") {
      state.theaterLeaderId = null;
      byId("clm-theater-status").textContent = "映画館の共有が停止されました。";
      if (state.player && state.player.pauseVideo) state.player.pauseVideo();
      return;
    }
    if (payload.action === "video") {
      state.theaterLeaderId = payload.senderId;
      state.currentVideoId = payload.videoId || "";
      if (state.currentVideoId) setPlayerVideo(state.currentVideoId, false);
      byId("clm-theater-status").textContent = "全員共有の動画が選択されました。再生にはこの端末での操作が必要な場合があります。";
      return;
    }
    if (payload.videoId && payload.videoId !== state.currentVideoId) {
      state.currentVideoId = payload.videoId;
      setPlayerVideo(payload.videoId, false);
    }
    if (!state.player) {
      state.pendingRemoteAction = payload;
      return;
    }
    state.applyingRemote = true;
    try {
      if (payload.action === "play") {
        if (typeof payload.time === "number" && Math.abs(safeCurrentTime() - payload.time) > 3) state.player.seekTo(payload.time, true);
        state.player.playVideo();
      } else if (payload.action === "pause") {
        if (typeof payload.time === "number") state.player.seekTo(payload.time, true);
        state.player.pauseVideo();
      } else if (payload.action === "progress" && typeof payload.time === "number") {
        if (Math.abs(safeCurrentTime() - payload.time) > 3) state.player.seekTo(payload.time, true);
      }
    } catch (error) {
      console.warn("Unable to apply shared playback state", error);
    }
    setTimeout(() => { state.applyingRemote = false; }, 900);
  }

  launcher.addEventListener("click", () => openPanel(state.activeTab));
  byId("clm-close").addEventListener("click", closePanel);
  panel.querySelectorAll("[data-clm-tab]").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.getAttribute("data-clm-tab")));
  });
  byId("clm-video-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const query = byId("clm-video-query").value.trim();
    if (query) searchVideos(query);
  });
  byId("clm-share-theater").addEventListener("click", async () => {
    if (!state.currentVideoId) {
      byId("clm-theater-status").textContent = "先に動画を選択してください。";
      return;
    }
    await connectTheater();
    await new Promise((resolve) => setTimeout(resolve, 700));
    state.theaterLeaderId = state.clientId;
    sendTheater("video", { videoId: state.currentVideoId });
    sendTheater("play", { videoId: state.currentVideoId, time: safeCurrentTime() });
    if (state.player && state.player.playVideo) state.player.playVideo();
    startProgressSync();
    byId("clm-theater-status").textContent = "あなたが映画館の再生を同期しています。";
  });
  byId("clm-stop-share").addEventListener("click", () => {
    if (state.theaterLeaderId === state.clientId) sendTheater("stop", {});
    state.theaterLeaderId = null;
    if (state.progressTimer) clearInterval(state.progressTimer);
    byId("clm-theater-status").textContent = "個人視聴中";
  });

  window.ClassroomMediaHub = Object.freeze({
    open: () => openPanel("search"),
    openSearch: () => openPanel("search"),
    openVideos: () => openPanel("video"),
    close: closePanel
  });

  document.addEventListener("classroom:open-search", () => openPanel("search"));
  document.addEventListener("classroom:open-videos", () => openPanel("video"));
  document.addEventListener("click", (event) => {
    const target = event.target && event.target.closest ? event.target.closest('button,[role="button"],[data-action]') : null;
    if (!target) return;
    const label = String(target.getAttribute("data-action") || target.getAttribute("aria-label") || target.textContent || "").replace(/\\s+/g, " ").trim();
    if (/^(検索|Google検索|Search)$/i.test(label)) {
      event.preventDefault();
      event.stopPropagation();
      openPanel("search");
    } else if (/^(動画|動画サイト|YouTube|Video)$/i.test(label)) {
      event.preventDefault();
      event.stopPropagation();
      openPanel("video");
    }
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel.classList.contains("open")) closePanel();
  });

  connectTheater();
})();