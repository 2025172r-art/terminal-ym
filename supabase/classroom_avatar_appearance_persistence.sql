-- Preserve every supported avatar appearance field in the authoritative Supabase row.
-- Existing authentication, verified-account, inventory, ownership and layering checks remain intact.
create or replace function private.classroom_avatar_save(p_equipped_items jsonb, p_appearance jsonb)
returns table(equipped_items jsonb, appearance jsonb, updated_at timestamp with time zone)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user uuid := (select auth.uid());
  v_height numeric;
  v_leg numeric;
  v_body_width numeric;
  v_head_width numeric;
  v_head_height numeric;
  v_build text;
  v_head text;
  v_skin text;
begin
  if v_user is null or not public.whitespace_is_verified_account() then
    raise exception '確認済みアカウントでログインしてください。';
  end if;
  if jsonb_typeof(p_equipped_items) <> 'array'
     or jsonb_array_length(p_equipped_items) > 40 then
    raise exception '着用アイテムの形式が正しくありません。';
  end if;
  if jsonb_typeof(p_appearance) <> 'object' then
    raise exception '外見設定が正しくありません。';
  end if;

  v_height := coalesce((p_appearance->>'height')::numeric,1);
  v_leg := coalesce((p_appearance->>'legLength')::numeric,1);
  v_body_width := coalesce((p_appearance->>'bodyWidth')::numeric,1);
  v_head_width := coalesce((p_appearance->>'headWidth')::numeric,1);
  v_head_height := coalesce((p_appearance->>'headHeight')::numeric,1);
  v_build := coalesce(p_appearance->>'build','standard');
  v_head := coalesce(p_appearance->>'headShape','round');
  v_skin := coalesce(p_appearance->>'skin','tone_3');

  if v_height < 0.85 or v_height > 1.15
     or v_leg < 0.85 or v_leg > 1.15 then
    raise exception '身長・脚の比率は範囲内で設定してください。';
  end if;
  if v_body_width < 0.88 or v_body_width > 1.14
     or v_head_width < 0.90 or v_head_width > 1.12
     or v_head_height < 0.90 or v_head_height > 1.12 then
    raise exception '体型・頭部の幅と高さは範囲内で設定してください。';
  end if;
  if v_build not in ('compact','standard','broad')
     or v_head not in ('round','oval','angular')
     or v_skin not in ('tone_1','tone_2','tone_3','tone_4','tone_5','tone_6') then
    raise exception '外見設定に使用できない値があります。';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_equipped_items) e
    left join public.classroom_cosmetic_catalog c
      on c.item_code = e->>'item_code'
    where c.item_code is null
       or not exists (
         select 1
         from public.classroom_cosmetic_inventory i
         where i.user_id=v_user and i.item_code=c.item_code
       )
  ) then
    raise exception '未購入の商品は着用できません。';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_equipped_items) e
    group by e->>'item_code'
    having count(*) > 1
  ) then
    raise exception '同じ商品を重複して着用できません。';
  end if;

  if exists (
    select c.slot_key
    from jsonb_array_elements(p_equipped_items) e
    join public.classroom_cosmetic_catalog c
      on c.item_code = e->>'item_code'
    group by c.slot_key
    having count(*) > 1
       and (count(*) > 2 or not bool_and(c.is_layerable))
  ) then
    raise exception '同じ部位の商品は重ね着対応品（◎）のみ2点まで着用できます。';
  end if;

  insert into public.classroom_avatar_customizations(
    user_id,equipped_items,appearance,updated_at
  )
  values(
    v_user,p_equipped_items,
    jsonb_build_object(
      'height',v_height,
      'legLength',v_leg,
      'bodyWidth',v_body_width,
      'build',v_build,
      'headShape',v_head,
      'headWidth',v_head_width,
      'headHeight',v_head_height,
      'skin',v_skin
    ),
    now()
  )
  on conflict(user_id) do update
    set equipped_items=excluded.equipped_items,
        appearance=excluded.appearance,
        updated_at=now();

  return query
  select a.equipped_items,a.appearance,a.updated_at
  from public.classroom_avatar_customizations a
  where a.user_id=v_user;
end;
$function$;
