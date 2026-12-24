/**
 * CLASSROOM Search Gateway
 *
 * Required Script Properties:
 *   TAVILY_API_KEY   - required for web, image and news search
 *   SERPAPI_API_KEY  - optional; enables structured Google Shopping results
 *
 * Enable the Advanced Google service "YouTube Data API v3".
 * The Apps Script owner must authorize script.external_request once.
 */

function doGet(e) {
  const params = (e && e.parameter) || {};
  const type = String(params.type || "youtube").toLowerCase();
  const query = String(params.q || "").trim().slice(0, 180);
  const callback = String(params.callback || "");

  let payload;

  try {
    if (["web", "images", "news", "shopping"].includes(type)) {
      if (!query) throw new Error("検索ワードを入力してください。");
      if (type === "shopping") {
        payload = classroomShoppingSearch_(query);
      } else {
        payload = classroomTavilySearch_(query, type);
      }
    } else if (["youtube", "video", "shorts"].includes(type)) {
      if (!query) throw new Error("検索ワードを入力してください。");
      payload = classroomYouTubeSearch_(query, type);
    } else {
      throw new Error("未対応の検索カテゴリです。");
    }
  } catch (error) {
    console.error(error);
    payload = {
      ok: false,
      error: String(error && error.message
        ? error.message
        : "検索に失敗しました。設定を確認してください。")
    };
  }

  const json = JSON.stringify(payload);
  const validCallback =
    /^__classroom(?:YouTube|WebSearch)Callback_[A-Za-z0-9_]+$/;

  // JSONP callback is restricted to the two expected CLASSROOM prefixes.
  if (validCallback.test(callback)) {
    return ContentService
      .createTextOutput(callback + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  return ContentService
    .createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}


function classroomTavilySearch_(query, type) {
  const apiKey = PropertiesService
    .getScriptProperties()
    .getProperty("TAVILY_API_KEY");

  if (!apiKey) {
    throw new Error("TAVILY_API_KEY が設定されていません。");
  }

  const includeImages = type === "images" || type === "shopping";
  const body = {
    query: query,
    search_depth: "basic",
    topic: type === "news" ? "news" : "general",
    max_results: 12,
    include_images: includeImages,
    include_image_descriptions: includeImages,
    include_published_date: type === "news",
    safe_search: true
  };

  const response = UrlFetchApp.fetch("https://api.tavily.com/search", {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + apiKey
    },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });

  const status = response.getResponseCode();
  const text = response.getContentText();
  let data = {};
  try {
    data = JSON.parse(text || "{}");
  } catch (_) {
    throw new Error("Tavilyから正しいJSON応答を受け取れませんでした。");
  }

  if (status < 200 || status >= 300) {
    if (status === 401) {
      throw new Error("Tavily APIキーを認証できません。TAVILY_API_KEYを確認してください。");
    }
    if (status === 429 || status === 432 || status === 433 || status === 434) {
      throw new Error("Tavily APIの利用上限または混雑に達しました。時間をおいて再試行してください。");
    }
    throw new Error("Tavily検索に失敗しました（HTTP " + status + "）。");
  }

  const results = (Array.isArray(data.results) ? data.results : [])
    .map(item => {
      const itemImages = Array.isArray(item.images) ? item.images : [];
      const firstImage = itemImages.length ? itemImages[0] : null;
      return {
        title: String(item.title || ""),
        url: String(item.url || ""),
        snippet: String(item.content || "").slice(0, 700),
        publishedDate: String(item.published_date || ""),
        image: firstImage
          ? String(typeof firstImage === "string" ? firstImage : (firstImage.url || ""))
          : ""
      };
    })
    .filter(item =>
      item.title &&
      /^https:\/\//i.test(item.url)
    );

  const images = (Array.isArray(data.images) ? data.images : [])
    .map(item => {
      if (typeof item === "string") {
        return { url: item, description: "" };
      }
      return {
        url: String((item && item.url) || ""),
        description: String((item && item.description) || "")
      };
    })
    .filter(item => /^https:\/\//i.test(item.url))
    .slice(0, 40);

  return {
    ok: true,
    provider: "tavily",
    results: results,
    images: images
  };
}


function classroomShoppingSearch_(query) {
  const scriptProperties = PropertiesService.getScriptProperties();
  const serpApiKey = scriptProperties.getProperty("SERPAPI_API_KEY");

  // When configured, use a dedicated Google Shopping results API.
  if (serpApiKey) {
    const url = "https://serpapi.com/search.json" +
      "?engine=google_shopping" +
      "&q=" + encodeURIComponent(query) +
      "&gl=jp&hl=ja" +
      "&api_key=" + encodeURIComponent(serpApiKey);

    const response = UrlFetchApp.fetch(url, {
      method: "get",
      muteHttpExceptions: true
    });

    const status = response.getResponseCode();
    let data = {};
    try {
      data = JSON.parse(response.getContentText() || "{}");
    } catch (_) {
      throw new Error("ショッピングAPIから正しいJSON応答を受け取れませんでした。");
    }

    if (status < 200 || status >= 300) {
      throw new Error("ショッピングAPIに接続できません（HTTP " + status + "）。APIキーと利用枠を確認してください。");
    }

    const products = (Array.isArray(data.shopping_results)
      ? data.shopping_results
      : []).map(item => ({
        title: String(item.title || ""),
        url: String(item.link || item.product_link || ""),
        snippet: String(item.snippet || item.delivery || ""),
        image: String(item.thumbnail || ""),
        price: String(item.price || ""),
        source: String(item.source || ""),
        rating: item.rating ? String(item.rating) : ""
      })).filter(item =>
        item.title &&
        /^https:\/\//i.test(item.url)
      );

    return {
      ok: true,
      provider: "serpapi",
      results: products
    };
  }

  // Without a dedicated shopping key, show relevant store/product pages
  // from Tavily. This fallback does not claim to provide live prices.
  const fallback = classroomTavilySearch_(
    query + " 商品 オンラインショップ",
    "shopping"
  );
  fallback.provider = "tavily_fallback";
  return fallback;
}


function classroomYouTubeSearch_(query, type) {
  const isShorts = type === "shorts";
  const request = {
    q: isShorts ? query + " #shorts" : query,
    maxResults: 12,
    type: "video",
    videoEmbeddable: "true",
    safeSearch: "strict"
  };

  // YouTube's "short" duration means less than four minutes.
  // It does not guarantee that every returned video is a YouTube Short.
  if (isShorts) {
    request.videoDuration = "short";
  }

  const response = YouTube.Search.list("id,snippet", request);
  const videos = (response.items || []).map(item => {
    const thumbnails = (item.snippet && item.snippet.thumbnails) || {};
    const thumbnail =
      thumbnails.medium ||
      thumbnails.high ||
      thumbnails.default ||
      {};

    return {
      videoId: item.id && item.id.videoId ? item.id.videoId : "",
      title: String((item.snippet && item.snippet.title) || "YouTube動画"),
      thumbnail: String(thumbnail.url || "")
    };
  }).filter(video =>
    /^[A-Za-z0-9_-]{11}$/.test(video.videoId)
  );

  return {
    ok: true,
    videos: videos
  };
}


// Run once from the Apps Script editor if external-request consent is needed.
function authorizeExternalRequestsOnce() {
  const response = UrlFetchApp.fetch(
    "https://www.google.com/generate_204",
    { muteHttpExceptions: true }
  );
  console.log("External request authorization check: HTTP " +
    response.getResponseCode());
}
