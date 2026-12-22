# ２年B組（2026年度） - Classroom

Render Static Site で公開するCLASSROOMオンラインワールドです。

## Render設定

- Service: Static Site
- Branch: main
- Root Directory: 空欄
- Build Command: `echo "No build step required"`
- Publish Directory: `public`
- Auto-Deploy: On Commit

公開先はHTTPSにしてください。Supabase AuthのURL Configurationには、発行されたRender URLをSite URLとRedirect URLsとして登録します。

## 配信ファイル

- `public/index.html`: 起動ローダー
- `public/classroom_payload.part-01.b64` 〜 `part-08.b64`: gzip圧縮された本体HTMLのBase64分割データ

起動ローダーが8ファイルを取得し、ブラウザーのDecompressionStream APIで復元して本体を表示します。古いブラウザーでDecompressionStreamが利用できない場合は、最新版ブラウザーを使用してください。

## Supabase SQL

`supabase/` 内のSQLはアプリのデータベース設定用です。HTMLの公開ディレクトリには含めていません。

- `CLASSROOM_ADMIN_SETUP.sql`: 管理者権限設定
- `classroom_world_object_surfaces.sql`: 床・机上の設置面
- `classroom_build_overlap_guard.sql`: サーバー側の家具重なり防止

現在のSupabaseプロジェクトに適用済みのSQLは再実行不要です。別プロジェクトへ移行するときは、READMEとSQL冒頭の前提条件を確認してください。

## 注意

SupabaseのPublishable Keyはブラウザーに公開される前提のキーです。Service Role Keyやその他の秘密鍵をHTML、GitHub、Renderの公開環境へ置かないでください。権限はSupabase RLSとサーバー側ポリシーで制御してください。
