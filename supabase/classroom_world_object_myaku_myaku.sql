-- Allow the ミャクミャク and 雛人形 buildables to be saved. Applied 2027-01-01.
-- Only widens the allowed list; existing rows are not touched.
begin;
alter table public.classroom_world_objects drop constraint classroom_world_objects_object_type_check;
alter table public.classroom_world_objects add constraint classroom_world_objects_object_type_check check (object_type = any (array[
  'chair','gaming-chair','lounge-chair','sofa','desk','gaming-desk','round-table','conference-table','counter','tv','pc','atm',
  'plant','floor-lamp','bookshelf','speaker','decoration','square-table','arcade-table','arcade-chair','wall-shelf',
  'terminal-transfer-door','arcade-gold-column','arcade-gold-decorative-floor','chandelier','houseplant-2','houseplant-3',
  'terminal-clock','arcade-clock','tanuki-ornament','black-dragon-ornament','gold-dragon','gold-elephant-ornament',
  'daruma-ornament','gold-daruma-ornament','kitten-ornament','munch-scream','mona-lisa','kokeshi','shisa','maneki-neko',
  'moai','santa-decoration','okayama-castle','tokyo-tower','statue-of-liberty','nara-daibutsu','kibori-kuma','thinker',
  'sphinx','snowman','myaku-myaku','hina-dolls'
]::text[]));
commit;
