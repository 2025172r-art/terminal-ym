-- Prevent anonymous/auth-unverified sessions from triggering ATM interest settlement
-- before the PIN and ATM lease are verified.
create or replace function private.classroom_atm_register_pin(p_pin text,p_session_token uuid,p_lease_token uuid)
returns table(success boolean,message text,bank_balance_g numeric,wallet_balance_g integer,is_developer boolean)
language plpgsql security definer set search_path to ''
as $function$
declare v_user uuid;v_developer boolean;v_balance integer;v_bank numeric(30,9);
begin
  if auth.uid() is null or not public.whitespace_is_verified_account() then
    raise exception '確認済みアカウントでログインしてください。';
  end if;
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
  if auth.uid() is null or not public.whitespace_is_verified_account() then
    raise exception '確認済みアカウントでログインしてください。';
  end if;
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

create or replace function private.classroom_atm_lock_status()
returns boolean language plpgsql security definer set search_path to ''
as $function$
begin
  if auth.uid() is null or not public.whitespace_is_verified_account() then
    raise exception '確認済みアカウントでログインしてください。';
  end if;
  return coalesce((select expires_at<=clock_timestamp() from private.classroom_atm_lock where id=1),true);
end;
$function$;

revoke all on function private.classroom_atm_register_pin(text,uuid,uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_login_pin(text,uuid,uuid) from public,anon,authenticated;
revoke all on function private.classroom_atm_lock_status() from public,anon,authenticated;
grant execute on function private.classroom_atm_register_pin(text,uuid,uuid) to authenticated;
grant execute on function private.classroom_atm_login_pin(text,uuid,uuid) to authenticated;
grant execute on function private.classroom_atm_lock_status() to authenticated;