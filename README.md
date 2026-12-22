# ２年B組（2026年度） - CLASSROOM

Render Static Siteで公開するCLASSROOMオンラインワールドです。

## Render設定

- Service: Static Site
- Branch: main
- Root Directory: 空欄
- Build Command: `echo "No build step required"`
- Publish Directory: `public`
- Auto-Deploy: On Commit

## 配信ファイル

- `public/index.html`: gzip分割本体のローダー。復元後にメディア機能を読み込みます。
- `public/classroom_payload.part-01.b64` 〜 `part-08.b64`: 既存CLASSROOM本体。
- `public/classroom-config.js`: Google検索・YouTube API・Supabaseの公開設定。
- `public/classroom-media.js`: Google Programmable Search Element、YouTube Data API v3検索、公式YouTube IFrame Player、映画館の再生状態共有。

## メディア機能の初期設定

1. Google Programmable Search Engineを作成し、検索エンジンID（cx）を取得します。
2. Google CloudでYouTube Data API v3を有効化し、APIキーを作成します。
3. `public/classroom-config.js` の `GOOGLE_CSE_CX` と `YOUTUBE_API_KEY` を設定します。
4. APIキーにはHTTPリファラー制限 `https://terminal-ym.onrender.com/*` と、API制限「YouTube Data API v3」の両方を設定します。
5. GitHubのmainへCommitするとRenderが自動デプロイします。

YouTube Data APIキーはブラウザーから使用するためHTML/JSと同様に利用者から見えます。必ずHTTPリファラー制限とAPI制限を設定してください。Service Role Key、秘密鍵、パスワードは絶対にこのファイルへ記載しないでください。

### Google検索

Google Programmable Search Elementを使用します。検索エンジンID（cx）が未設定の場合、メディア画面に設定案内が表示されます。

### YouTube動画検索・再生

YouTube Data API v3の `search.list` を利用し、`type=video`、`safeSearch=strict`、`videoEmbeddable=true`、`videoSyndicated=true`、`regionCode=JP` で検索します。検索結果の再生は公式YouTube IFrame Player APIを使用します。埋め込み不可、年齢・地域・権利・投稿者設定などにより再生できない動画は再生できません。制限を回避しません。

YouTube Data APIには日次クォータがあります。検索を連続実行しすぎないようにしてください。

### 映画館のリアルタイム共有

Supabase Realtimeの共有チャンネルに、動画ID・再生/一時停止・再生位置だけを送ります。チャット本文、メールアドレス、プロフィール情報は送信しません。現行チャンネルは公開ブロードキャストで、ログイン権限の境界としては使えません。動画の再生状態専用であり、チャットや個人情報を送らないでください。共有状態は永続保存ではなく、接続中のリアルタイム同期です。

## Supabase

- プロジェクトURL: `https://cxnuodmwgjpyjmupimlp.supabase.co`
- ブラウザー側にはPublishable Keyのみを使用します。
- Service Role Keyを公開ディレクトリ、GitHub、クライアントJavaScriptに置かないでください。
- 既存の管理者・家具設定SQLは `supabase/` を参照してください。

## 注意

- 静的サイトのためNode.jsサーバーは不要です。
- ローダーは8個のBase64パーツを取得し、ブラウザーのDecompressionStreamで展開します。
- HTTPSで公開してください。
- 実機の複数端末・音声同期・YouTube APIクォータは公開後にテストしてください。
