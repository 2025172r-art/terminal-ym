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

- `public/index.html`: gzip分割本体のローダー。復元後に検索機能を読み込みます。
- `public/classroom_payload.part-01.b64` 〜 `part-08.b64`: 既存CLASSROOM本体。
- `public/classroom-config.js`: Google Programmable Search Engineの検索エンジンID（cx）。
- `public/classroom-media.js`: Google Programmable Search Elementによる検索画面。

## Google Programmable Search Engineの設定

1. [Programmable Search Engine](https://programmablesearchengine.google.com/) で検索エンジンを作成します。
2. 検索対象をウェブ全体にする設定を有効にします（選択できる場合）。
3. 検索エンジンID（cx）を取得します。
4. `public/classroom-config.js` の `GOOGLE_CSE_CX` を取得したIDに置き換えます。
5. GitHubのmainへCommitするとRenderが自動デプロイします。

例:

```js
window.CLASSROOM_CONFIG = Object.freeze({
  GOOGLE_CSE_CX: "YOUR_GOOGLE_CSE_ID"
});
```

検索エンジンID（cx）は公開情報です。Service Role Key、パスワード、秘密鍵は設定ファイルへ入れないでください。

## チャットの初期表示

チャットパネルは初回表示時に閉じた状態にし、右上の×でパネルだけを閉じます。閉じる操作ではメッセージDOMやSupabase上のチャット履歴を削除しません。既存のチャット起動ボタンから再表示できます。

## CLASSROOMでの起動

- メディア機能用の常時表示ランチャーはありません。
- ゲーム内の「検索」「Google検索」「Search」ボタンを押すと、全画面の検索パネルが開きます。
- ゲーム内から `document.dispatchEvent(new Event("classroom:open-search"))` を呼び出しても開けます。
- `window.ClassroomMediaHub.openSearch()` でも開けます。
- 閉じるボタンまたはESCキーで検索画面を閉じます。

## Supabase

既存ゲームのSupabase連携とデータベースは維持します。今回の検索機能だけではSupabaseへの追加変更は不要です。

## 注意

- 静的サイトのためNode.jsサーバーは不要です。
- ローダーは8個のBase64パーツを取得し、ブラウザーのDecompressionStreamで展開します。
- HTTPSで公開してください。
- Google検索はGoogle側の検索エンジン設定と利用条件に従います。
