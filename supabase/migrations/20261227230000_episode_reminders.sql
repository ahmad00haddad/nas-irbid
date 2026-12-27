-- تذكير بالإيميل عند نزول كل حلقة جديدة.
-- الجداول بلا سياسات ولا صلاحيات: الوصول فقط عبر الدوال أدناه.
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE TABLE public.email_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND length(email) <= 254),
  -- سرّ المشترك: التأكيد والإلغاء. لا يخرج إلا داخل الرسائل.
  token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.email_subscribers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_subscribers FROM PUBLIC, anon, authenticated;

-- رقم الصف عشوائي ويُستخدم مرة واحدة: هو الإذن الوحيد الذي يحمله طلب الإرسال.
CREATE TABLE public.email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id uuid REFERENCES public.episodes(id) ON DELETE CASCADE, -- فارغ = رسالة تأكيد
  claimed_at timestamptz,
  done_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.email_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_outbox FROM PUBLIC, anon, authenticated;

CREATE TABLE public.email_deliveries (
  outbox_id uuid NOT NULL REFERENCES public.email_outbox(id) ON DELETE CASCADE,
  subscriber_id uuid NOT NULL REFERENCES public.email_subscribers(id) ON DELETE CASCADE,
  episode_id uuid REFERENCES public.episodes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (outbox_id, subscriber_id),
  -- لا تصل الشخص الواحد رسالتان عن الحلقة نفسها أبداً
  UNIQUE (episode_id, subscriber_id)
);
CREATE INDEX email_deliveries_subscriber_idx ON public.email_deliveries (subscriber_id);
CREATE INDEX email_deliveries_created_idx ON public.email_deliveries (created_at);
ALTER TABLE public.email_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_deliveries FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.email_post(_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT net.http_post(
    url := 'https://nas-irbid.com/api/email',
    body := jsonb_build_object('id', _id),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 30000
  );
$$;

-- يردّ 'ok' دائماً للعنوان الصحيح، حتى لا يُعرف من هو مشترك أصلاً. 'busy' عند ضغط غير عادي.
CREATE FUNCTION public.email_subscribe(_email text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _clean text := lower(btrim(coalesce(_email, '')));
  _sub public.email_subscribers;
  _box uuid;
BEGIN
  IF length(_clean) > 254 OR _clean !~ '^[a-z0-9._%+''-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' THEN
    RETURN 'invalid';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('email_quota'));
  DELETE FROM public.email_subscribers WHERE confirmed_at IS NULL AND created_at < now() - interval '7 days';

  SELECT * INTO _sub FROM public.email_subscribers WHERE email = _clean;
  IF _sub.confirmed_at IS NOT NULL THEN RETURN 'ok'; END IF;
  -- رسالة تأكيد واحدة كل 10 دقائق، وثلاث كحدّ أعلى للعنوان
  IF _sub.id IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.email_deliveries WHERE subscriber_id = _sub.id AND created_at > now() - interval '10 minutes')
    OR (SELECT count(*) FROM public.email_deliveries WHERE subscriber_id = _sub.id) >= 3
  ) THEN RETURN 'ok'; END IF;
  -- الخطة المجانية 100 رسالة في اليوم: 40 منها للتأكيد
  IF (SELECT count(*) FROM public.email_deliveries WHERE episode_id IS NULL AND created_at > now() - interval '1 day') >= 40
     OR (SELECT count(*) FROM public.email_deliveries WHERE created_at > now() - interval '1 day') >= 100 THEN
    RETURN 'busy';
  END IF;

  IF _sub.id IS NULL THEN
    INSERT INTO public.email_subscribers (email) VALUES (_clean) RETURNING * INTO _sub;
  END IF;
  INSERT INTO public.email_outbox DEFAULT VALUES RETURNING id INTO _box;
  INSERT INTO public.email_deliveries (outbox_id, subscriber_id) VALUES (_box, _sub.id);
  PERFORM public.email_post(_box);
  RETURN 'ok';
END $$;

CREATE FUNCTION public.email_confirm(_token uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.email_subscribers SET confirmed_at = coalesce(confirmed_at, now()) WHERE token = _token;
  RETURN FOUND;
END $$;

CREATE FUNCTION public.email_unsubscribe(_token uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.email_subscribers WHERE token = _token;
$$;

-- من أكّد اشتراكه قبل نشر الحلقة ولم تصله رسالتها بعد
CREATE FUNCTION public.email_waiting(_episode uuid)
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id FROM public.email_subscribers s
  JOIN public.episodes e ON e.id = _episode AND e.published AND e.published_at IS NOT NULL
  WHERE s.confirmed_at <= e.published_at
    AND NOT EXISTS (SELECT 1 FROM public.email_deliveries d WHERE d.episode_id = _episode AND d.subscriber_id = s.id)
  ORDER BY s.confirmed_at;
$$;

CREATE FUNCTION public.email_require_admin()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin') THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
END $$;

CREATE FUNCTION public.email_stats()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.email_require_admin();
  RETURN jsonb_build_object(
    'subscribers', (SELECT count(*) FROM public.email_subscribers WHERE confirmed_at IS NOT NULL),
    'waiting', (
      SELECT coalesce(jsonb_object_agg(e.id, w.n), '{}'::jsonb)
      FROM public.episodes e
      CROSS JOIN LATERAL (SELECT count(*) AS n FROM public.email_waiting(e.id)) w
      WHERE e.published AND w.n > 0
    )
  );
END $$;

-- يرسل لدفعة واحدة ويردّ عددها. الباقي بكبسة ثانية في اليوم التالي.
CREATE FUNCTION public.email_send_episode(_episode uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _box uuid; _room integer; _n integer;
BEGIN
  PERFORM public.email_require_admin();
  PERFORM pg_advisory_xact_lock(hashtext('email_quota'));
  -- دفعة لم يستلمها الموقع خلال 15 دقيقة لم تُرسل: تعود للانتظار
  DELETE FROM public.email_outbox
  WHERE episode_id = _episode AND claimed_at IS NULL AND created_at < now() - interval '15 minutes';
  -- نترك 10 رسائل من حصة اليوم للتأكيد
  SELECT 90 - count(*) INTO _room FROM public.email_deliveries WHERE created_at > now() - interval '1 day';
  IF _room <= 0 THEN RETURN 0; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.email_waiting(_episode)) THEN RETURN 0; END IF;

  INSERT INTO public.email_outbox (episode_id) VALUES (_episode) RETURNING id INTO _box;
  INSERT INTO public.email_deliveries (outbox_id, subscriber_id, episode_id)
  SELECT _box, w, _episode FROM public.email_waiting(_episode) w LIMIT _room;
  GET DIAGNOSTICS _n = ROW_COUNT;
  PERFORM public.email_post(_box);
  RETURN _n;
END $$;

-- يسلّم الدفعة للموقع مرة واحدة فقط.
CREATE FUNCTION public.email_claim(_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _box public.email_outbox;
BEGIN
  UPDATE public.email_outbox SET claimed_at = now()
  WHERE id = _id AND claimed_at IS NULL AND created_at > now() - interval '15 minutes'
  RETURNING * INTO _box;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'episode', (
      SELECT jsonb_build_object('title', e.title, 'slug', e.slug, 'description', e.short_description, 'cover', e.cover_image_url)
      FROM public.episodes e WHERE e.id = _box.episode_id AND e.published
    ),
    'confirm', _box.episode_id IS NULL,
    'targets', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('email', s.email, 'token', s.token)), '[]'::jsonb)
      FROM public.email_deliveries d JOIN public.email_subscribers s ON s.id = d.subscriber_id
      WHERE d.outbox_id = _id
    )
  );
END $$;

-- نتيجة الإرسال. الفشل المؤكد يعيد الدفعة للانتظار.
CREATE FUNCTION public.email_result(_id uuid, _ok boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF _ok THEN
    UPDATE public.email_outbox SET done_at = now() WHERE id = _id AND claimed_at IS NOT NULL;
  ELSE
    DELETE FROM public.email_outbox WHERE id = _id AND claimed_at > now() - interval '15 minutes' AND done_at IS NULL;
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.email_post(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.email_waiting(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.email_require_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.email_stats() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.email_send_episode(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.email_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.email_send_episode(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.email_subscribe(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_confirm(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_unsubscribe(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_claim(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.email_result(uuid, boolean) TO anon;
