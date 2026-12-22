# CLASSROOM セットアップガイド（Google検索のみ）

## 1. Render

- Repository: `2025172r-art/terminal-ym`
- Branch: `main`
- Root Directory: 空欄
- Build Command: `echo "No build step required"`
- Publish Directory: `public`
- Auto-Deploy: On Commit

公開URL: `https://terminal-ym.onrender.com`

## 2. Google Programmable Search Engineを作る

1. [Google Programmable Search Engine](https://programmablesearchengine.google.com/) を開きます。
2. 新しい検索エンジンを作成します。
3. 検索対象サイトの設定で、ウェブ全体を検索できるようにします。
4. 作成した検索エンジンのコントロールパネルで検索エンジンID（cx）をコピーします。
5. GitHubの `public/classroom-config.js` を開きます。
6. `GOOGLE_CSE_CX` の値を自分のIDへ置き換えます。

```js
window.CLASSROOM_CONFIG = Object.freeze({
  GOOGLE_CSE_CX: "YOUR_GOOGLE_CSE_ID"
});
```

cxはブラウザーに配信される公開IDです。Supabase Service Role Keyやパスワードなどの秘密情報は入力しないでください。

## 3. GitHubからRenderへ公開

1. `public/classroom-config.js` をCommitします。
2. Renderの自動デプロイが完了するまで待ちます。
3. `https://terminal-ym.onrender.com` を開いて再読み込みします。
4. ゲーム内の「検索」または「Google検索」をクリックします。
5. Googleの検索欄と検索結果が表示されることを確認します。

## 4. チャット

- 起動直後はチャットパネルを閉じた状態にします。
- 右上の×は表示パネルを隠すだけで、メッセージ・履歴データを削除しません。
- 既存のチャット起動操作から再表示できます。

## 5. 操作

- ゲーム内の「検索」「Google検索」「Search」ボタンで全画面検索を開きます。
- 画面右上の×またはESCキーで閉じます。
- 開発者ツールやコンソールから `window.ClassroomMediaHub.openSearch()` を実行しても開けます。

## 6. トラブルシューティング

- 「検索エンジンID（cx）が未設定」と表示される: `public/classroom-config.js` の値を確認してください。
- Googleの検索結果が出ない: 検索エンジンの検索対象設定とcxを確認してください。
- メディアパネルが開かない: ゲーム内ボタンの表示名が「検索」「Google検索」「Search」のいずれかか確認してください。
- 古い画面が残る: ブラウザーを強制再読み込み（Ctrl+Shift+R / Cmd+Shift+R）してください。

今回の更新では動画サイト・YouTube API・映画館動画同期を追加していません。検索機能のみです。
