import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Users, HelpCircle, Share2, Play, MapPin } from "lucide-react";
import { PublicEpisodeCard, type PublicEpisode } from "@/components/site/PublicEpisodeCard";
import { NextEpisodeCard } from "@/components/site/NextEpisodeCard";
import { useNextEpisode } from "@/lib/next-episode";
import { Skeleton, EpisodeCardSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { useSiteSettings } from "@/lib/site-settings";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/ui/fade-in";
import { Magnetic } from "@/components/ui/magnetic";
import { TextReveal } from "@/components/ui/text-reveal";
import { HorizontalScroll } from "@/components/ui/horizontal-scroll";
import { Marquee } from "@/components/ui/marquee";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { elastic } from "@/lib/motion";

const MotionLink = motion.create(Link);

async function fetchHomeEpisodes() {
  const { data, error } = await supabase
    .from("episodes").select("*").eq("published", true)
    .order("episode_number", { ascending: false, nullsFirst: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(4);
  if (error) throw error;
  return data;
}

import { coverSrcSet } from "@/lib/covers";
import { SWIPE_ITEM, SWIPE_ROW } from "@/components/ui/mobile-fold";

export const Route = createFileRoute("/")({
  component: Index,
  // Loaded on the server too, so episode links are in the HTML that crawlers read
  loader: async () => ({ latest: await fetchHomeEpisodes().catch(() => []) }),
  head: () => ({
    meta: [
      { title: "ناس إربد · حكايات أهل إربد القديمة، مهن وأماكن وذاكرة" },
      { name: "description", content: "برنامج وثائقي يوثّق إربد بصوت أهلها: مخبز حارة البارحة، عطّار شارع الهاشمي، مقهى الكمال، سينما الزهراء، ديوان التل، ومهن وحكايات من ذاكرة المدينة." },
      { property: "og:title", content: "ناس إربد · حكايات أهل إربد القديمة" },
      { property: "og:description", content: "برنامج وثائقي يوثّق إربد بصوت أهلها: مهن قديمة، أماكن عريقة، وذاكرة شفوية." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://nas-irbid.com/" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://nas-irbid.com/" }],
  }),
});

import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

function AnimatedCounter({ from, to, formatter }: { from: number; to: number; formatter: (val: number) => string }) {
  const [displayValue, setDisplayValue] = useState(formatter(from));

  useEffect(() => {
    const controls = animate(from, to, {
      duration: 2.5,
      ease: "easeOut",
      onUpdate(value) {
        setDisplayValue(formatter(value));
      }
    });
    return controls.stop;
  }, [from, to, formatter]);

  return <>{displayValue}</>;
}

const goldParticles = [
  { x: -104, y: -58, size: 5, delay: 0 },
  { x: -76, y: -112, size: 3, delay: 0.05 },
  { x: -30, y: -138, size: 4, delay: 0.1 },
  { x: 22, y: -126, size: 3, delay: 0.14 },
  { x: 70, y: -96, size: 5, delay: 0.18 },
  { x: 108, y: -48, size: 3, delay: 0.22 },
  { x: -118, y: 2, size: 3, delay: 0.25 },
  { x: 122, y: 8, size: 4, delay: 0.28 },
];

function IdleGoldParticles() {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const hasPlayed = useRef(false);

  useEffect(() => {
    if (reduceMotion || hasPlayed.current) return;
    const reveal = () => {
      hasPlayed.current = true;
      setVisible(true);
    };
    let timer = window.setTimeout(reveal, 8000);
    const reset = () => {
      window.clearTimeout(timer);
      if (!hasPlayed.current) timer = window.setTimeout(reveal, 8000);
    };
    window.addEventListener("pointermove", reset, { passive: true });
    window.addEventListener("keydown", reset);
    window.addEventListener("scroll", reset, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", reset);
      window.removeEventListener("keydown", reset);
      window.removeEventListener("scroll", reset);
    };
  }, [reduceMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[38%] z-[2]"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 2.4 }}
          onAnimationComplete={() => setVisible(false)}
        >
          {goldParticles.map((particle, index) => (
            <motion.span
              key={index}
              className="absolute rounded-full bg-gold shadow-glow"
              style={{ width: particle.size, height: particle.size }}
              initial={{ x: 0, y: 0, scale: 0 }}
              animate={{ x: particle.x, y: particle.y, scale: [0, 1, 0], rotate: 90 }}
              transition={{ duration: 1.7, delay: particle.delay, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Index() {
  const { latest } = Route.useLoaderData();
  const reduceMotion = useReducedMotion();
  const { data: settings } = useSiteSettings();
  const next = useNextEpisode();
  const { data: episodes = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["home-episodes"],
    queryFn: fetchHomeEpisodes,
    initialData: latest.length ? latest : undefined,
  });

  const { data: totalViews = 0 } = useQuery({
    queryKey: ["total-instagram-views"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("episodes")
        .select("instagram_views")
        .eq("published", true);
      if (error) throw error;
      return data.reduce((acc, ep) => acc + (ep.instagram_views || 0), 0);
    },
  });

  const formatCount = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return num.toString();
  };

  return (
    <>
      {/* GIF INTRO BAND */}
      <section className="relative w-full pt-8 pb-4 md:pt-12 md:pb-6">
        <div className="container mx-auto flex items-center justify-center px-6">
          <img
            src="/intro-logo.gif"
            alt="ناس إربد"
            style={{ mixBlendMode: "screen" }}
            className="h-28 md:h-40 w-auto max-w-full object-contain"
            fetchPriority="high"
          />
        </div>
      </section>

      {/* HERO TEXT */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="arch-backdrop" aria-hidden="true" />
        <IdleGoldParticles />

        <div className="container relative z-[1] mx-auto px-6 py-14 md:py-20">
          <FadeIn delay={0.2} className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/30 mb-6">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-semibold text-primary tracking-wider">برنامج وثائقي · موسم ٢٠٢٦</span>
            </div>
            <motion.div
              initial={{ fontWeight: 650 }}
              animate={reduceMotion ? { fontWeight: 700 } : { fontWeight: [650, 800, 680, 740, 700] }}
              transition={{ delay: 0.3, duration: 1.8, ease: "easeInOut" }}
            >
              <TextReveal
                as="h1"
                by="word"
                delay={0.3}
                className="font-display type-display mb-6 text-foreground [font-weight:inherit]"
              >
                {settings?.hero_title ?? "نوثّقُ إربد بصوت أهلها"}
              </TextReveal>
            </motion.div>
            <p className="type-lead text-muted-foreground measure mx-auto mb-10">
              {settings?.hero_subtitle ?? "برنامج وثائقي مستقل يحفظ ذاكرة المدينة وحكايات ناسها"}
            </p>

            <div className="flex flex-wrap gap-4 justify-center">
              <Magnetic>
                <MotionLink
                  to="/episodes"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  transition={elastic}
                  data-cursor-text="انطلق"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-primary text-primary-foreground font-bold shadow-glow hover:opacity-90 transition"
                >
                  شاهد الحلقات
                  <ArrowLeft size={18} />
                </MotionLink>
              </Magnetic>
              <Magnetic>
                <MotionLink
                  to="/suggest"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  transition={elastic}
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full border-2 border-primary/40 text-foreground font-bold hover:bg-primary/10 transition"
                >
                  اقترح شخصية للحلقة الجاية
                </MotionLink>
              </Magnetic>
            </div>
            
            {totalViews > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="mt-12 flex flex-col items-center justify-center"
              >
                <div className="inline-flex items-center gap-2 text-muted-foreground/80 mb-1.5">
                  <Play size={14} className="fill-current" />
                  <span className="text-sm font-semibold tracking-wide">إجمالي مشاهدات البرنامج</span>
                </div>
                <div className="font-display text-4xl md:text-5xl font-bold text-primary drop-shadow-sm tracking-tight" dir="ltr">
                  +<AnimatedCounter from={0} to={totalViews} formatter={formatCount} />
                </div>
              </motion.div>
            )}
          </FadeIn>
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="mt-14 hidden justify-center md:flex"
          >
            <motion.span
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="flex h-10 w-6 items-start justify-center rounded-full border border-primary/30 p-1.5"
            >
              <span className="h-2 w-1 rounded-full bg-primary/70" />
            </motion.span>
          </motion.div>
        </div>
      </section>


      {/* TICKER MARQUEE */}
      <section className="border-b border-border/60 bg-card py-3">
        <Marquee className="opacity-70 text-sm font-bold tracking-widest text-primary [--duration:80s]" pauseOnHover>
          <span className="mx-8">المدينةُ ليست حجرًا ولا أسفلتًا، المدينةُ ناسُها</span>
          <span className="mx-8">•</span>
          <span className="mx-8">هنا إربد.. حكايات المهن العتيقة وذاكرة الحارات</span>
          <span className="mx-8">•</span>
          <span className="mx-8">من البارحة إلى اليوم.. قصص لم تُكتب نرويها بصوت من عاشوها</span>
          <span className="mx-8">•</span>
          <span className="mx-8">أرشيف حيّ ينبض بعبق الماضي وأصالة الحاضر</span>
          <span className="mx-8">•</span>
          <span className="mx-8">وجوه ألِفناها في شوارعنا.. وحكايات لم نعرفها بعد</span>
          <span className="mx-8">•</span>
          <span className="mx-8">لأن الذاكرة الشفوية هي الكنز الحقيقي لأي مدينة</span>
          <span className="mx-8">•</span>
          <span className="mx-8">رحلة في أزقة إربد وزواياها المنسية.. لتوثيق ما تبقى من عبق الأمس</span>
          <span className="mx-8">•</span>
          <span className="mx-8">برنامج ناس إربد: نافذتك على التاريخ غير المدون للمدينة</span>
          <span className="mx-8">•</span>
          <span className="mx-8">بين دكاكين الوسط التجاري وأطراف القرى.. نبحث عن القصة الكاملة</span>
          <span className="mx-8">•</span>
        </Marquee>
      </section>

      {/* LATEST EPISODES */}
      {isLoading ? (
        <section className="container mx-auto px-6 py-16" aria-label="جاري تحميل الحلقات">
          <Skeleton className="mb-10 h-14 w-72" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <EpisodeCardSkeleton />
            <EpisodeCardSkeleton />
            <EpisodeCardSkeleton />
          </div>
        </section>
      ) : isError ? (
        <section className="container mx-auto px-6 py-16">
          <ErrorState
            title="تعذّر تحميل أحدث الحلقات"
            description="يرجى التحقق من اتصالك بالإنترنت، ثم حاول مرة أخرى."
            variant="network"
            action={{ label: "إعادة المحاولة", onClick: () => refetch() }}
          />
        </section>
      ) : episodes.length > 0 && (
        <section className="container mx-auto px-6 py-16">
          <div className="flex items-end justify-between mb-12">
            <div>
              <span className="text-xs font-bold text-primary tracking-widest">أحدث الحلقات</span>
              <h2 className="font-display text-4xl md:text-5xl mt-3 text-foreground">
                من أرشيف <span className="text-primary">ناس إربد</span>
              </h2>
            </div>
            <Link to="/episodes" className="hidden md:inline-flex items-center gap-2 text-sm font-bold text-primary hover:gap-3 transition-all">
              كل الحلقات <ArrowLeft size={16} />
            </Link>
          </div>
          <div className="max-w-6xl mx-auto">
            <FadeIn delay={0.1}>
              <MotionLink to="/episodes/$slug" params={{ slug: episodes[0].slug } as never} whileHover={{ y: -8, scale: 1.01 }} whileTap={{ scale: 0.96 }} transition={elastic} data-cursor-text="شاهد" className="group mb-7 block overflow-hidden rounded-3xl border border-primary/30 bg-card shadow-deep transition-colors hover:border-primary/70">
                <div className="grid md:grid-cols-[1.35fr_1fr]">
                  <div className="relative min-h-72 overflow-hidden bg-secondary md:min-h-[25rem]">
                    <img src={episodes[0].cover_image_url ?? `https://img.youtube.com/vi/${episodes[0].youtube_id}/hqdefault.jpg`} srcSet={coverSrcSet(episodes[0].cover_image_url)} sizes="(max-width: 768px) 100vw, 660px" alt={`صورة الحلقة المميزة ${episodes[0].title}`} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent" />
                    <div className="absolute bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition group-hover:scale-110"><Play size={20} fill="currentColor" /></div>
                    {episodes[0].instagram_views && episodes[0].instagram_views > 0 ? (
                      <div className="absolute bottom-6 left-6 flex items-center gap-1.5 z-10 text-xs font-bold text-white drop-shadow-md">
                        <Play size={12} fill="currentColor" className="opacity-90" />
                        <span dir="ltr">{formatCount(episodes[0].instagram_views)}</span>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-col justify-center p-7 md:p-10">
                    <span className="text-xs font-bold tracking-widest text-primary">الحلقة المميزة · {episodes[0].episode_number ? `رقم ${episodes[0].episode_number}` : "الأحدث"}</span>
                    <h3 className="mt-3 font-display text-3xl leading-tight text-foreground md:text-4xl">{episodes[0].title}</h3>
                    {episodes[0].short_description && <p className="mt-4 line-clamp-4 leading-relaxed text-muted-foreground">{episodes[0].short_description}</p>}
                    <div className="mt-6 flex flex-wrap gap-4 text-sm text-muted-foreground">
                      {episodes[0].character_name && <strong className="text-foreground">{episodes[0].character_name}</strong>}
                      {episodes[0].neighborhood && <span className="inline-flex items-center gap-1"><MapPin size={14} />{episodes[0].neighborhood}</span>}
                    </div>
                    <span className="mt-8 inline-flex items-center gap-2 font-bold text-primary">شاهد الحكاية <ArrowLeft size={16} /></span>
                  </div>
                </div>
              </MotionLink>
            </FadeIn>
            {/* Second place: right after the current episode, which keeps the priority */}
            {next && !episodes.some((ep) => ep.id === next.id) && (
              <FadeIn className="mb-7">
                <NextEpisodeCard next={next} />
              </FadeIn>
            )}
            <StaggerContainer className="hidden md:grid grid-cols-2 lg:grid-cols-12 gap-5 pb-2">
              {episodes.slice(1).map((ep, i) => (
                <StaggerItem key={ep.id} className={i === 2 ? "lg:col-span-12" : "lg:col-span-6"}>
                  <PublicEpisodeCard episode={ep as PublicEpisode} />
                </StaggerItem>
              ))}
            </StaggerContainer>
            <div className="md:hidden">
              <HorizontalScroll>
                {episodes.slice(1).map((ep) => (
                  <div key={ep.id} className="min-w-[280px]">
                    <PublicEpisodeCard episode={ep as PublicEpisode} />
                  </div>
                ))}
              </HorizontalScroll>
            </div>
            <FadeIn direction="up" delay={0.2} className="mt-10 flex justify-center">
              <MotionLink whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }} transition={elastic} to="/episodes" className="inline-flex items-center gap-2 px-7 py-3 rounded-full border-2 border-primary/40 text-foreground font-bold hover:bg-primary/10 transition">
                كل الحلقات <ArrowLeft size={16} />
              </MotionLink>
            </FadeIn>
          </div>
        </section>
      )}

      {/* PARTICIPATION GRID */}
      <section className="container mx-auto px-6 py-14 md:py-24">
        <FadeIn className="text-center max-w-2xl mx-auto mb-8 md:mb-16">
          <span className="text-xs font-bold text-primary tracking-widest">شاركنا الحكاية</span>
          <h2 className="font-display text-4xl md:text-5xl mt-3 mb-4 text-foreground">
            البرنامج <span className="text-primary">يصنعه أهله</span>
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            رأيك واقتراحاتك جزء من كل حلقة. اختر كيف تريد أن تشارك:
          </p>
        </FadeIn>

        <StaggerContainer className={`${SWIPE_ROW} md:grid-cols-2 lg:grid-cols-3`}>
          {[
            { icon: Users, title: "رشّح شخصية", text: "تعرف حدا يستاهل حلقة؟ صاحب مهنة قديمة، حكواتي، أو ست بيتٍ بحكاية؟", link: "/suggest", cta: "ابعت ترشيحك" },
            { icon: HelpCircle, title: "اسأل الضيف", text: "اختر شخصية من حلقاتنا واسألها سؤالك — ممكن نطرحه عليها في حلقة قادمة.", link: "/ask", cta: "أرسل سؤالك" },
            { icon: Share2, title: "انشر الحلقة", text: "كل مشاركة بتوصل البرنامج لعائلة جديدة، وحكاية إربد لجمهور أوسع.", link: "/episodes", cta: "شاهد الحلقات" },
          ].map(({ icon: Icon, title, text, link, cta }) => (
            <StaggerItem key={title} className={SWIPE_ITEM}>
              <MotionLink
                to={link}
                whileHover={{ y: -7, scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={elastic}
                className="group block h-full p-6 md:p-7 rounded-2xl bg-card border border-border/60 hover:border-primary/60 transition-colors shadow-deep"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-5 group-hover:bg-primary group-hover:border-primary transition">
                  <Icon size={22} className="text-primary group-hover:text-primary-foreground transition" />
                </div>
                <h3 className="font-display text-xl text-foreground mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">{text}</p>
                <span className="text-sm font-bold text-primary inline-flex items-center gap-1">
                  {cta} <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                </span>
              </MotionLink>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* QUOTE */}
      <section className="container mx-auto px-6 py-14 md:py-24">
        <FadeIn className="max-w-4xl mx-auto text-center">
          <div className="font-display text-6xl text-primary mb-6 leading-none">❬</div>
          <TextReveal
            as="p"
            by="word"
            delay={0.1}
            className="font-display text-2xl md:text-4xl text-foreground leading-relaxed italic"
          >
            {"«المدينةُ ليست حجرًا ولا أسفلتًا، المدينةُ ناسُها. وحكاياتُهم هي ما يجعلها تستحقُّ أن تُذكر»."}
          </TextReveal>
          <div className="mt-8 inline-block w-16 h-px bg-primary" />
          <div className="mt-4 text-sm text-muted-foreground tracking-widest">فريق ناس إربد</div>
        </FadeIn>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-6 pb-24">
        <FadeIn direction="up">
          <div className="relative overflow-hidden rounded-3xl p-12 md:p-16 bg-card border border-primary/20 shadow-deep">
            <div className="relative grid md:grid-cols-2 gap-10 items-center">
              <div>
                <h2 className="font-display text-3xl md:text-5xl text-foreground leading-tight mb-4">
                  ساعدنا نُكمل <span className="text-primary">الحكاية</span>
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  البرنامج إنتاج مستقل يصنعه فريق صغير بشغف كبير. دعمك — مهما كان بسيطاً —
                  يساعدنا في توثيق المزيد من قصص إربد قبل أن تضيع.
                </p>
              </div>
              <div className="flex md:justify-end">
                <Magnetic>
                  <MotionLink
                    to="/about"
                    hash="support"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.92 }}
                    transition={elastic}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-primary text-primary-foreground font-bold shadow-glow hover:opacity-90 transition"
                  >
                    طرق الدعم
                    <ArrowLeft size={18} />
                  </MotionLink>
                </Magnetic>
              </div>
            </div>
          </div>
        </FadeIn>
      </section>
    </>
  );
}
