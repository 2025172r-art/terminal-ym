-- CLASSROOM / ２年B組（2026年度）
-- 管理者設定用SQL。Supabase Dashboard > SQL Editor で、管理者自身が実行してください。
-- 下のメールアドレスだけを、自分の管理者メールアドレスへ置き換えます。

-- 1) 管理者権限を付与
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('role', 'admin')
where lower(email) = lower('ADMIN_EMAIL@example.com');

-- 2) 付与結果を確認（1行・role=admin になれば完了）
select id, email, raw_app_meta_data ->> 'role' as classroom_role
from auth.users
where lower(email) = lower('ADMIN_EMAIL@example.com');

-- 3) 権限を取り消す場合（必要なときだけ実行）
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
-- where lower(email) = lower('ADMIN_EMAIL@example.com');

-- 4) 端末変更・ブラウザデータ削除で再登録が必要な場合（対象ユーザーだけ）
-- 既存の端末ひも付けを解除します。次に本人がメールリンクで入った端末が新しい端末として登録されます。
-- delete from public.classroom_device_bindings
-- where user_id = (
--   select id from auth.users
--   where lower(email) = lower('ADMIN_EMAIL@example.com')
-- );

-- 注意：サービスロールキーや管理者用資格情報をHTMLへ書かないでください。
-- 建築データへの書き込みは classroom_world_objects のRLSで管理者に限定されています。