-- سحب أرقام إنستغرام يومياً + تعليقات مختارة لكل حلقة.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

ALTER TABLE public.episodes
  ADD COLUMN instagram_code text UNIQUE CHECK (instagram_code ~ '^[A-Za-z0-9_-]{5,20}$'),
  ADD COLUMN instagram_shares integer CHECK (instagram_shares >= 0),
  ADD COLUMN audience_comments text[] CHECK (cardinality(audience_comments) <= 3);

-- تحديث الأرقام وحدها لا يغيّر updated_at (يُستخدم تاريخَ تعديل في خريطة الموقع).
DROP TRIGGER episodes_updated_at ON public.episodes;
CREATE TRIGGER episodes_updated_at
  BEFORE UPDATE OF slug, title, character_name, profession, neighborhood, decade, youtube_id, cover_image_url,
    gallery_urls, short_description, story, behind_the_scenes, episode_number, season, latitude, longitude,
    published, published_at, audience_comments
  ON public.episodes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- رقم التشغيل عشوائي ويُستخدم مرة واحدة: هو الإذن الوحيد لقراءة القائمة وكتابة الأرقام.
CREATE TABLE public.instagram_sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz,
  finished_at timestamptz,
  updated_count integer,
  error text
);
ALTER TABLE public.instagram_sync_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.instagram_sync_runs FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.instagram_sync_start()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _id uuid;
BEGIN
  DELETE FROM public.instagram_sync_runs WHERE created_at < now() - interval '60 days';
  INSERT INTO public.instagram_sync_runs DEFAULT VALUES RETURNING id INTO _id;
  PERFORM net.http_post(
    url := 'https://nas-irbid.com/api/instagram-sync',
    body := jsonb_build_object('id', _id),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 60000
  );
END $$;

-- زر «حدّث الآن» في لوحة التحكم
CREATE FUNCTION public.instagram_sync_request()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'editor')) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.instagram_sync_runs WHERE created_at > now() - interval '1 minute') THEN
    RETURN;
  END IF;
  PERFORM public.instagram_sync_start();
END $$;

-- آخر محاولة، وآخر نجاح
CREATE FUNCTION public.instagram_sync_status()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'editor')) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'last', (SELECT jsonb_build_object('created_at', created_at, 'finished_at', finished_at, 'updated_count', updated_count, 'error', error)
             FROM public.instagram_sync_runs ORDER BY created_at DESC LIMIT 1),
    'last_success', (SELECT max(finished_at) FROM public.instagram_sync_runs WHERE error IS NULL AND finished_at IS NOT NULL)
  );
END $$;

CREATE FUNCTION public.instagram_sync_claim(_id uuid)
RETURNS text[] LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.instagram_sync_runs SET claimed_at = now()
  WHERE id = _id AND claimed_at IS NULL AND created_at > now() - interval '10 minutes';
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN ARRAY(SELECT instagram_code FROM public.episodes WHERE instagram_code IS NOT NULL);
END $$;

-- رقم ناقص أو صفر، أو هبوط لأقل من النصف، لا يمسح الرقم المحفوظ.
CREATE FUNCTION public.instagram_sync_finish(_id uuid, _rows jsonb, _error text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _count integer;
BEGIN
  UPDATE public.instagram_sync_runs SET finished_at = now(), error = left(_error, 300)
  WHERE id = _id AND finished_at IS NULL AND claimed_at > now() - interval '10 minutes';
  IF NOT FOUND THEN RETURN NULL; END IF;

  UPDATE public.episodes e SET
    instagram_views = CASE WHEN r.views > 0 AND r.views >= coalesce(e.instagram_views, 0) / 2 THEN r.views ELSE e.instagram_views END,
    instagram_likes = CASE WHEN r.likes > 0 AND r.likes >= coalesce(e.instagram_likes, 0) / 2 THEN r.likes ELSE e.instagram_likes END,
    instagram_shares = CASE WHEN r.shares > 0 AND r.shares >= coalesce(e.instagram_shares, 0) / 2 THEN r.shares ELSE e.instagram_shares END
  FROM jsonb_to_recordset(coalesce(_rows, '[]'::jsonb)) AS r(code text, views integer, likes integer, shares integer)
  WHERE e.instagram_code = r.code;
  GET DIAGNOSTICS _count = ROW_COUNT;

  UPDATE public.instagram_sync_runs SET updated_count = _count WHERE id = _id;
  RETURN _count;
END $$;

REVOKE ALL ON FUNCTION public.instagram_sync_start() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.instagram_sync_request() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.instagram_sync_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.instagram_sync_request() TO authenticated;
GRANT EXECUTE ON FUNCTION public.instagram_sync_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.instagram_sync_claim(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.instagram_sync_finish(uuid, jsonb, text) TO anon;

-- كل يوم 04:00 بتوقيت إربد
SELECT cron.schedule('instagram-sync', '0 1 * * *', 'SELECT public.instagram_sync_start()');

-- أرقام 25-12-2026 كما تظهر على إنستغرام، وتعليقات عامة مختارة بلا أسماء.
UPDATE public.episodes e SET
  instagram_code = d.code, instagram_views = d.views, instagram_likes = d.likes, instagram_shares = d.shares,
  audience_comments = d.comments
FROM (VALUES
  ('om-mohammad-masreyya', 'DXUU2iXiH7R', 733000, 33100, 7758, ARRAY[
    'اكتر جمله صدقت فيها "عمري ما حسيت بالغربه هون" وانا فعلا عمري ما حسيت بالغربه بالاردن بس بكندا عمرو الاحساس ما فارقني',
    'أنسانة طيبة ، وبركة ،، أنا بشوفها بالسوق ، إنسانة بتاكل من عرق جبينها.']),
  ('qadri', 'DYSDD4FomT0', 467000, 23000, 7195, ARRAY[
    'لما تكون ماشي بشارع الهاشمي بعز الصيف وتميل عنده تشرب تمر هندي بتشعر بلذة المكان ونكهة اربد القديمة .. بتحس الأصالة لسا موجودة وروح الزمن الجميل حاضرة',
    'إربد بتنور بأمثالكم يا عم.. بنحبها بس نمشي فيها و نشوفكم']),
  ('saroukis-baker', 'DYKQ6FEII-H', 337000, 9856, 2796, ARRAY[
    'كل يوم يشتري بابا الخبز من عند سركيس و هلأ صرت تيتى و بعدني بحنّلو و بشتري من خبزه مع إنه بيتي بعيد كتير',
    'هذا المخبز بحمل كل ذكرياتنا كان ابوي الله يرحمه مستحيل يجيب خبز الا من مخبز سركيس']),
  ('cinema-street-hawazen', 'DZDKyhII9ci', 257000, 9027, 1328, ARRAY[
    'مدينة أحلى ما فيها انه أهلها وطن لحالهم',
    'تزداد إيمانا كل ما ترى مثل هذه الوجوه أن الحلقات لانهائية و أن إربد لها روح يراها كل من أحبها']),
  ('abushtaya', 'DbgA4bgOuXT', 254000, 4778, 226, NULL),
  ('darkal', 'DX1rf6Joxdv', 221000, 6149, 693, ARRAY[
    'شارع الهاشمي اساس اربد والمحلات الي في هاد الشارع هي اساس السوق كله في اربد',
    'شكرا للغتك العربية الصحيحة.. من القلاااائل اللي بقولوا أظفاري مش أظافري']),
  ('irbid-cultural-kiosk', 'DhQN6aUh73E', 113000, 5601, 1758, ARRAY[
    '"كشك شادي" من معالم مدينة اربد، وكل طالب يرموكي مر من هالمكان و صنع ذكريات جميلة فيه ، وجود البسطة يشجع على القراءة و يرسخ مشهد الكتب في الذاكرة',
    'كنت احوش من مصروفي عشان اشتري من عنده',
    'المكان الوحيد الي برتاح بس اجي عليه رغم اني مش قارئ شرس ولكن للمكان مريح نفسيا']),
  ('zaraini-kiosk', 'DYe4DifIRll', 109000, 5783, 1162, ARRAY[
    'تمنيت ما يخلص الفيديو وأضل أسمع حكياته',
    'يا عم انت صنعت بهذا الكشك تاريخ يُكتب عن مدينة إربد، يكفي أن النوستاليجا تتمثل أمامك عند الباب']),
  ('kamal', 'DbN_Wl8IWQA', 107000, 3175, 1015, ARRAY[
    'مقهى الكمال و صوت لعيبة الشدة و الطاولة و في كذلك مقهى الجامعة قاسمية الفوال و محلات اربد كلها بتجنن والله']),
  ('altal', 'DbyB33SuwMj', 99300, 3072, 393, ARRAY[
    'شكرا يا جميلة انك بتفرجي العالم إربد زي ما بنشوفها',
    'اربد هواها ريحتها غير فيها سكون رااااحه للناس فعلا الي بحب اربد بخاف عليها']),
  ('shabbar', 'DYmlsP6I7Wu', 41000, 1165, 116, ARRAY[
    'من أحسن الناس العم عبداللطيف. بحتل جزء كبير من ذكريات الطفولة، كونه كان جار والدي بالمحل'])
) AS d(slug, code, views, likes, shares, comments)
WHERE e.slug = d.slug;
