-- يسمح للزوار بقراءة تشويقة «الحلقة القادمة» (نسخة من العنوان والغلاف والنص فقط، وليس المسودّة نفسها)
ALTER POLICY "Public can read public site settings"
ON public.site_settings
USING (key IN ('hero_title','hero_subtitle','about_tagline','facebook_url','whatsapp_url','youtube_url','instagram_handle','next_episode'));
