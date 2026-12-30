-- Secure room-two ATM: bcrypt PINs, one active lease, server-only balance mutations,
-- interest accrual, developer bonus, and a private ledger.
create schema if not exists private;

create table if not exists private.classroom_atm_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pin_hash text not null,
  bank_balance_g numeric(30,9) not null default 0 check (bank_balance_g >= 0),
  interest_updated_at timestamptz not null default now(),
  is_developer boolean not null default false,
  developer_bonus_updated_at timestamptz,
  session_token_hash text,
  session_expires_at timestamptz,
  failed_login_count smallint not null default 0 check (failed_login_count between 0 and 100),
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists private.classroom_atm_lock (
  id smallint primary key check (id=1),
  owner_user_id uuid references auth.users(id) on delete set null,
  lease_token_hash text,
  heartbeat_at timestamptz,
  expires_at timestamptz not null default now()
);
insert into private.classroom_atm_lock(id) values(1) on conflict(id) do nothing;
create table if not exists private.classroom_atm_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check(entry_type in ('deposit','withdrawal','interest','developer_bonus')),
  amount_g numeric(30,9) not null check(amount_g>0),
  bank_balance_after_g numeric(30,9) not null check(bank_balance_after_g>=0),
  wallet_balance_after_g integer not null check(wallet_balance_after_g between 0 and 1000000),
  created_at timestamptz not null default now()
);
create index if not exists classroom_atm_ledger_user_time_idx
  on private.classroom_atm_ledger(user_id,created_at desc);

alter table private.classroom_atm_accounts enable row level security;
alter table private.classroom_atm_lock enable row level security;
alter table private.classroom_atm_ledger enable row level security;
revoke all on all tables in schema private from public,anon,authenticated;
grant usage on schema private to authenticated;

-- Settle all accrued balances under one transaction-level lock. Normal-player
-- interest is credited in full; developer_extra is an additional copy of the
-- exact ordinary-player accrual, never debited from those players.
create or replace function private.classroom_atm_settle_interest()
returns void language plpgsql security definer set search_path to ''
as $function$
declare v_now timestamptz:=clock_timestamp();
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('classroom-atm-interest-settlement-v1',82014));
  with account_interest as (
    select a.user_id,
      pg_catalog.round(a.bank_balance_g*0.001::numeric*
        greatest(extract(epoch from(v_now-a.interest_updated_at)),0)::numeric/60,9) own_interest
    from private.classroom_atm_accounts a
  ),
  developer_extra as (
    select d.user_id developer_id,
      pg_catalog.round(coalesce(sum(pg_catalog.round(
        p.bank_balance_g*0.001::numeric*
        greatest(extract(epoch from(v_now-greatest(p.interest_updated_at,d.developer_bonus_updated_at))),0)::numeric/60,
        9)),0),9) extra_interest
    from private.classroom_atm_accounts d
    join private.classroom_atm_accounts p on p.is_developer=false
    where d.is_developer=true and d.developer_bonus_updated_at is not null
      and p.interest_updated_at<v_now
      and greatest(p.interest_updated_at,d.developer_bonus_updated_at)<v_now
    group by d.user_id
  ),
  updated as (
    update private.classroom_atm_accounts a
    set bank_balance_g=a.bank_balance_g+i.own_interest+coalesce(e.extra_interest,0),
        interest_updated_at=v_now,
        developer_bonus_updated_at=case when a.is_developer then v_now else a.developer_bonus_updated_at end,
        updated_at=v_now
    from account_interest i left join developer_extra e on e.developer_id=i.user_id
    where a.user_id=i.user_id and a.interest_updated_at<v_now
    returning a.user_id,i.own_interest,coalesce(e.extra_interest,0) extra_interest,a.bank_balance_g
  )
  insert into private.classroom_atm_ledger(user_id,entry_type,amount_g,bank_balance_after_g,wallet_balance_after_g)
  select u.user_id,'interest',u.own_interest,u.bank_balance_g,
    coalesce((select w.balance_g from public.classroom_arcade_wallets w where w.user_id=u.user_id),0)
    from updated u where u.own_interest>0
  union all
  select u.user_id,'developer_bonus',u.extra_interest,u.bank_balance_g,
    coalesce((select w.balance_g from public.classroom_arcade_wallets w where w.user_id=u.user_id),0)
    from updated u where u.extra_interest>0;
end;
$function$;

create or replace function private.classroom_atm_assert_lease(p_lease_token uuid)
returns uuid language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid:=(select auth.uid());v_lock private.classroom_atm_lock%rowtype;v_hash text;
begin
  if v_user is null or not public.whitespace_is_verified_account() then raise exception '確認済みアカウントでログインしてください。'; end if;
  if p_lease_token is null then raise exception 'ATMの利用権が確認できません。'; end if;
  v_hash:=pg_catalog.encode(extensions.digest(p_lease_token::text,'sha256'),'hex');
  select * into v_lock from private.classroom_atm_lock where id=1 for update;
  if v_lock.owner_user_id is distinct from v_user or v_lock.lease_token_hash is distinct from v_hash
    or v_lock.expires_at<=clock_timestamp() then
    raise exception 'ATMの利用時間が終了しました。もう一度利用してください。';
  end if;
  update private.classroom_atm_lock set heartbeat_at=clock_timestamp(),
    expires_at=clock_timestamp()+interval '60 seconds' where id=1;
  return v_user;
end;
$function$;

create or replace function private.classroom_atm_require_session(p_session_token uuid,p_lease_token uuid)
returns private.classroom_atm_accounts language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid;v_account private.classroom_atm_accounts%rowtype;v_hash text;
begin
  v_user:=private.classroom_atm_assert_lease(p_lease_token);
  if p_session_token is null then raise exception 'ATMにログインしてください。'; end if;
  v_hash:=pg_catalog.encode(extensions.digest(p_session_token::text,'sha256'),'hex');
  select * into v_account from private.classroom_atm_accounts where user_id=v_user for update;
  if not found or v_account.session_token_hash is distinct from v_hash
    or v_account.session_expires_at is null or v_account.session_expires_at<=clock_timestamp() then
    raise exception 'ATMのログイン期限が切れました。もう一度ログインしてください。';
  end if;
  update private.classroom_atm_accounts set session_expires_at=clock_timestamp()+interval '2 hours',
    updated_at=clock_timestamp() where user_id=v_user returning * into v_account;
  return v_account;
end;
$function$;

create or replace function private.classroom_atm_claim_lock(p_lease_token uuid)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid:=(select auth.uid());v_lock private.classroom_atm_lock%rowtype;v_hash text;
begin
  if v_user is null or not public.whitespace_is_verified_account() then raise exception '確認済みアカウントでログインしてください。'; end if;
  if p_lease_token is null then raise exception 'ATMの利用トークンがありません。'; end if;
  v_hash:=pg_catalog.encode(extensions.digest(p_lease_token::text,'sha256'),'hex');
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('classroom-atm-single-occupancy-v1',82015));
  select * into v_lock from private.classroom_atm_lock where id=1 for update;
  if v_lock.expires_at>clock_timestamp() then
    if v_lock.owner_user_id=v_user and v_lock.lease_token_hash=v_hash then
      update private.classroom_atm_lock set heartbeat_at=clock_timestamp(),
        expires_at=clock_timestamp()+interval '60 seconds' where id=1;
      return true;
    end if;
    return false;
  end if;
  if v_lock.owner_user_id is not null then
    update private.classroom_atm_accounts set session_token_hash=null,session_expires_at=null,
      updated_at=clock_timestamp() where user_id=v_lock.owner_user_id;
  end if;
  update private.classroom_atm_lock set owner_user_id=v_user,lease_token_hash=v_hash,
    heartbeat_at=clock_timestamp(),expires_at=clock_timestamp()+interval '60 seconds' where id=1;
  return true;
end;
$function$;

create or replace function private.classroom_atm_heartbeat(p_lease_token uuid)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid:=(select auth.uid());v_hash text;
begin
  if v_user is null or p_lease_token is null then return false; end if;
  v_hash:=pg_catalog.encode(extensions.digest(p_lease_token::text,'sha256'),'hex');
  update private.classroom_atm_lock set heartbeat_at=clock_timestamp(),
    expires_at=clock_timestamp()+interval '60 seconds'
    where id=1 and owner_user_id=v_user and lease_token_hash=v_hash and expires_at>clock_timestamp();
  return found;
end;
$function$;

create or replace function private.classroom_atm_release(p_lease_token uuid)
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid:=(select auth.uid());v_hash text;
begin
  if v_user is null or p_lease_token is null then return false; end if;
  v_hash:=pg_catalog.encode(extensions.digest(p_lease_token::text,'sha256'),'hex');
  update private.classroom_atm_lock set owner_user_id=null,lease_token_hash=null,
    heartbeat_at=null,expires_at=clock_timestamp()
    where id=1 and owner_user_id=v_user and lease_token_hash=v_hash;
  if found then
    update private.classroom_atm_accounts set session_token_hash=null,session_expires_at=null,
      updated_at=clock_timestamp() where user_id=v_user;
    return true;
  end if;
  return false;
end;
$function$;

create or replace function private.classroom_atm_lock_status()
returns boolean language sql security definer set search_path to ''
as $function$
  select coalesce((select expires_at<=clock_timestamp() from private.classroom_atm_lock where id=1),true);
$function$;

create or replace function private.classroom_atm_register_pin(p_pin text,p_session_token uuid,p_lease_token uuid)
returns table(success boolean,message text,bank_balance_g numeric,wallet_balance_g integer,is_developer boolean)
language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid;v_developer boolean;v_balance integer;v_bank numeric(30,9);
begin
  if p_pin is null or p_pin!~'^[0-9]{4,32}$' then raise exception '暗証番号は数字4〜32文字で設定してください。'; end if;
  if p_session_token is null then raise exception 'ATMログイントークンがありません。'; end if;
  perform private.classroom_atm_settle_interest();
  v_user:=private.classroom_atm_assert_lease(p_lease_token);
  if exists(select 1 from private.classroom_atm_accounts a where a.user_id=v_user) then raise exception 'ATM口座は登録済みです。ログインを選択してください。'; end if;
  perform * from private.classroom_arcade_get_wallet();
  v_developer:=public.whitespace_is_admin();
  insert into private.classroom_atm_accounts(user_id,pin_hash,bank_balance_g,interest_updated_at,
    is_developer,developer_bonus_updated_at,session_token_hash,session_expires_at)
  values(v_user,extensions.crypt(p_pin,extensions.gen_salt('bf',12)),0,clock_timestamp(),
    v_developer,case when v_developer then clock_timestamp() else null end,
    pg_catalog.encode(extensions.digest(p_session_token::text,'sha256'),'hex'),clock_timestamp()+interval '2 hours')
  returning bank_balance_g into v_bank;
  select w.balance_g into v_balance from public.classroom_arcade_wallets w where w.user_id=v_user;
  return query select true,'ATM口座を登録しました。',v_bank,v_balance,v_developer;
end;
$function$;

create or replace function private.classroom_atm_login_pin(p_pin text,p_session_token uuid,p_lease_token uuid)
returns table(success boolean,message text,bank_balance_g numeric,wallet_balance_g integer,is_developer boolean)
language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid;v_account private.classroom_atm_accounts%rowtype;v_balance integer;v_failed smallint;
begin
  if p_session_token is null then raise exception 'ATMログイントークンがありません。'; end if;
  perform private.classroom_atm_settle_interest();
  v_user:=private.classroom_atm_assert_lease(p_lease_token);
  select * into v_account from private.classroom_atm_accounts a where a.user_id=v_user for update;
  if not found then return query select false,'ATM口座がありません。先に新規登録してください。',null::numeric,null::integer,false;return;end if;
  if v_account.locked_until is not null and v_account.locked_until>clock_timestamp() then
    return query select false,'暗証番号の入力が一時停止中です。しばらくしてから再試行してください。',null::numeric,null::integer,v_account.is_developer;return;
  end if;
  if p_pin is null or p_pin!~'^[0-9]{4,32}$' or extensions.crypt(p_pin,v_account.pin_hash) is distinct from v_account.pin_hash then
    v_failed:=least(v_account.failed_login_count+1,100)::smallint;
    if v_failed>=5 then
      update private.classroom_atm_accounts set failed_login_count=0,locked_until=clock_timestamp()+interval '15 minutes',
        session_token_hash=null,session_expires_at=null,updated_at=clock_timestamp() where user_id=v_user;
      return query select false,'暗証番号を5回間違えたため、15分間ロックしました。',null::numeric,null::integer,v_account.is_developer;return;
    end if;
    update private.classroom_atm_accounts set failed_login_count=v_failed,updated_at=clock_timestamp() where user_id=v_user;
    return query select false,'暗証番号が違います。残り入力回数：'||(5-v_failed)::text,null::numeric,null::integer,v_account.is_developer;return;
  end if;
  perform * from private.classroom_arcade_get_wallet();
  update private.classroom_atm_accounts set failed_login_count=0,locked_until=null,
    session_token_hash=pg_catalog.encode(extensions.digest(p_session_token::text,'sha256'),'hex'),
    session_expires_at=clock_timestamp()+interval '2 hours',updated_at=clock_timestamp()
    where user_id=v_user returning * into v_account;
  select w.balance_g into v_balance from public.classroom_arcade_wallets w where w.user_id=v_user;
  return query select true,'ログインしました。',v_account.bank_balance_g,v_balance,v_account.is_developer;
end;
$function$;

create or replace function private.classroom_atm_get_state(p_session_token uuid,p_lease_token uuid)
returns table(bank_balance_g numeric,wallet_balance_g integer,is_developer boolean,interest_rate_per_minute numeric)
language plpgsql security definer set search_path to ''
as $function$
declare v_account private.classroom_atm_accounts%rowtype;v_balance integer;
begin
  if auth.uid() is null or not public.whitespace_is_verified_account() then raise exception '確認済みアカウントでログインしてください。'; end if;
  perform private.classroom_atm_settle_interest();
  v_account:=private.classroom_atm_require_session(p_session_token,p_lease_token);
  perform * from private.classroom_arcade_get_wallet();
  select w.balance_g into v_balance from public.classroom_arcade_wallets w where w.user_id=v_account.user_id;
  return query select v_account.bank_balance_g,v_balance,v_account.is_developer,0.001::numeric;
end;
$function$;

create or replace function private.classroom_atm_deposit(p_amount_g integer,p_session_token uuid,p_lease_token uuid)
returns table(bank_balance_g numeric,wallet_balance_g integer)
language plpgsql security definer set search_path to ''
as $function$
declare v_account private.classroom_atm_accounts%rowtype;v_wallet public.classroom_arcade_wallets%rowtype;
begin
  if auth.uid() is null or not public.whitespace_is_verified_account() then raise exception '確認済みアカウントでログインしてください。'; end if;
  if p_amount_g is null or p_amount_g<=0 then raise exception '預け入れ金額は1 G以上の整数で入力してください。'; end if;
  perform private.classroom_atm_settle_interest();
  v_account:=private.classroom_atm_require_session(p_session_token,p_lease_token);
  perform * from private.classroom_arcade_get_wallet();
  select * into v_wallet from public.classroom_arcade_wallets where user_id=v_account.user_id for update;
  if v_wallet.balance_g<p_amount_g then raise exception '手持ちGが足りません。現在の残高：% G',v_wallet.balance_g; end if;
  update public.classroom_arcade_wallets set balance_g=balance_g-p_amount_g,updated_at=clock_timestamp()
    where user_id=v_account.user_id returning * into v_wallet;
  update private.classroom_atm_accounts set bank_balance_g=bank_balance_g+p_amount_g,updated_at=clock_timestamp()
    where user_id=v_account.user_id returning * into v_account;
  insert into private.classroom_atm_ledger(user_id,entry_type,amount_g,bank_balance_after_g,wallet_balance_after_g)
    values(v_account.user_id,'deposit',p_amount_g,v_account.bank_balance_g,v_wallet.balance_g);
  return query select v_account.bank_balance_g,v_wallet.balance_g;
end;
$function$;

create or replace function private.classroom_atm_withdraw(p_amount_g integer,p_session_token uuid,p_lease_token uuid)
returns table(bank_balance_g numeric,wallet_balance_g integer)
language plpgsql security definer set search_path to ''
as $function$
declare v_account private.classroom_atm_accounts%rowtype;v_wallet public.classroom_arcade_wallets%rowtype;
begin
  if auth.uid() is null or not public.whitespace_is_verified_account() then raise exception '確認済みアカウントでログインしてください。'; end if;
  if p_amount_g is null or p_amount_g<=0 then raise exception '引き出し金額は1 G以上の整数で入力してください。'; end if;
  perform private.classroom_atm_settle_interest();
  v_account:=private.classroom_atm_require_session(p_session_token,p_lease_token);
  perform * from private.classroom_arcade_get_wallet();
  select * into v_wallet from public.classroom_arcade_wallets where user_id=v_account.user_id for update;
  if floor(v_account.bank_balance_g)<p_amount_g then raise exception 'ATM残高が足りません。現在のATM残高：% G',floor(v_account.bank_balance_g); end if;
  if v_wallet.balance_g>1000000-p_amount_g then raise exception '手持ちGの上限1,000,000 Gを超えるため引き出せません。'; end if;
  update private.classroom_atm_accounts set bank_balance_g=bank_balance_g-p_amount_g,updated_at=clock_timestamp()
    where user_id=v_account.user_id returning * into v_account;
  update public.classroom_arcade_wallets set balance_g=balance_g+p_amount_g,updated_at=clock_timestamp()
    where user_id=v_account.user_id returning * into v_wallet;
  insert into private.classroom_atm_ledger(user_id,entry_type,amount_g,bank_balance_after_g,wallet_balance_after_g)
    values(v_account.user_id,'withdrawal',p_amount_g,v_account.bank_balance_g,v_wallet.balance_g);
  return query select v_account.bank_balance_g,v_wallet.balance_g;
end;
$function$;

-- Internal workers may be executed only via their authenticated public wrappers.
revoke all on function private.classroom_atm_claim_lock(uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_heartbeat(uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_release(uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_lock_status() from public,anon,authenticated;
revoke all on function private.classroom_atm_register_pin(text,uuid,uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_login_pin(text,uuid,uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_get_state(uuid,uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_deposit(integer,uuid,uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_withdraw(integer,uuid,uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_settle_interest() from public,anon,authenticated;
revoke all on function private.classroom_atm_assert_lease(uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_require_session(uuid,uuid) from public,anon,authenticated;
grant execute on function private.classroom_atm_claim_lock(uuid) to authenticated;
grant execute on function private.classroom_atm_heartbeat(uuid) to authenticated;
grant execute on function private.classroom_atm_release(uuid) to authenticated;
grant execute on function private.classroom_atm_lock_status() to authenticated;
grant execute on function private.classroom_atm_register_pin(text,uuid,uuid) to authenticated;
grant execute on function private.classroom_atm_login_pin(text,uuid,uuid) to authenticated;
grant execute on function private.classroom_atm_get_state(uuid,uuid) to authenticated;
grant execute on function private.classroom_atm_deposit(integer,uuid,uuid) to authenticated;
grant execute on function private.classroom_atm_withdraw(integer,uuid,uuid) to authenticated;

create or replace function public.classroom_atm_claim_lock(p_lease_token uuid)
returns boolean language sql security invoker set search_path to ''
as $function$ select private.classroom_atm_claim_lock(p_lease_token) $function$;
create or replace function public.classroom_atm_heartbeat(p_lease_token uuid)
returns boolean language sql security invoker set search_path to ''
as $function$ select private.classroom_atm_heartbeat(p_lease_token) $function$;
create or replace function public.classroom_atm_release(p_lease_token uuid)
returns boolean language sql security invoker set search_path to ''
as $function$ select private.classroom_atm_release(p_lease_token) $function$;
create or replace function public.classroom_atm_lock_status()
returns boolean language sql security invoker set search_path to ''
as $function$ select private.classroom_atm_lock_status() $function$;
create or replace function public.classroom_atm_register_pin(p_pin text,p_session_token uuid,p_lease_token uuid)
returns table(success boolean,message text,bank_balance_g numeric,wallet_balance_g integer,is_developer boolean)
language sql security invoker set search_path to ''
as $function$ select * from private.classroom_atm_register_pin(p_pin,p_session_token,p_lease_token) $function$;
create or replace function public.classroom_atm_login_pin(p_pin text,p_session_token uuid,p_lease_token uuid)
returns table(success boolean,message text,bank_balance_g numeric,wallet_balance_g integer,is_developer boolean)
language sql security invoker set search_path to ''
as $function$ select * from private.classroom_atm_login_pin(p_pin,p_session_token,p_lease_token) $function$;
create or replace function public.classroom_atm_get_state(p_session_token uuid,p_lease_token uuid)
returns table(bank_balance_g numeric,wallet_balance_g integer,is_developer boolean,interest_rate_per_minute numeric)
language sql security invoker set search_path to ''
as $function$ select * from private.classroom_atm_get_state(p_session_token,p_lease_token) $function$;
create or replace function public.classroom_atm_deposit(p_amount_g integer,p_session_token uuid,p_lease_token uuid)
returns table(bank_balance_g numeric,wallet_balance_g integer)
language sql security invoker set search_path to ''
as $function$ select * from private.classroom_atm_deposit(p_amount_g,p_session_token,p_lease_token) $function$;
create or replace function public.classroom_atm_withdraw(p_amount_g integer,p_session_token uuid,p_lease_token uuid)
returns table(bank_balance_g numeric,wallet_balance_g integer)
language sql security invoker set search_path to ''
as $function$ select * from private.classroom_atm_withdraw(p_amount_g,p_session_token,p_lease_token) $function$;
do $grants$
declare r record;
begin
  for r in select p.oid::regprocedure as sig from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname like 'classroom_atm_%'
  loop
    execute 'revoke all on function '||r.sig||' from public,anon';
    execute 'grant execute on function '||r.sig||' to authenticated';
  end loop;
end
$grants$;
