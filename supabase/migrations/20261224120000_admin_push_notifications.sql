-- إشعارات الهاتف لفريق الإدارة عند وصول سؤال أو اقتراح أو رسالة.
-- الجدولان بلا سياسات ولا صلاحيات: الوصول فقط عبر الدوال أدناه.
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE TABLE public.push_subscriptions (
  endpoint text PRIMARY KEY CHECK (endpoint LIKE 'https://%' AND length(endpoint) <= 2000),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  p256dh text NOT NULL CHECK (length(p256dh) BETWEEN 80 AND 100),
  auth text NOT NULL CHECK (length(auth) BETWEEN 16 AND 40),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX push_subscriptions_user_id_idx ON public.push_subscriptions (user_id);
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_subscriptions FROM PUBLIC, anon, authenticated;

-- رقم الصف عشوائي ويُستخدم مرة واحدة: هو الإذن الوحيد الذي يحمله طلب الإرسال.
CREATE TABLE public.push_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  url text NOT NULL,
  only_user uuid,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.push_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_outbox FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.push_enqueue(_title text, _body text, _url text, _only_user uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _id uuid;
BEGIN
  DELETE FROM public.push_outbox WHERE created_at < now() - interval '1 day';
  IF NOT EXISTS (SELECT 1 FROM public.push_subscriptions) THEN RETURN; END IF;
  INSERT INTO public.push_outbox (title, body, url, only_user)
  VALUES (_title, left(_body, 160), _url, _only_user) RETURNING id INTO _id;
  PERFORM net.http_post(
    url := 'https://nas-irbid.com/api/push',
    body := jsonb_build_object('id', _id),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 15000
  );
END $$;

CREATE FUNCTION public.push_on_new_row()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_TABLE_NAME = 'questions' THEN
    PERFORM public.push_enqueue('سؤال جديد' || coalesce(' لـ ' || left(NEW.target_character, 60), ''), NEW.question_text, '/admin/questions');
  ELSIF TG_TABLE_NAME = 'guest_suggestions' THEN
    PERFORM public.push_enqueue('اقتراح حكاية جديد', NEW.candidate_name || coalesce(' · من ' || NEW.submitter_name, ''), '/admin/suggestions');
  ELSE
    PERFORM public.push_enqueue('رسالة جديدة', NEW.name || coalesce(': ' || NEW.subject, ''), '/admin/messages');
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- فشل الإشعار لا يمنع أبداً حفظ رسالة الزائر
  RAISE WARNING 'push failed: %', SQLERRM;
  RETURN NEW;
END $$;

CREATE TRIGGER push_new_question AFTER INSERT ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.push_on_new_row();
CREATE TRIGGER push_new_suggestion AFTER INSERT ON public.guest_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.push_on_new_row();
CREATE TRIGGER push_new_message AFTER INSERT ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.push_on_new_row();

-- يسلّم الإشعار وأجهزته مرة واحدة، ولمن ما زال مسؤولاً أو محرراً فقط.
CREATE FUNCTION public.push_claim(_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _item public.push_outbox;
BEGIN
  UPDATE public.push_outbox SET claimed_at = now()
  WHERE id = _id AND claimed_at IS NULL AND created_at > now() - interval '10 minutes'
  RETURNING * INTO _item;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'title', _item.title, 'body', _item.body, 'url', _item.url,
    'targets', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::jsonb)
      FROM public.push_subscriptions s
      WHERE (_item.only_user IS NULL OR s.user_id = _item.only_user)
        AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = s.user_id AND r.role IN ('admin', 'editor'))
    )
  );
END $$;

CREATE FUNCTION public.push_gone(_id uuid, _endpoint text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.push_subscriptions
  WHERE endpoint = _endpoint
    AND EXISTS (SELECT 1 FROM public.push_outbox WHERE id = _id AND claimed_at > now() - interval '10 minutes');
$$;

CREATE FUNCTION public.push_subscribe(_endpoint text, _p256dh text, _auth text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'editor')) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.push_subscriptions (endpoint, user_id, p256dh, auth)
  VALUES (_endpoint, auth.uid(), _p256dh, _auth)
  ON CONFLICT (endpoint) DO UPDATE
    SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
END $$;

CREATE FUNCTION public.push_unsubscribe(_endpoint text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.push_subscriptions WHERE endpoint = _endpoint AND user_id = auth.uid();
$$;

CREATE FUNCTION public.push_test()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.push_subscriptions WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'no device';
  END IF;
  PERFORM public.push_enqueue('ناس إربد', 'الإشعارات شغّالة على هذا الهاتف.', '/admin', auth.uid());
END $$;

REVOKE ALL ON FUNCTION public.push_enqueue(text, text, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.push_on_new_row() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.push_subscribe(text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.push_unsubscribe(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.push_test() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.push_subscribe(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.push_unsubscribe(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.push_test() TO authenticated;
GRANT EXECUTE ON FUNCTION public.push_claim(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.push_gone(uuid, text) TO anon;
