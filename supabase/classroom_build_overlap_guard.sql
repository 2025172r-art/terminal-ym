-- CLASSROOM / ２年B組（2026年度）
-- Server-side final overlap guard for persisted build-mode objects.
-- Requires the base classroom_world_objects table, room/surface columns,
-- and the classroom_world_objects admin-only RLS policies.

create or replace function public.classroom_obb_overlaps(
  ax double precision, az double precision, a_angle double precision,
  a_width double precision, a_depth double precision,
  bx double precision, bz double precision, b_angle double precision,
  b_width double precision, b_depth double precision,
  pad double precision default 0.015
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  i integer;
  axis_x double precision;
  axis_z double precision;
  a_ux double precision := cos(a_angle);
  a_uz double precision := -sin(a_angle);
  a_vx double precision := sin(a_angle);
  a_vz double precision := cos(a_angle);
  b_ux double precision := cos(b_angle);
  b_uz double precision := -sin(b_angle);
  b_vx double precision := sin(b_angle);
  b_vz double precision := cos(b_angle);
  distance_on_axis double precision;
  ra double precision;
  rb double precision;
begin
  for i in 1..4 loop
    if i = 1 then axis_x := a_ux; axis_z := a_uz;
    elsif i = 2 then axis_x := a_vx; axis_z := a_vz;
    elsif i = 3 then axis_x := b_ux; axis_z := b_uz;
    else axis_x := b_vx; axis_z := b_vz;
    end if;

    distance_on_axis := abs((bx-ax)*axis_x + (bz-az)*axis_z);
    ra := (a_width/2) * abs(a_ux*axis_x + a_uz*axis_z)
        + (a_depth/2) * abs(a_vx*axis_x + a_vz*axis_z);
    rb := (b_width/2) * abs(b_ux*axis_x + b_uz*axis_z)
        + (b_depth/2) * abs(b_vx*axis_x + b_vz*axis_z);

    if distance_on_axis >= ra + rb + coalesce(pad, 0) then
      return false;
    end if;
  end loop;
  return true;
end;
$$;
revoke all on function public.classroom_obb_overlaps(double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision) from public, anon;
grant execute on function public.classroom_obb_overlaps(double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision,double precision) to authenticated;

create or replace function public.classroom_guard_world_object_overlap()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_aw double precision;
  v_ad double precision;
  v_bw double precision;
  v_bd double precision;
  v_other public.classroom_world_objects%rowtype;
  v_desk_x double precision;
  v_desk_z double precision;
  v_desk_angle double precision;
  v_desk_w double precision;
  v_desk_d double precision;
  v_relative_angle double precision;
  v_half_x double precision;
  v_half_z double precision;
  v_dx double precision;
  v_dz double precision;
  v_local_x double precision;
  v_local_z double precision;
begin
  if new.hidden then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.room_id, 86036));

  if new.object_type = 'chair' and new.object_key like 'builtin:cinema-%' then
    v_aw := 1.58; v_ad := 1.38;
  elsif new.object_type = 'plant' and new.object_key like 'builtin:plant:terminal:%' then
    v_aw := 2.05; v_ad := 1.72;
  elsif new.object_type = 'desk' and new.object_key like 'builtin:desk:game1:%' then
    v_aw := 2.52; v_ad := 1.32;
  else
    case new.object_type
      when 'chair' then v_aw := 1.05; v_ad := 1.02;
      when 'sofa' then v_aw := 4.05; v_ad := 1.42;
      when 'desk' then v_aw := 3.10; v_ad := 1.60;
      when 'tv' then v_aw := 2.42; v_ad := 0.92;
      when 'pc' then v_aw := 1.68; v_ad := 0.94;
      when 'plant' then v_aw := 1.72; v_ad := 1.45;
      else v_aw := 1.08; v_ad := 1.08;
    end case;
  end if;
  v_aw := v_aw * new.scale;
  v_ad := v_ad * new.scale;

  if new.placement_surface = 'desk' then
    if new.support_object_key is null then raise exception '机上の家具には設置先の机が必要です。'; end if;
    if new.support_object_key like 'builtin:desk:terminal:%' then
      v_desk_w := 3.0; v_desk_d := 1.5; v_desk_angle := 0;
      case split_part(new.support_object_key, ':', 4)
        when '1' then v_desk_x := -12; v_desk_z := 1.1;
        when '2' then v_desk_x := 0; v_desk_z := 3.4;
        when '3' then v_desk_x := 12; v_desk_z := 1.1;
        else raise exception '指定されたターミナルの机がありません。';
      end case;
    elsif new.support_object_key like 'builtin:desk:game1:%' then
      v_desk_w := 2.45; v_desk_d := 1.25; v_desk_angle := 0;
      case split_part(new.support_object_key, ':', 4)
        when '1' then v_desk_x := -23.2; v_desk_z := -23.4;
        when '2' then v_desk_x := -18; v_desk_z := -23.4;
        when '3' then v_desk_x := -12.8; v_desk_z := -23.4;
        when '4' then v_desk_x := -23.2; v_desk_z := -32.4;
        when '5' then v_desk_x := -18; v_desk_z := -32.4;
        when '6' then v_desk_x := -12.8; v_desk_z := -32.4;
        else raise exception '指定されたYMcfaftの机がありません。';
      end case;
    else
      select x, z, rotation_y, 2.6 * scale, 1.35 * scale
        into v_desk_x, v_desk_z, v_desk_angle, v_desk_w, v_desk_d
      from public.classroom_world_objects
      where object_key = new.support_object_key and object_type = 'desk'
        and room_id = new.room_id and hidden = false;
      if not found then raise exception '設置先の机が見つかりません。'; end if;
    end if;
    v_relative_angle := new.rotation_y - v_desk_angle;
    v_half_x := (v_aw*abs(cos(v_relative_angle)) + v_ad*abs(sin(v_relative_angle))) / 2 + 0.035;
    v_half_z := (v_aw*abs(sin(v_relative_angle)) + v_ad*abs(cos(v_relative_angle))) / 2 + 0.035;
    v_dx := new.x - v_desk_x; v_dz := new.z - v_desk_z;
    v_local_x := cos(v_desk_angle)*v_dx - sin(v_desk_angle)*v_dz;
    v_local_z := sin(v_desk_angle)*v_dx + cos(v_desk_angle)*v_dz;
    if abs(v_local_x) + v_half_x > v_desk_w/2 or abs(v_local_z) + v_half_z > v_desk_d/2 then
      raise exception '家具が机の天板からはみ出しています。';
    end if;
  end if;

  for v_other in
    select * from public.classroom_world_objects
    where room_id = new.room_id and hidden = false and object_key <> new.object_key
      and ((new.placement_surface = 'floor' and placement_surface = 'floor')
        or (new.placement_surface = 'desk' and placement_surface = 'desk' and support_object_key = new.support_object_key))
  loop
    if v_other.object_type = 'chair' and v_other.object_key like 'builtin:cinema-%' then
      v_bw := 1.58; v_bd := 1.38;
    elsif v_other.object_type = 'plant' and v_other.object_key like 'builtin:plant:terminal:%' then
      v_bw := 2.05; v_bd := 1.72;
    elsif v_other.object_type = 'desk' and v_other.object_key like 'builtin:desk:game1:%' then
      v_bw := 2.52; v_bd := 1.32;
    else
      case v_other.object_type
        when 'chair' then v_bw := 1.05; v_bd := 1.02;
        when 'sofa' then v_bw := 4.05; v_bd := 1.42;
        when 'desk' then v_bw := 3.10; v_bd := 1.60;
        when 'tv' then v_bw := 2.42; v_bd := 0.92;
        when 'pc' then v_bw := 1.68; v_bd := 0.94;
        when 'plant' then v_bw := 1.72; v_bd := 1.45;
        else v_bw := 1.08; v_bd := 1.08;
      end case;
    end if;
    v_bw := v_bw * v_other.scale; v_bd := v_bd * v_other.scale;
    if public.classroom_obb_overlaps(new.x,new.z,new.rotation_y,v_aw,v_ad,
      v_other.x,v_other.z,v_other.rotation_y,v_bw,v_bd,0.015) then
      raise exception '家具が既存の家具と重なっています。別の位置を選んでください。';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.classroom_guard_world_object_overlap() from public, anon;
grant execute on function public.classroom_guard_world_object_overlap() to authenticated;

drop trigger if exists classroom_world_object_overlap_guard on public.classroom_world_objects;
create trigger classroom_world_object_overlap_guard
before insert or update of room_id, object_type, x, z, rotation_y, scale,
  placement_surface, support_object_key, hidden
on public.classroom_world_objects
for each row execute function public.classroom_guard_world_object_overlap();