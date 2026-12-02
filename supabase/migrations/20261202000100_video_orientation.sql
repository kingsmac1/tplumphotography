-- Portrait (vertical, e.g. YouTube Shorts) films play in a tall 9:16 frame (up to about 70% of the screen height)
-- instead of 16:9. Set in Dashboard → Videos; a /shorts/ link is marked portrait automatically.
alter table public.videos add column if not exists orientation text not null default 'landscape';
alter table public.videos drop constraint if exists videos_orientation_check;
alter table public.videos add constraint videos_orientation_check check (orientation in ('landscape', 'portrait'));
update public.videos set orientation = 'portrait' where url ~* '/shorts/' and orientation = 'landscape';
