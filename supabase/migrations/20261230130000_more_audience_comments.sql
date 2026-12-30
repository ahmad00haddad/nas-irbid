alter table public.episodes drop constraint if exists episodes_audience_comments_check;
alter table public.episodes add constraint episodes_audience_comments_check check (cardinality(audience_comments) <= 12);
