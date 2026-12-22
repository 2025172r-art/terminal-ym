# CLASSROOM セットアップガイド（Render / Google検索 / YouTube）

## 1. Render

サービスはStatic Siteです。

- Repository: `2025172r-art/terminal-ym`
- Branch: `main`
- Root Directory: 空欄
- Build Command: `echo "No build step required"`
- Publish Directory: `public`
- Auto-Deploy: On Commit

公開URL: `https://terminal-ym.onrender.com`

## 2. Google Programmable Search Engine

1. [Programmable Search Engine](https://programmablesearchengine.google.com/) を開きます。
2. 新しい検索エンジンを作成します。
3. ウェブ全体を検索対象にする設定を選べる場合は必要に応じて有効にします。
4. 検索エンジンID（cx）をコピーします。
5. GitHubの `public/classroom-config.js` を開き、`GOOGLE_CSE_CX` に貼り付けます。

例:

```js
GOOGLE_CSE_CX: "YOUR_CSE_ID"
```

検索エンジンIDは秘密情報ではありません。

## 3. YouTube Data API v3

1. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを選択または作成します。
2. [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) を有効にします。
3. APIとサービス → 認証情報 → 認証情報を作成 → APIキー、の順でAPIキーを作ります。
4. APIキーのアプリケーション制限を「ウェブサイト」にします。
5. HTTPリファラーに `https://terminal-ym.onrender.com/*` を登録します。
6. API制限を「キーを制限」にして、YouTube Data API v3だけを許可します。
7. GitHubの `public/classroom-config.js` の `YOUTUBE_API_KEY` に貼り付けます。

例:

```js
YOUTUBE_API_KEY: "YOUR_RESTRICTED_API_KEY"
```

このキーはブラウザーで利用するため、利用者から確認できます。リファラー制限とAPI制限を必ず設定してください。Service Role Key、パスワード、秘密鍵は絶対に貼り付けないでください。

### 検索・再生の仕様

- Data API v3 `search.list` で動画を検索します。
- `safeSearch=strict` を指定します。
- `videoEmbeddable=true` と `videoSyndicated=true` で埋め込み可能な動画に絞ります。
- 実際の再生にはYouTube公式IFrame Player APIを使います。
- 投稿者が埋め込みを無効にした動画、年齢・地域制限などがある動画は再生できない場合があります。これらの制限は回避しません。
- YouTube Data APIには日次クォータがあります。検索を大量に繰り返さないでください。

## 4. Supabaseと映画館同期

設定ファイルには既存プロジェクトのURLとPublishable Keyを設定済みです。

映画館同期はSupabase Realtimeの公開ブロードキャストを使用し、次の情報のみ共有します。

- YouTube動画ID
- 再生・一時停止
- 再生位置

チャット、メールアドレス、プロフィールなどの個人情報は送信しません。公開チャンネルのため、ログイン認可の仕組みではありません。動画再生状態以外の情報は送らないでください。同期はリアルタイムのみで、履歴の永続保存ではありません。

## 5. 変更の公開

1. GitHubで `public/classroom-config.js` を編集します。
2. Commit changesを実行します。
3. Renderが自動デプロイするのを待ちます。
4. `https://terminal-ym.onrender.com` を再読み込みします。
5. 左下の「メディア」を開き、Google検索と動画検索をテストします。

## 6. トラブルシューティング

- Google検索に設定案内が出る: `GOOGLE_CSE_CX` が未設定か、IDが誤っています。
- YouTube APIキーエラー: YouTube Data API v3が有効か、HTTPリファラーとAPI制限を確認します。
- quotaExceeded: Google Cloud Consoleでクォータを確認します。
- 動画が再生されない: その動画の埋め込み許可・年齢・地域・投稿者設定などを確認し、別の埋め込み可能な動画を選びます。
- 映画館で同期されない: ログインセッション、Supabase Realtimeへの接続、ブラウザーのネットワーク制限を確認します。音声の自動再生はブラウザーが制限することがあるため、各端末で一度再生操作が必要な場合があります。
