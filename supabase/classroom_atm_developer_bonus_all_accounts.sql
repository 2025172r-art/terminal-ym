-- Developer bonus includes the interest on every ATM account balance.
-- Each user's own interest remains credited in full; this is an additional
-- credit to developer accounts and does not debit any other player's deposit.
create or replace function private.classroom_atm_settle_interest()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_now timestamptz := clock_timestamp();
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('classroom-atm-interest-settlement-v1',82014)
  );
  with account_interest as (
    select a.user_id,
      pg_catalog.round(a.bank_balance_g*0.001::numeric
        * greatest(extract(epoch from(v_now-a.interest_updated_at)),0)::numeric/60,9) own_interest
    from private.classroom_atm_accounts a
  ),
  developer_extra as (
    select d.user_id developer_id,
      pg_catalog.round(coalesce(sum(pg_catalog.round(
        p.bank_balance_g*0.001::numeric
        * greatest(extract(epoch from(v_now-greatest(p.interest_updated_at,d.developer_bonus_updated_at))),0)::numeric/60,
        9
      )),0),9) extra_interest
    from private.classroom_atm_accounts d
    join private.classroom_atm_accounts p on true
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
revoke all on function private.classroom_atm_settle_interest() from public,anon,authenticated;