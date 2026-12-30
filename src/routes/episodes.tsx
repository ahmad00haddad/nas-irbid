import { ViewsSplit } from "@/components/site/ViewsSplit";
import { uploadDateTime, videoMeta } from "@/lib/video-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Fragment, useDeferredValue, useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";

import { supabase } from "@/integrations/supabase/client";
import { RotateCcw, X, Play, Heart, Eye, Clock } from "lucide-react";
import { SearchIcon, ShareIcon } from "@/components/site/icons";
import { PublicEpisodeCard, type PublicEpisode } from "@/components/site/PublicEpisodeCard";
import { NextEpisodeCard } from "@/components/site/NextEpisodeCard";
import { useNextEpisodes } from "@/lib/next-episode";
import { formatCount } from "@/lib/format-count";
import { Skeleton, EpisodeGridSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/ui/fade-in";
import { ErrorState } from "@/components/ui/error-state";
import { elasticBouncy, elasticSnappy, elasticSoft } from "@/lib/motion";

async function fetchPublicEpisodes() {
  const { data, error } = await supabase
    .from("episodes").select("*").eq("published", true)
    .order("episode_number", { ascending: false, nullsFirst: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export const Route = createFileRoute("/episodes")({
  component: EpisodesPage,
  // Loaded on the server too, so episode links are in the HTML that crawlers read
  loader: async () => ({ list: await fetchPublicEpisodes().catch(() => []) }),
  head: ({ loaderData }) => {
    const list = loaderData?.list ?? [];
    return {
      meta: [
        { title: "أرشيف الحلقات · ناس إربد" },
        { name: "description", content: "جميع حلقات سلسلة ناس إربد الوثائقية: حكايات المخبز والعطارة ومقهى الكمال وشارع السينما وديوان التل، من ذاكرة أهل المدينة." },
        { property: "og:title", content: "أرشيف الحلقات · ناس إربد" },
        { property: "og:description", content: "جميع حلقات «ناس إربد» وقصص ضيوفها." },
        { property: "og:type", content: "website" },
        { property: "og:url", content: "https://nas-irbid.com/episodes" },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: "https://nas-irbid.com/episodes" }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "أرشيف حلقات ناس إربد",
            itemListElement: list.map((ep, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "VideoObject",
                name: ep.title,
                description: ep.short_description ?? ep.title,
                url: `https://nas-irbid.com/episodes/${ep.slug}`,
                thumbnailUrl: ep.cover_image_url
                  ? [ep.cover_image_url]
                  : ep.youtube_id
                    ? [`https://i.ytimg.com/vi/${ep.youtube_id}/maxresdefault.jpg`]
                    : undefined,
                uploadDate: uploadDateTime((ep.youtube_id ? videoMeta[ep.youtube_id]?.uploaded : undefined) ?? ep.published_at ?? ep.created_at),
                embedUrl: ep.youtube_id ? `https://www.youtube.com/embed/${ep.youtube_id}` : undefined,
              },
            })),
          }),
        },
      ],
    };
  },
});

type SortMode = "latest" | "views";

function useTypewriterPlaceholder(texts: string[], speed = 100, pause = 2000) {
  const [displayText, setDisplayText] = useState("");
  const [index, setIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    const currentText = texts[index];
    if (isDeleting) {
      timer = setTimeout(() => {
        setDisplayText((prev) => currentText.substring(0, prev.length - 1));
      }, speed / 2);
    } else {
      timer = setTimeout(() => {
        setDisplayText((prev) => currentText.substring(0, prev.length + 1));
      }, speed);
    }

    if (!isDeleting && displayText === currentText) {
      clearTimeout(timer);
      timer = setTimeout(() => setIsDeleting(true), pause);
    } else if (isDeleting && displayText === "") {
      clearTimeout(timer);
      setIsDeleting(false);
      setIndex((i) => (i + 1) % texts.length);
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, index, texts, speed, pause]);

  return displayText || " "; // Return space when empty to preserve height
}

function EpisodesPage() {
  const { list } = Route.useLoaderData();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("latest");
  const [visibleCount, setVisibleCount] = useState(6);
  const deferredQuery = useDeferredValue(query);
  const reduceMotion = useReducedMotion();

  const { data: episodes = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["public-episodes"],
    queryFn: fetchPublicEpisodes,
    initialData: list.length ? list : undefined,
  });

  const searchPlaceholder = useTypewriterPlaceholder([
    "ابحث عن اسم عائلة...",
    "ابحث عن مهنة قديمة...",
    "ابحث عن حي أو شارع...",
    "ابحث باسم الشخصية..."
  ], 80, 2500);

  const normalize = (s: string) =>
    s.toLocaleLowerCase("ar")
      .replace(/[\u064B-\u065F\u0670]/g, "") // strip Arabic diacritics
      .replace(/[إأآا]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/\s+/g, " ")
      .trim();

  const filtered = useMemo(() => {
    if (!episodes || episodes.length === 0) return [];
    const needle = normalize(deferredQuery);
    const base = needle
      ? episodes.filter((ep) => {
          const haystack = normalize(
            [ep.title, ep.character_name, ep.profession, ep.neighborhood, ep.short_description, ep.story]
              .filter(Boolean).join(" ")
          );
          return haystack.includes(needle);
        })
      : [...episodes];

    return base.sort((a, b) => {
      if (sort === "views") {
        const viewsA = (a.instagram_views ?? 0) + (a.facebook_views ?? 0);
        const viewsB = (b.instagram_views ?? 0) + (b.facebook_views ?? 0);
        if (viewsB !== viewsA) return viewsB - viewsA;
      }
      // fallback / latest: episode_number desc, then published_at desc
      const numA = a.episode_number ?? 0;
      const numB = b.episode_number ?? 0;
      if (numB !== numA) return numB - numA;
      const dateA = a.published_at ? new Date(a.published_at).getTime() : 0;
      const dateB = b.published_at ? new Date(b.published_at).getTime() : 0;
      return dateB - dateA;
    });
  }, [episodes, deferredQuery, sort]);

  const totalViews = useMemo(() => episodes.reduce((acc, ep) => acc + (ep.instagram_views || 0) + (ep.facebook_views || 0), 0), [episodes]);
  const facebookViews = useMemo(() => episodes.reduce((acc, ep) => acc + (ep.facebook_views || 0), 0), [episodes]);
  const totalLikes = useMemo(() => episodes.reduce((acc, ep) => acc + (ep.instagram_likes || 0) + (ep.facebook_likes || 0), 0), [episodes]);
  const totalShares = useMemo(() => episodes.reduce((acc, ep) => acc + (ep.instagram_shares || 0) + (ep.facebook_shares || 0), 0), [episodes]);

  useEffect(() => {
    setVisibleCount(6);
  }, [deferredQuery, sort]);

  // Upcoming episodes follow the first card, only in the default (latest, no search) view
  const upcoming = useNextEpisodes();
  // Only the nearest one takes a tile, so the archive does not fill with "soon"
  const next =
    sort === "latest" && !deferredQuery.trim()
      ? upcoming.find((n) => !episodes.some((ep) => ep.id === n.id))
      : undefined;

  const visibleEpisodes = filtered.slice(0, next ? visibleCount - 1 : visibleCount);
  const hasMore = visibleEpisodes.length < filtered.length;

  return (
    <div className="container mx-auto px-6 py-20">
      <FadeIn lead className="max-w-3xl mb-14">
        <span className="text-xs font-bold text-forest tracking-widest divider-forest">الأرشيف</span>
        <h1 className="font-display text-5xl md:text-6xl mt-3 mb-5 text-foreground">
          أرشيف <span className="text-gradient-gold">الحلقات</span>
        </h1>
        {(totalViews > 0 || totalLikes > 0) && (
          <div data-nosnippet="" className="flex flex-wrap items-center gap-3 mb-6">
            {totalViews > 0 && !facebookViews && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                <Play size={13} className="fill-current" />
                <span className="text-sm font-bold tracking-wide">{formatCount(totalViews)}</span>
                <span className="text-xs font-semibold ms-1">مشاهدة</span>
              </div>
            )}
            {totalLikes > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20">
                <Heart size={13} className="fill-current" />
                <span className="text-sm font-bold tracking-wide">{formatCount(totalLikes)}</span>
                <span className="text-xs font-semibold ms-1">إعجاب</span>
              </div>
            )}
            {totalShares > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-forest/10 text-forest border border-forest/20">
                <ShareIcon size={15} />
                <span className="text-sm font-bold tracking-wide">{formatCount(totalShares)}</span>
                <span className="text-xs font-semibold ms-1">مشاركة</span>
              </div>
            )}
          </div>
        )}
        <ViewsSplit instagram={totalViews - facebookViews} facebook={facebookViews} className="mb-6" />
        <p className="text-lg text-muted-foreground leading-relaxed">
          هنا حلقات «ناس إربد» وقصص ضيوفها. اختر حلقة لمشاهدتها،
          أو اقرأ الحكاية وتعرّف إلى الأماكن والمهن التي وردت فيها.
        </p>
      </FadeIn>

      <FadeIn lead delay={0.1} className="mb-6">
        <div>
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="relative block flex-1">
            <SearchIcon className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" size={19} />
            <span className="sr-only">ابحث في الحلقات</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={query ? "" : searchPlaceholder}
              className="min-h-12 w-full rounded-xl border border-border bg-input py-3 pl-11 pr-11 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="مسح البحث"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                <X size={15} />
              </button>
            )}
          </label>

          <LayoutGroup id="episode-sort">
          <div className="relative inline-flex items-center rounded-xl border border-border bg-card p-1 gap-1">
            <button
              type="button"
              onClick={() => setSort("latest")}
              aria-pressed={sort === "latest"}
              className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                sort === "latest"
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              {sort === "latest" && <motion.span layoutId="active-sort-chip" className="absolute inset-0 rounded-lg bg-primary" transition={elasticBouncy} />}
              <Clock size={13} className="relative z-10" />
              <span className="relative z-10">الأحدث</span>
            </button>
            <button
              type="button"
              onClick={() => setSort("views")}
              aria-pressed={sort === "views"}
              className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                sort === "views"
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              {sort === "views" && <motion.span layoutId="active-sort-chip" className="absolute inset-0 rounded-lg bg-primary" transition={elasticBouncy} />}
              <Eye size={13} className="relative z-10" />
              <span className="relative z-10">الأكثر مشاهدة</span>
            </button>
          </div>
          </LayoutGroup>
        </div>



        {query.trim() && !isLoading && (
          <p className="mt-3 text-xs text-muted-foreground">
            {filtered.length > 0
              ? `${filtered.length} من ${episodes.length} حلقة`
              : "لا توجد نتائج"}
          </p>
        )}
        </div>
      </FadeIn>

      {isLoading ? (
        <div aria-label="جارٍ تحميل الحلقات">
          <EpisodeGridSkeleton count={6} />
        </div>
      ) : isError ? (
        <div className="py-8">
          <ErrorState
            title="تعذّر تحميل الأرشيف"
            description="تحقّق من اتصالك بالإنترنت ثم حاول مرة أخرى."
            variant="network"
            action={{ label: "إعادة المحاولة", onClick: () => refetch() }}
            backTo={{ to: "/", label: "الصفحة الرئيسية" }}
          />
        </div>
      ) : episodes.length === 0 ? (
        <div className="text-center p-16 rounded-2xl bg-card border border-dashed border-border max-w-xl mx-auto">
          <p className="font-display text-xl text-foreground mb-2">قريباً جداً</p>
          <p className="text-sm text-muted-foreground">حلقات الموسم الأول قيد التصوير. تابعنا لتصلك أولى الحلقات.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-primary/20 bg-card p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
          <p className="font-display text-xl text-foreground relative z-10">لم نوثّق هذا بعد</p>
          <p className="mt-2 text-sm text-muted-foreground relative z-10 leading-relaxed">
            لا توجد نتائج مطابقة لـ <span className="font-bold text-foreground">"{query}"</span> حتى الآن. هل جربت استكشاف <button onClick={() => setQuery("خياط")} className="font-bold text-primary underline underline-offset-4 hover:text-primary/80">مهنة الخياط</button> أو البحث في <button onClick={() => setQuery("شارع السينما")} className="font-bold text-primary underline underline-offset-4 hover:text-primary/80">شارع السينما</button>؟
          </p>
          <Button variant="outline" className="mt-6 rounded-full relative z-10 bg-background" onClick={() => setQuery("")}>
            <RotateCcw size={15} className="ml-2" /> امسح البحث واعرض الجميع
          </Button>
        </div>
      ) : (
        <>
          <motion.div layout className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleEpisodes.map((ep, index) => (
                <Fragment key={ep.id}>
                <motion.div
                  layout
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 28, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
                  transition={reduceMotion ? { duration: 0.2 } : { ...elasticSoft, delay: Math.min(index * 0.035, 0.18) }}
                >
                  <PublicEpisodeCard episode={ep as PublicEpisode} />
                </motion.div>
                {index === 0 && next && (
                  <motion.div layout>
                    <NextEpisodeCard next={next} layout="tile" />
                  </motion.div>
                )}
                </Fragment>
              ))}
            </AnimatePresence>
          </motion.div>
          {hasMore && (
            <div className="mt-10 flex justify-center">
              <Button
                variant="outline"
                className="h-12 rounded-full border-2 border-gold bg-card px-7 font-bold shadow-deep"
                onClick={() => setVisibleCount((count) => count + 6)}
                asChild
              >
                <motion.button
                  type="button"
                  whileHover={reduceMotion ? undefined : { scale: 1.05 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                  transition={elasticSnappy}
                >
                  اعرض المزيد من الحلقات
                </motion.button>
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

