-- أُلغي السحب اليومي عبر Meta: الأرقام تُحدَّث مرة في الشهر من روابط الريلز (episodes.instagram_code).
SELECT cron.unschedule('instagram-sync');
DROP FUNCTION public.instagram_sync_finish(uuid, jsonb, text);
DROP FUNCTION public.instagram_sync_claim(uuid);
DROP FUNCTION public.instagram_sync_status();
DROP FUNCTION public.instagram_sync_request();
DROP FUNCTION public.instagram_sync_start();
DROP TABLE public.instagram_sync_runs;
