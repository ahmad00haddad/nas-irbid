-- الاشتراك فوري بلا خطوة تأكيد: رسالة ترحيب فيها رابط إلغاء بدل رسالة التأكيد.
-- confirmed_at = وقت الاشتراك. email_confirm يبقى حتى لا تنكسر روابط الرسائل القديمة.
UPDATE public.email_subscribers SET confirmed_at = now() WHERE confirmed_at IS NULL;

-- يردّ 'ok' دائماً للعنوان الصحيح، حتى لا يُعرف من هو مشترك أصلاً. 'busy' عند ضغط غير عادي.
CREATE OR REPLACE FUNCTION public.email_subscribe(_email text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _clean text := lower(btrim(coalesce(_email, '')));
  _sub uuid;
  _box uuid;
BEGIN
  IF length(_clean) > 254 OR _clean !~ '^[a-z0-9._%+''-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' THEN
    RETURN 'invalid';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('email_quota'));
  IF EXISTS (SELECT 1 FROM public.email_subscribers WHERE email = _clean) THEN RETURN 'ok'; END IF;
  -- الخطة المجانية 100 رسالة في اليوم: 40 منها للترحيب
  IF (SELECT count(*) FROM public.email_deliveries WHERE episode_id IS NULL AND created_at > now() - interval '1 day') >= 40
     OR (SELECT count(*) FROM public.email_deliveries WHERE created_at > now() - interval '1 day') >= 100 THEN
    RETURN 'busy';
  END IF;

  INSERT INTO public.email_subscribers (email, confirmed_at) VALUES (_clean, now()) RETURNING id INTO _sub;
  INSERT INTO public.email_outbox DEFAULT VALUES RETURNING id INTO _box;
  INSERT INTO public.email_deliveries (outbox_id, subscriber_id) VALUES (_box, _sub);
  PERFORM public.email_post(_box);
  RETURN 'ok';
END $$;

-- يسلّم الدفعة للموقع مرة واحدة فقط. confirm = رسالة الترحيب، ومعها آخر حلقة منشورة.
CREATE OR REPLACE FUNCTION public.email_claim(_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _box public.email_outbox;
BEGIN
  UPDATE public.email_outbox SET claimed_at = now()
  WHERE id = _id AND claimed_at IS NULL AND created_at > now() - interval '15 minutes'
  RETURNING * INTO _box;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'confirm', _box.episode_id IS NULL,
    'episode', (
      SELECT jsonb_build_object('title', e.title, 'slug', e.slug, 'description', e.short_description, 'cover', e.cover_image_url)
      FROM public.episodes e
      WHERE e.published AND (e.id = _box.episode_id OR _box.episode_id IS NULL)
      ORDER BY e.published_at DESC NULLS LAST LIMIT 1
    ),
    'targets', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('email', s.email, 'token', s.token)), '[]'::jsonb)
      FROM public.email_deliveries d JOIN public.email_subscribers s ON s.id = d.subscriber_id
      WHERE d.outbox_id = _id
    )
  );
END $$;
