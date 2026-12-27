import { GuestNoon } from "@/components/site/Brand";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowRight, Send, Link2, MessageCircle, Check } from "lucide-react";
import { AskIcon, DateIcon, GuestIcon, PlaceIcon, ShareIcon } from "@/components/site/icons";
import { Button } from "@/components/ui/button";
import { PublicEpisodeCard, type PublicEpisode } from "@/components/site/PublicEpisodeCard";
import { RemindMe } from "@/components/site/RemindMe";
import { NextEpisodeCard } from "@/components/site/NextEpisodeCard";
import { useNextEpisodes } from "@/lib/next-episode";
import { ReadingProgressBar } from "@/components/ui/reading-progress";
import { TextReveal } from "@/components/ui/text-reveal";
import { FadeIn } from "@/components/ui/fade-in";
import { ErrorState } from "@/components/ui/error-state";
import { InstallCard } from "@/components/site/Install";
import { findTopic } from "@/lib/seo-topics";
import { guestQuotes } from "@/lib/guest-quotes";
import { episodeSubtitles } from "@/lib/episode-subtitles";
import { videoMeta, isoDuration } from "@/lib/video-meta";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { MobileFold, MobileReadMore, SWIPE_ITEM, SWIPE_ROW } from "@/components/ui/mobile-fold";

export const Route = createFileRoute("/episodes_/$slug")({
  component: EpisodeDetail,
  head: ({ loaderData }) => {
    const ep = loaderData as any;
    if (!ep) return { meta: [{ title: "حلقة · ناس إربد" }] };
    const ogImage =
      ep.cover_image_url ??
      (ep.youtube_id ? `https://img.youtube.com/vi/${ep.youtube_id}/maxresdefault.jpg` : null);
    const topic = findTopic(ep.youtube_id);
    const video = ep.youtube_id ? videoMeta[ep.youtube_id] : undefined;
    const pageTitle = topic ? topic.title : ep.title;
    const pageDesc = topic?.summary ?? ep.short_description ?? ep.title;
    const meta: Array<{ title?: string; name?: string; property?: string; content?: string }> = [
      { title: `${pageTitle} · ناس إربد` },
      { name: "description", content: pageDesc },
      ...(topic ? [{ name: "keywords", content: topic.keywords.join("، ") }] : []),
      { property: "og:title", content: pageTitle },
      { property: "og:description", content: pageDesc },
      { property: "og:url", content: `https://nas-irbid.com/episodes/${ep.slug}` },
      { property: "og:type", content: "article" },
    ];
    if (ogImage) {
      meta.push({ property: "og:image", content: ogImage }, { name: "twitter:image", content: ogImage });
    }
    meta.push({ name: "twitter:title", content: pageTitle }, { name: "twitter:description", content: pageDesc });
    return {
      meta,
      links: [{ rel: "canonical", href: `https://nas-irbid.com/episodes/${ep.slug}` }],
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "VideoObject",
              "@id": `https://nas-irbid.com/episodes/${ep.slug}#video`,
              name: pageTitle,
              description: pageDesc,
              inLanguage: "ar",
              keywords: topic?.keywords.join(", "),
              about: topic?.keywords.map((k) => ({ "@type": "Thing", name: k })),
              contentLocation: { "@type": "City", name: "إربد" },
              thumbnailUrl: ogImage ? [ogImage] : undefined,
              uploadDate: video?.uploaded ?? ep.published_at ?? ep.created_at,
              duration: video ? isoDuration(video.seconds) : undefined,
              embedUrl: ep.youtube_id ? `https://www.youtube.com/embed/${ep.youtube_id}` : undefined,
              sameAs: ep.youtube_id ? `https://www.youtube.com/watch?v=${ep.youtube_id}` : undefined,
            },
            {
              "@type": "TVEpisode",
              name: pageTitle,
              url: `https://nas-irbid.com/episodes/${ep.slug}`,
              inLanguage: "ar",
              partOfSeries: { "@id": "https://nas-irbid.com/#series" },
              video: { "@id": `https://nas-irbid.com/episodes/${ep.slug}#video` },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "ناس إربد", item: "https://nas-irbid.com/" },
                { "@type": "ListItem", position: 2, name: "الحلقات", item: "https://nas-irbid.com/episodes" },
                { "@type": "ListItem", position: 3, name: pageTitle },
              ],
            },
          ],
        }),
      }],
    };
  },
  loader: async ({ params }) => {
    const { data, error } = await supabase
      .from("episodes").select("*")
      .eq("slug", params.slug).eq("published", true).maybeSingle();
    if (error) throw error;
    if (!data) throw notFound();
    return data;
  },
  notFoundComponent: () => (
    <div className="container mx-auto px-6 py-20">
      <ErrorState
        title="الحلقة غير موجودة"
        description="يبدو أن هذه الحلقة تم حذفها أو أن الرابط غير صحيح."
        variant="notfound"
        backTo={{ to: "/episodes", label: "العودة للأرشيف" }}
      />
    </div>
  ),
  errorComponent: () => (
    <div className="container mx-auto px-6 py-20">
      <ErrorState
        title="تعذّر تحميل الحلقة"
        description="حدث خطأ غير متوقع أثناء تحميل البيانات."
        variant="generic"
        action={{ label: "إعادة المحاولة", onClick: () => window.location.reload() }}
      />
    </div>
  ),
});

function EpisodeDetail() {
  const ep = Route.useLoaderData() as unknown as PublicEpisode & Record<string, any>;
  const topic = findTopic(ep.youtube_id);
  const next = useNextEpisodes().find((n) => n.id !== ep.id);
  const { data: related = [] } = useQuery({
    queryKey: ["related-episodes", ep.id, ep.neighborhood],
    queryFn: async () => {
      let request = supabase.from("episodes").select("*").eq("published", true).neq("id", ep.id).limit(3);
      if (ep.neighborhood) request = request.eq("neighborhood", ep.neighborhood);
      const { data, error } = await request;
      if (error) throw error;
      if (data.length >= 3 || !ep.neighborhood) return data;
      // نفس الحي أولاً، ثم نكمّل الصف إلى ثلاث حلقات
      const rest = await supabase.from("episodes").select("*").eq("published", true).neq("id", ep.id).order("episode_number", { ascending: false }).limit(6);
      if (rest.error) throw rest.error;
      return [...data, ...rest.data.filter((e) => !data.some((d) => d.id === e.id))].slice(0, 3);
    },
  });

  return (
    <article>
      <ReadingProgressBar />
      {/* Hero */}
      <div className="container mx-auto px-6 pt-10 pb-6">
        <Link to="/episodes" className="text-xs text-muted-foreground hover:text-primary inline-flex items-center gap-1 mb-6">
          <ArrowRight size={12} /> جميع الحلقات
        </Link>
        <div className="max-w-4xl md:flex md:items-start md:gap-7">
          <GuestNoon guest={ep} name={ep.character_name ?? ep.title} className="mb-5 w-16 shrink-0 md:mb-0 md:mt-2 md:w-24" />
          <div>
          {ep.episode_number && <span className="text-xs font-bold text-primary tracking-widest">الحلقة {ep.episode_number} · الموسم {ep.season ?? 1}</span>}
          <TextReveal
            lead
            as="h1"
            by="word"
            delay={0.1}
            className="font-display text-4xl md:text-6xl mt-3 mb-5 text-foreground leading-tight"
          >
            {ep.title}
          </TextReveal>
          {episodeSubtitles[ep.slug] && <FadeIn lead delay={0.3}><p className="-mt-2 mb-5 font-display text-xl text-primary md:text-2xl">{episodeSubtitles[ep.slug]}</p></FadeIn>}
          {ep.short_description && <FadeIn lead delay={0.4}><p className="text-lg text-muted-foreground leading-relaxed">{ep.short_description}</p></FadeIn>}
          <div className="flex flex-wrap gap-4 mt-6 text-sm text-muted-foreground">
            {ep.character_name && <span className="inline-flex items-center gap-1.5"><GuestIcon size={16} /> {ep.character_name}</span>}
            {ep.neighborhood && <span className="inline-flex items-center gap-1.5"><PlaceIcon size={16} /> {ep.neighborhood}</span>}
            {ep.decade && <span className="inline-flex items-center gap-1.5"><DateIcon size={16} /> {ep.decade}</span>}
          </div>
          <ShareActions title={ep.title} slug={ep.slug} />
          </div>
        </div>
      </div>

      {/* Video — main content, right after hero */}
      {ep.youtube_id && (
        <div className="container mx-auto px-6 py-10 relative">
          <div className="mx-auto w-full max-w-md md:max-w-lg lg:max-w-xl aspect-[9/16] max-h-[85vh] rounded-2xl overflow-hidden bg-foreground shadow-deep relative z-10">
            <iframe
              src={`https://www.youtube.com/embed/${ep.youtube_id}`}
              title={ep.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <RemindMe place="episode" />
          {ep.story && (
            <div 
              className="mt-6 mx-auto flex flex-col items-center justify-center gap-2 cursor-pointer group animate-[bounce_2.5s_infinite] relative z-20"
              onClick={() => {
                const tabs = document.getElementById("story-content");
                tabs?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <span className="text-xs font-bold text-muted-foreground transition-colors group-hover:text-primary">اسحب لقراءة القصة</span>
              <div className="w-6 h-6 rounded-full border border-border/60 flex items-center justify-center bg-card shadow-sm transition-colors group-hover:border-primary/40 group-hover:bg-primary/5">
                <ArrowRight size={12} className="rotate-90 text-muted-foreground transition-colors group-hover:text-primary" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Story & Behind the Scenes via Tabs */}
      <div id="story-content" className="container mx-auto px-6 py-12">
        <div className="max-w-3xl mx-auto">
          {ep.story && (
            <Tabs dir="rtl" defaultValue="story" className="w-full">
              <TabsList className="w-full grid grid-cols-2 mb-8 bg-secondary/50 rounded-xl p-1 border border-border/50">
                <TabsTrigger value="story" className="rounded-lg font-bold text-sm">القصة الكاملة</TabsTrigger>
                <TabsTrigger value="behind" disabled={!ep.behind_the_scenes} className="rounded-lg font-bold text-sm">خلف الكواليس</TabsTrigger>
              </TabsList>
              
              <TabsContent value="story" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                <MobileReadMore text={ep.story} more="اقرأ المزيد" className="prose text-foreground leading-loose whitespace-pre-wrap text-base md:text-lg" />
              </TabsContent>
              
              {ep.behind_the_scenes && (
                <TabsContent value="behind" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <section className="p-6 md:p-8 rounded-2xl bg-card border border-border/60 shadow-deep relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                    <span className="text-xs font-bold text-primary tracking-widest">محتوى حصري</span>
                    <h2 className="font-display text-2xl text-foreground mt-2 mb-4">ما لم يظهر في الحلقة</h2>
                    <MobileReadMore text={ep.behind_the_scenes} more="اقرأ المزيد" className="text-foreground/90 leading-relaxed whitespace-pre-wrap relative z-10 text-base md:text-lg" />
                  </section>
                </TabsContent>
              )}
            </Tabs>
          )}
        </div>
      </div>

      {/* Hand-picked audience comments */}
      {!!ep.audience_comments?.length && (
        <section className="container mx-auto px-6 pb-12" aria-labelledby="audience-comments">
          <div className="max-w-3xl mx-auto">
            <h2 id="audience-comments" className="font-display text-xl md:text-2xl text-foreground">من تعليقات المشاهدين</h2>
            <p className="mt-1 text-xs text-muted-foreground">على إنستغرام</p>
            <ul className="mt-5 space-y-4">
              {ep.audience_comments.map((c) => (
                <li key={c} className="border-r-2 border-primary/50 pr-4 leading-loose text-muted-foreground">{c}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Next episode — right after the one just watched */}
      {next && (
        <section className="container mx-auto px-6 pb-12">
          <div className="mx-auto max-w-3xl">
            <NextEpisodeCard next={next} remind={!ep.youtube_id} />
          </div>
        </section>
      )}

      <InstallCard />

      {/* Topics covered in this episode (from the episode transcript) */}
      {topic && (
        <section className="container mx-auto px-6 pb-12" aria-labelledby="episode-topics">
          <div className="max-w-3xl mx-auto rounded-2xl border border-border/60 bg-card px-5 py-5 md:p-8">
            <MobileFold
              label="موضوعات الحلقة"
              head={<h2 id="episode-topics" className="font-display text-xl md:text-2xl text-foreground md:mb-4">موضوعات الحلقة</h2>}
            >
            <p className="pt-3 md:pt-0 leading-loose text-muted-foreground">{topic.summary}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {topic.keywords.map((k) => (
                <li key={k} className="rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">{k}</li>
              ))}
            </ul>
            <Link to="/irbid-memory" className="mt-5 inline-block text-sm font-bold text-primary hover:underline">
              المزيد من ذاكرة إربد
            </Link>
            </MobileFold>
          </div>
        </section>
      )}

      {guestQuotes[ep.slug] && (
        <section className="container mx-auto px-6 pb-12" aria-labelledby="guest-quotes">
          <div className="max-w-3xl mx-auto rounded-2xl border border-border/60 bg-card px-5 py-5 md:p-8">
            <MobileFold
              label="من كلام الضيف"
              head={<h2 id="guest-quotes" className="font-display text-xl md:text-2xl text-foreground md:mb-4">من كلام الضيف</h2>}
            >
              <div className="pt-3 md:pt-0 space-y-4">
                {guestQuotes[ep.slug].map((q) => (
                  <blockquote key={q} className="border-r-2 border-primary/50 pr-4 leading-loose text-muted-foreground">
                    «{q}»
                  </blockquote>
                ))}
              </div>
            </MobileFold>
          </div>
        </section>
      )}

      {/* Prev / next episode */}
      <EpisodeNav current={ep} />

      {/* Related episodes — moved AFTER the story so the main content leads the page */}
      {related.length > 0 && (
        <section className="container mx-auto border-t border-border/60 px-6 py-12 md:py-16">
          <div className="mb-5 md:mb-8 flex items-end justify-between gap-4">
            <div><span className="text-xs font-bold tracking-widest text-primary">تابع الحكاية</span><h2 className="mt-2 font-display text-3xl text-foreground">حلقات قد تعجبك</h2></div>
            <Link to="/episodes" className="text-sm font-bold text-primary">جميع الحلقات</Link>
          </div>
          <div className={`${SWIPE_ROW} md:grid-cols-3`}>
            {related.map((item) => (
              <div key={item.id} className={SWIPE_ITEM}><PublicEpisodeCard episode={item as PublicEpisode} /></div>
            ))}
          </div>
        </section>
      )}


      {/* Question bank */}
      <div className="container mx-auto px-6 py-12 md:py-16 border-t border-border/60">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-warm items-center justify-center shadow-glow mb-4">
              <AskIcon size={22} className="text-primary-foreground" />
            </div>
            <h2 className="font-display text-3xl text-foreground mb-2">هل لديك سؤال للضيف؟</h2>
            <p className="text-sm text-muted-foreground">
              نختار من أسئلة المشاهدين ما نطرحه على ضيوفنا في حلقات لاحقة.
            </p>
          </div>
          <QuestionForm episodeId={ep.id} target={ep.character_name ?? ep.title} />
        </div>
      </div>
    </article>
  );
}

function EpisodeNav({ current }: { current: PublicEpisode & Record<string, any> }) {
  const { data } = useQuery({
    queryKey: ["episode-nav", current.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("episodes")
        .select("slug,title,episode_number")
        .eq("published", true)
        .order("episode_number", { ascending: true, nullsFirst: false });
      if (error) throw error;
      const idx = data.findIndex((e) => e.slug === current.slug);
      return {
        prev: idx > 0 ? data[idx - 1] : null,
        next: idx >= 0 && idx < data.length - 1 ? data[idx + 1] : null,
      };
    },
  });

  if (!data || (!data.prev && !data.next)) return null;

  return (
    <nav className="container mx-auto grid gap-4 border-t border-border/60 px-6 py-10 sm:grid-cols-2" aria-label="التنقل بين الحلقات">
      {data.prev ? (
        <Link
          to="/episodes/$slug"
          params={{ slug: data.prev.slug } as never}
          className="lift group rounded-2xl border border-border/60 bg-card p-5 hover:border-primary/50"
        >
          <span className="text-xs font-bold tracking-widest text-primary">الحلقة السابقة</span>
          <div className="mt-2 font-display text-lg text-foreground group-hover:text-primary">{data.prev.title}</div>
        </Link>
      ) : <span />}
      {data.next ? (
        <Link
          to="/episodes/$slug"
          params={{ slug: data.next.slug } as never}
          className="lift group rounded-2xl border border-border/60 bg-card p-5 text-end hover:border-primary/50"
        >
          <span className="text-xs font-bold tracking-widest text-primary">الحلقة التالية</span>
          <div className="mt-2 font-display text-lg text-foreground group-hover:text-primary">{data.next.title}</div>
        </Link>
      ) : null}
    </nav>
  );
}

function ShareActions({ title, slug }: { title: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = `https://nas-irbid.com/episodes/${slug}`;
  
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("تم نسخ رابط الحلقة");
    setTimeout(() => setCopied(false), 2000);
  };
  
  const share = async () => {
    if (navigator.share) await navigator.share({ title, url });
    else await copy();
  };

  return (
    <div className="mt-7 flex flex-wrap gap-2" aria-label="مشاركة الحلقة">
      <Button variant="outline" className="rounded-full" onClick={share}><ShareIcon size={17} /> شارك الحلقة</Button>
      <Button 
        variant="outline" 
        className={`rounded-full transition-all duration-300 ${copied ? "border-green-500/50 bg-green-500/10 text-green-600" : ""}`} 
        onClick={copy}
      >
        {copied ? <Check size={15} className="animate-in zoom-in duration-300" /> : <Link2 size={15} className="animate-in zoom-in duration-300" />} 
        {copied ? "تم النسخ" : "انسخ الرابط"}
      </Button>
      <Button asChild variant="outline" className="rounded-full"><a href={`https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`} target="_blank" rel="noreferrer"><MessageCircle size={15} /> واتساب</a></Button>
    </div>
  );
}

function QuestionForm({ episodeId, target }: { episodeId: string; target: string }) {
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    const f = e.target as HTMLFormElement;
    const fd = new FormData(f);
    const { error } = await supabase.from("questions").insert({
      episode_id: episodeId,
      target_character: target,
      question_text: String(fd.get("q") ?? ""),
      submitter_name: String(fd.get("name") ?? "") || null,
      selected: false,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("وصلنا سؤالك");
    f.reset();
  };

  return (
    <form onSubmit={submit} className="bg-card border border-border/60 rounded-2xl p-6 space-y-4">
      <textarea
        name="q" aria-label={`سؤالك لـ ${target}`} required minLength={3} rows={3}
        placeholder={`سؤالك لـ ${target}…`}
        className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none"
      />
      <div className="flex gap-3">
        <input
          name="name" aria-label="اسمك (اختياري)" placeholder="اسمك (اختياري)"
          className="min-w-0 flex-1 px-4 py-3 rounded-lg bg-input border border-border text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
        />
        <Button type="submit" disabled={busy} className="h-auto rounded-full px-6 py-3 shadow-glow">
          <Send size={14} /> {busy ? "..." : "أرسل"}
        </Button>
      </div>
    </form>
  );
}
