alter table public.episodes
  add column if not exists facebook_views integer,
  add column if not exists facebook_likes integer,
  add column if not exists facebook_shares integer;
