-- CLASSROOM / ２年B組（2026年度）
-- Floor / desk-top placement metadata and allowed desk-mounted object types.
-- Already applied to the connected Supabase project; run only on a different
-- project after the base classroom_world_objects table and RLS are installed.

alter table public.classroom_world_objects
  add column if not exists placement_surface text not null default 'floor',
  add column if not exists support_object_key text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.classroom_world_objects'::regclass
      and conname = 'classroom_world_objects_placement_surface_check'
  ) then
    alter table public.classroom_world_objects
      add constraint classroom_world_objects_placement_surface_check
      check (
        (placement_surface = 'floor' and support_object_key is null)
        or (placement_surface = 'desk' and support_object_key is not null)
      );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.classroom_world_objects'::regclass
      and conname = 'classroom_world_objects_desk_item_type_check'
  ) then
    alter table public.classroom_world_objects
      add constraint classroom_world_objects_desk_item_type_check
      check (placement_surface <> 'desk' or object_type in ('pc','tv','plant','decoration'));
  end if;
end $$;

create index if not exists classroom_world_objects_support_idx
  on public.classroom_world_objects(room_id, support_object_key)
  where placement_surface = 'desk';