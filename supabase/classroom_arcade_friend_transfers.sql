-- Friend-to-friend G transfers with atomic wallet updates and idempotent retries.
-- A current direct-chat contact is treated as a friend because this app has no separate
-- friendship graph; the RPC requires an established DM between both accounts.
create table if not exists public.classroom_arcade_transfers (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  amount_g integer not null check (amount_g between 1 and 100000),
  request_id uuid not null,
  created_at timestamptz not null default now(),
  constraint classroom_arcade_transfers_not_self check (sender_id <> recipient_id),
  constraint classroom_arcade_transfers_idempotency unique (sender_id, request_id)
);
create index if not exists classroom_arcade_transfers_sender_time_idx
  on public.classroom_arcade_transfers(sender_id, created_at desc);
create index if not exists classroom_arcade_transfers_recipient_time_idx
  on public.classroom_arcade_transfers(recipient_id, created_at desc);
alter table public.classroom_arcade_transfers enable row level security;
drop policy if exists classroom_arcade_transfers_participant_read on public.classroom_arcade_transfers;
create policy classroom_arcade_transfers_participant_read
  on public.classroom_arcade_transfers for select to authenticated
  using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);
grant select on public.classroom_arcade_transfers to authenticated;
revoke insert, update, delete on public.classroom_arcade_transfers from anon, authenticated;

alter table public.classroom_arcade_transactions
  drop constraint if exists classroom_arcade_transactions_transaction_type_check;
alter table public.classroom_arcade_transactions
  add constraint classroom_arcade_transactions_transaction_type_check
  check (transaction_type = any (array[
    'welcome','daily_bonus','skill_reward','cosmetic_purchase',
    'transfer_sent','transfer_received'
  ]));

create or replace function private.classroom_arcade_transfer_g(
  p_recipient_id uuid, p_amount_g integer, p_request_id uuid
)
returns table (
  transfer_id uuid, sender_balance_g integer, recipient_balance_g integer,
  transferred_at timestamptz, was_duplicate boolean
)
language plpgsql security definer set search_path to ''
as $function$
declare
  v_sender uuid := (select auth.uid());
  v_existing public.classroom_arcade_transfers%rowtype;
  v_sender_wallet public.classroom_arcade_wallets%rowtype;
  v_recipient_wallet public.classroom_arcade_wallets%rowtype;
  v_inserted integer;
  v_transfer_id uuid;
  v_created_at timestamptz;
begin
  if v_sender is null or not public.whitespace_is_verified_account() then
    raise exception '確認済みアカウントでログインしてください。';
  end if;
  if p_recipient_id is null or p_recipient_id = v_sender then
    raise exception '自分自身には送金できません。';
  end if;
  if p_amount_g is null or p_amount_g < 1 or p_amount_g > 100000 then
    raise exception '送金額は1〜100,000 Gで指定してください。';
  end if;
  if p_request_id is null then
    raise exception '送金リクエストIDがありません。もう一度お試しください。';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_sender::text || ':' || p_request_id::text, 9127)
  );

  select * into v_existing from public.classroom_arcade_transfers
  where sender_id=v_sender and request_id=p_request_id;
  if found then
    if v_existing.recipient_id<>p_recipient_id or v_existing.amount_g<>p_amount_g then
      raise exception '同じ送金リクエストIDを別の内容には使えません。';
    end if;
    return query select v_existing.id,
      (select w.balance_g from public.classroom_arcade_wallets w where w.user_id=v_sender),
      (select w.balance_g from public.classroom_arcade_wallets w where w.user_id=p_recipient_id),
      v_existing.created_at,true;
    return;
  end if;

  if not exists(select 1 from public.whitespace_profiles p where p.user_id=p_recipient_id) then
    raise exception '送金先のプロフィールが見つかりません。';
  end if;
  if not exists (
    select 1 from public.whitespace_chat_messages m
    where m.kind='direct'
      and ((m.sender_id=v_sender and m.recipient_id=p_recipient_id)
        or (m.sender_id=p_recipient_id and m.recipient_id=v_sender))
  ) then
    raise exception '送金はチャット履歴のあるフレンドに限られます。先に個別チャットを開始してください。';
  end if;

  perform * from private.classroom_arcade_get_wallet();
  insert into public.classroom_arcade_wallets(user_id)
    values(p_recipient_id) on conflict(user_id) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted=1 then
    insert into public.classroom_arcade_transactions(user_id,amount_g,transaction_type)
      values(p_recipient_id,100,'welcome');
  end if;

  perform w.user_id from public.classroom_arcade_wallets w
  where w.user_id in (v_sender,p_recipient_id)
  order by w.user_id for update;
  select * into v_sender_wallet from public.classroom_arcade_wallets where user_id=v_sender;
  select * into v_recipient_wallet from public.classroom_arcade_wallets where user_id=p_recipient_id;

  if v_sender_wallet.balance_g<p_amount_g then
    raise exception 'Gが足りません。現在の残高：% G',v_sender_wallet.balance_g;
  end if;
  if v_recipient_wallet.balance_g>1000000-p_amount_g then
    raise exception '相手の残高上限を超えるため送金できません。';
  end if;

  update public.classroom_arcade_wallets
    set balance_g=balance_g-p_amount_g,updated_at=now()
    where user_id=v_sender returning * into v_sender_wallet;
  update public.classroom_arcade_wallets
    set balance_g=balance_g+p_amount_g,updated_at=now()
    where user_id=p_recipient_id returning * into v_recipient_wallet;

  insert into public.classroom_arcade_transfers(sender_id,recipient_id,amount_g,request_id)
    values(v_sender,p_recipient_id,p_amount_g,p_request_id)
    returning id,created_at into v_transfer_id,v_created_at;
  insert into public.classroom_arcade_transactions(user_id,amount_g,transaction_type)
    values(v_sender,-p_amount_g,'transfer_sent'),
          (p_recipient_id,p_amount_g,'transfer_received');

  return query select v_transfer_id,v_sender_wallet.balance_g,
    v_recipient_wallet.balance_g,v_created_at,false;
end;
$function$;
revoke all on function private.classroom_arcade_transfer_g(uuid,integer,uuid) from public, anon;
grant execute on function private.classroom_arcade_transfer_g(uuid,integer,uuid) to authenticated;

create or replace function public.classroom_arcade_transfer_g(
  p_recipient_id uuid, p_amount_g integer, p_request_id uuid
)
returns table (
  transfer_id uuid, sender_balance_g integer, recipient_balance_g integer,
  transferred_at timestamptz, was_duplicate boolean
)
language sql security invoker set search_path to ''
as $function$
  select * from private.classroom_arcade_transfer_g(p_recipient_id,p_amount_g,p_request_id);
$function$;
revoke all on function public.classroom_arcade_transfer_g(uuid,integer,uuid) from public, anon;
grant execute on function public.classroom_arcade_transfer_g(uuid,integer,uuid) to authenticated;

do $publication$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime'
       and schemaname='public' and tablename='classroom_arcade_transfers') then
    alter publication supabase_realtime add table public.classroom_arcade_transfers;
  end if;
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime'
       and schemaname='public' and tablename='classroom_arcade_wallets') then
    alter publication supabase_realtime add table public.classroom_arcade_wallets;
  end if;
end
$publication$;
