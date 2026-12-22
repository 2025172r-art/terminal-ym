# ２年B組（2026年度） - Classroom

Google Classroom風のタイトルを持つ、単一HTMLの3Dオンラインワールドです。GitHubへ置き、RenderのStatic Siteとして公開します。

## リポジトリ構成

```text
CLASSROOM_2B_2026_Render/
├── public/
│   └── index.html
├── supabase/
│   ├── CLASSROOM_ADMIN_SETUP.sql
│   ├── classroom_world_object_surfaces.sql
│   └── classroom_build_overlap_guard.sql
├── .gitignore
└── README.md
```

Renderが配信するのは `public/` の中だけです。Supabase用SQLは `supabase/` に置き、公開ディレクトリには含めません。

## GitHubへアップロード

1. GitHubで新しいリポジトリを作成します。チャットやメールアドレスを扱うため、**Private**を推奨します。
2. このZIPをダウンロードして解凍します。
3. 解凍した `CLASSROOM_2B_2026_Render` の中にある `public`、`supabase`、`.gitignore`、`README.md` を、GitHubリポジトリのルートへアップロードします。GitHubの **Add file → Upload files** からファイルまたはフォルダーをドラッグ＆ドロップできます。
4. `public/index.html` というパスになっていることを確認し、`main` ブランチへCommitします。

## Renderで公開

1. Render Dashboardを開き、**New + → Static Site** を選択します。
2. GitHubアカウントを接続し、今作成したリポジトリを選択します。
3. 次の値を設定します。

| Render項目 | 設定値 |
|---|---|
| Name | `classroom-2b-2026` など任意 |
| Branch | `main` |
| Root Directory | 空欄（リポジトリのルート） |
| Build Command | `echo "No build step required"` |
| Publish Directory | `public` |
| Auto-Deploy | On Commit / Yes |

4. **Create Static Site** を押してDeployします。成功すると `https://<service-name>.onrender.com` のURLが発行されます。
5. `main` ブランチへCommitを追加すると、Renderが自動で再Deployします。

このプロジェクトはHTML/CSS/JavaScriptをそのまま配信するため、Node.jsのWeb ServiceやStart Commandは不要です。

## Supabase Authの設定

このアプリは、メールアドレスへ届く確認リンク（Magic Link）で登録します。公開後、Renderから発行された実際のURLを使って次を設定します。

1. Supabase Dashboard → **Authentication → URL Configuration** を開きます。
2. **Site URL** を `https://<service-name>.onrender.com` に設定します。
3. **Redirect URLs** に次を追加します。
   - `https://<service-name>.onrender.com/`
   - `https://<service-name>.onrender.com/**`
4. **Authentication → Sign In / Providers → Email** でEmailログインとメール確認を有効にします。
5. ブラウザーで登録したときは、確認メールのリンクを同じブラウザープロファイルで開いてください。

許可リストにRender URLを入れないと、確認後にアプリへ戻れないことがあります。

## データベースと管理者設定

この会話で接続したSupabaseプロジェクトには、アプリのテーブル、RLS、Realtime、Storage、家具の `placement_surface` / `support_object_key` カラム、およびサーバー側の重なり防止トリガーを適用済みです。同じプロジェクトを使う場合、`classroom_world_object_surfaces.sql` と `classroom_build_overlap_guard.sql` を再実行する必要はありません。

別のSupabaseプロジェクトを新規に使う場合は、この2つのSQLだけではアプリ全体の初期スキーマを作れません。先にアプリ本体のテーブル・RLS・Realtime・Storageのセットアップが必要です。その後 `classroom_world_object_surfaces.sql`、続いて `classroom_build_overlap_guard.sql` をSQL Editorで実行してください。

管理者アカウントを建築モードで使う場合：

1. アプリで自分のメールアドレスを使って初回登録を完了します。
2. Supabase Dashboard → **SQL Editor** で `supabase/CLASSROOM_ADMIN_SETUP.sql` を開きます。
3. `ADMIN_EMAIL@example.com` を自分が管理するアカウントのメールアドレスへ置き換えて実行します。
4. アプリに戻って再読み込みし、管理者権限が反映されたことを確認します。

このSQLは実行したメールアカウントへ管理者権限を付与します。信頼できる管理者のアドレス以外を指定しないでください。

## 建築モード

- 回転はスライダー（0.1度刻み）と数値入力（小数点以下4桁まで）で0〜359.999度を指定できます。90度刻みではありません。
- 床をクリックすると `placement_surface = 'floor'` で保存します。
- 机の天板をクリックすると `placement_surface = 'desk'` と、その机の `support_object_key` を保存します。
- 椅子・ソファー・机は床専用です。PC・テレビ・植物・置物は机上にも置けます。
- 配置、移動、回転、拡大縮小時に回転を考慮した矩形（OBB/SAT）衝突判定を行い、重なっている場合は保存しません。設置面は床またはクリックした机の天板として保存し、机の上の物は同じ机の上だけで重なり判定します。固定設備は3D境界箱で追加判定し、Supabaseにも同じ床面・同じ机上の重なりと天板範囲を確認するトリガーを設け、同時保存もロックで直列化します。
- 机の上に物がある間は、机の移動・回転・サイズ変更・削除をできません。先に机上の物を移動または削除してください。
- 家具配置はSupabaseへ保存され、他の参加者へRealtimeで同期します。

## セキュリティとプライバシー

- `public/index.html` に含まれるSupabase Publishable Keyはブラウザー用です。これは `service_role` / Secret Keyではありません。
- **Supabase Service Role Key、Secret Key、メールパスワードをHTMLやGitHubへ絶対に置かないでください。**
- メールアドレス、プロフィール、チャットを扱います。学校・保護者など必要な管理者の承認と、参加者への説明を確認してから公開してください。
- 端末ひも付けはブラウザープロファイル単位です。ブラウザーデータやサイトデータを消すと、管理者による端末ひも付けの解除・再登録が必要になる場合があります。物理端末を暗号学的に識別する仕組みではありません。

## 検査状況

JavaScript構文、HTML ID重複、直接参照するDOM IDの存在を静的検査済みです。Chromiumでの3D実機操作、複数端末同時編集、メール確認フローの実機テストは未実施です。公開前にテスト用アカウントで確認してください。