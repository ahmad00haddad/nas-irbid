import { createFileRoute, Link } from "@tanstack/react-router";
import { Coffee, Megaphone, Camera, Mic2, Palette, MessageCircle, Lightbulb, GraduationCap, Landmark, Sparkles, ArrowLeft, Quote, Check, Scale, Clock } from "lucide-react";
import { AboutIcon, ContactIcon, GuestIcon, PartnersIcon, PlaceIcon, ShareIcon, SupportIcon } from "@/components/site/icons";
import { useSiteSettings } from "@/lib/site-settings";
import { motion, animate, useScroll, useSpring, useTransform, AnimatePresence } from "framer-motion";
import { type ComponentType, useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { TextReveal } from "@/components/ui/text-reveal";
import { FadeIn } from "@/components/ui/fade-in";
import { MobileFold, MobileMore, useFoldGroup } from "@/components/ui/mobile-fold";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "عن البرنامج · ناس إربد" },
      { name: "description", content: "تعرّف إلى سلسلة «ناس إربد» الوثائقية: كيف نوثّق حياة أهل المدينة وذاكرتهم، وكيف تدعم البرنامج." },
      { property: "og:title", content: "عن البرنامج · ناس إربد" },
      { property: "og:description", content: "سلسلة وثائقية مستقلة توثّق إربد بصوت أهلها." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://nas-irbid.com/about" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://nas-irbid.com/about" }],
  }),
});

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

function GlowCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };
  return (
    <div onMouseMove={handleMouseMove} className={`group relative overflow-hidden ${className}`}>
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(400px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(196, 164, 107, 0.15), transparent 40%)`,
          zIndex: 1,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function VerticalReadingProgress() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  const dotTop = useTransform(progress, [0, 1], [0, 152]);

  return (
    <div className="fixed left-3 top-1/2 z-[80] hidden h-40 w-5 -translate-y-1/2 items-center justify-center md:flex" aria-hidden="true">
      <div className="absolute h-full w-px bg-border/70" />
      <motion.div className="absolute top-0 h-full w-px origin-top bg-primary" style={{ scaleY: progress }} />
      <motion.div className="absolute top-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-gold shadow-glow" style={{ y: dotTop }} />
    </div>
  );
}

/** صف واحد من نقشة النون */
function NoonOrnament() {
  return <div className="pattern-noon-row mx-auto mt-8 h-[54px] w-[273px]" aria-hidden="true" />;
}

function AboutPage() {
  const { data: settings } = useSiteSettings();
  const contactEmail = settings?.contact_email ?? "hello@nas-irbid.com";
  const [emailCopied, setEmailCopied] = useState(false);
  const { fold } = useFoldGroup();
  
  // Exit intent logic
  const hasTriggeredExit = useRef(false);
  useEffect(() => {
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY < 0 && !hasTriggeredExit.current && window.scrollY > 1000) {
        hasTriggeredExit.current = true;
        toast("قبل أن تغادر", {
          description: "يمكنك أن تساهم أيضاً بوقتك أو خبرتك أو حكاية تعرفها.",
          duration: 6000,
          position: "top-center"
        });
      }
    };
    document.addEventListener("mouseleave", handleMouseLeave);
    return () => document.removeEventListener("mouseleave", handleMouseLeave);
  }, []);

  const copyEmail = async () => {
    await navigator.clipboard.writeText(contactEmail);
    setEmailCopied(true);
    toast.success("تم نسخ البريد الإلكتروني");
    setTimeout(() => setEmailCopied(false), 2000);
  };

  return (
    <div className="relative overflow-x-hidden">
      <VerticalReadingProgress />
      
      {/* ============ Vision ============ */}
      <section className="container mx-auto px-6 pt-20 pb-16">
        <div className="max-w-3xl mx-auto text-center">
          <div className="flex flex-col items-center gap-3 mb-3">
            <span className="text-xs font-bold text-primary tracking-widest">عن البرنامج</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/50 text-xs text-muted-foreground border border-border/50">
              <Clock size={12} />
              مدة القراءة: 4 دقائق
            </span>
          </div>
          <TextReveal
            lead
            as="h1"
            by="word"
            delay={0.1}
            className="font-display text-5xl md:text-6xl mt-3 mb-6 text-foreground [&>span]:justify-center"
          >
            نوثّق إربد بصوت أهلها
          </TextReveal>
          <FadeIn lead delay={0.3}>
            <p className="text-lg text-muted-foreground leading-relaxed">
              «ناس إربد» سلسلة وثائقية مستقلة عن أهل مدينة إربد الأردنية. نلتقيهم في المخابز والدكاكين
              والمقاهي والدواوين، ونسألهم عن المهنة والحارة كما عرفوها. نسجّل القصص قبل أن تضيع،
              ونحفظ معها لهجة المدينة وأسماء حاراتها.
            </p>
            <p className="mt-5 text-sm text-muted-foreground">إخراج أحمد حداد · تقديم بسمة الذينات</p>
          </FadeIn>
        </div>

      </section>


      {/* ============ Support Hero ============ */}
      <section id="support" className="relative scroll-mt-24 border-y border-border/60 bg-card/30 py-20">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="mx-auto inline-flex w-16 h-16 rounded-2xl bg-gradient-warm items-center justify-center shadow-glow mb-8">
              <SupportIcon size={32} className="text-primary-foreground" />
            </div>
            <div className="block">
              <span className="inline-block text-xs font-bold text-primary tracking-widest">كيف يستمرّ البرنامج؟</span>
            </div>
            <h2 className="font-display text-4xl md:text-6xl mt-4 mb-6 text-foreground">
              ذاكرة إربد <span className="text-gradient-gold">أمانة</span>
            </h2>
            <NoonOrnament />
          </div>

          {/* Philosophy statement */}
          <div className="max-w-3xl mx-auto mt-10 p-8 md:p-10 rounded-2xl bg-background/60 border border-border/60 relative overflow-hidden group">
            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <Quote size={32} className="text-primary/20 absolute top-5 right-5 rotate-180 elastic-move group-hover:scale-110 group-hover:text-primary/40" />
            <FadeIn delay={0.2}>
              <p className="text-lg md:text-xl text-foreground/90 leading-loose text-center font-display relative z-10">
                نُنتج «ناس إربد» بفريق صغير ومستقل.
                <br />
                يمكنك أن تساهم في الحلقات <span className="text-gradient-gold">بمالك أو وقتك أو خبرتك</span>.
              </p>
            </FadeIn>
            <FadeIn delay={0.4}>
              <p className="text-center text-sm text-muted-foreground mt-6 leading-relaxed relative z-10">
                كلّ ما يصلنا، قرشاً كان أو وقتاً أو حكاية، يذهب كاملاً إلى إنتاج البرنامج.
              </p>
            </FadeIn>
          </div>

          <div className="flex flex-wrap justify-center gap-3 text-sm mt-10">
            <a href="#donate" className="px-5 py-2.5 rounded-full bg-gradient-warm text-primary-foreground font-bold shadow-glow hover:opacity-90 transition">
              ساهم بمبلغ
            </a>
            <a href="#sponsor" className="px-5 py-2.5 rounded-full border border-border bg-background/40 text-foreground font-bold hover:border-primary/60 transition">
              رعاية حلقة
            </a>
            <a href="#partners" className="px-5 py-2.5 rounded-full border border-border bg-background/40 text-foreground font-bold hover:border-primary/60 transition">
              تعاون ثقافي
            </a>
            <a href="#non-monetary" className="px-5 py-2.5 rounded-full border border-border bg-background/40 text-foreground font-bold hover:border-primary/60 transition">
              ساهم بوقتك أو خبرتك
            </a>
          </div>
        </div>
      </section>

      {/* ============ 1. Small Donations ============ */}
      <section id="donate" className="container mx-auto px-6 py-14 md:py-20 scroll-mt-24">
        <SectionHeader
          id="donate"
          eyebrow="1 · للأفراد"
          title="ساهم في إنتاج حلقة"
          description="اختر المبلغ الذي يناسبك. المساهمة طوعية، مرة واحدة أو كلّما شئت."
        />

        <div className="max-w-5xl mx-auto grid md:grid-cols-4 gap-5 mt-12">
          {[
            { icon: Coffee, name: "مساهمة في الإنتاج", amount: "5 دنانير", note: "تنضمّ إلى مساهمات غيرك لتصنع حلقة." },
            { icon: Camera, name: "يوم تصوير", amount: "15 ديناراً", note: "تغطّي تنقّلات الفريق ليوم تصوير في حيّ قديم.", featured: true },
            { icon: Mic2, name: "مقابلة موثّقة", amount: "50 ديناراً", note: "تساهم في تفريغ مقابلة كاملة مع أحد ضيوفنا وتوثيقها." },
            { icon: Sparkles, name: "مبلغ آخر", amount: "أنت تختار", note: "أيّ مبلغ، مرة واحدة أو كلّما شئت.", custom: true },
          ].map((t) => {
            const mailto = `mailto:hello@nas-irbid.com?subject=${encodeURIComponent(
              t.custom ? "أرغب بالمساهمة في ناس إربد" : `مساهمة ${t.amount} · ناس إربد`,
            )}`;
            return (
              <div
                key={t.name}
                className={`relative p-7 rounded-2xl bg-card border elastic-move hover:-translate-y-1 ${
                  t.featured ? "border-primary/60 shadow-glow" : "border-border/60"
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-5">
                  <t.icon size={22} className="text-primary" />
                </div>
                <div className="font-display text-xl text-foreground">{t.name}</div>
                <div className="font-display text-3xl text-gradient-gold mt-1 mb-4">{t.amount}</div>
                <p className="text-sm text-muted-foreground leading-relaxed mb-6 min-h-[3rem]">{t.note}</p>
                <a
                  href={mailto}
                  className={`block text-center w-full py-2.5 rounded-full text-sm font-bold transition ${
                    t.featured
                      ? "bg-gradient-warm text-primary-foreground shadow-glow hover:opacity-90"
                      : "border border-border text-foreground hover:border-primary"
                  }`}
                >
                  {t.custom ? "ساهم بمبلغ تختاره" : `ساهم بـ${t.amount}`}
                </a>
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8 max-w-2xl mx-auto">
          تواصل معنا لترتيب المساهمة عبر CliQ أو بحوالة بنكية.
        </p>
      </section>

      {/* ============ 2. Sponsor an Episode ============ */}
      <section id="sponsor" className="container mx-auto px-6 py-14 md:py-20 scroll-mt-24 border-t border-border/60">
        <SectionHeader
          id="sponsor"
          eyebrow="2 · للشركات والمؤسسات"
          title="رعاية الحلقات"
          description={
            <>
              نرحّب بالمؤسسات الراغبة في دعم إنتاج الحلقات، ونقبل عدداً محدوداً من الرعاة. يظهر اسم الراعي في موضع
              مخصّص له، ويبقى القرار التحريري لفريق البرنامج.{" "}
              <Link to="/partners" className="font-bold text-primary hover:underline">أرقام البرنامج وخيارات الرعاية</Link>
            </>
          }
        />

        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-3 md:gap-6 mt-8 md:mt-12">
          {[
            {
              tier: "رعاية مقطع قصير",
              amount: "حسب الاتفاق",
              desc: "بطاقة رعاية مستقلة في مقطع قصير واحد (ريل)، وذكر اسم الراعي في وصف المنشور.",
            },
            {
              tier: "رعاية أساسية",
              amount: "حسب الاتفاق",
              desc: "يظهر اسم المؤسسة على شاشة الرعاة في إحدى الحلقات، وفي المواد الرقمية المصاحبة لها.",
            },
            {
              tier: "رعاية حصرية لحلقة",
              amount: "حسب الاتفاق",
              desc: "يظهر شعار المؤسسة على شاشة «بدعم من» في الحلقة ومقاطعها القصيرة، مع ظهور أوضح في حملة الإطلاق.",
              featured: true,
            },
          ].map((s) => (
            <GlowCard
              key={s.tier}
              className={`p-5 md:p-8 rounded-2xl bg-card border elastic-move hover:-translate-y-1 ${
                s.featured ? "border-primary/60 shadow-glow" : "border-border/60 hover:border-primary/40"
              }`}
            >
              <MobileFold
                label={s.tier}
                {...fold(s.tier)}
                head={
                  <>
                    <div className="text-base font-bold text-primary md:mb-3">{s.tier}</div>
                  </>
                }
              >
                <div className="font-display text-2xl text-gradient-gold mb-2 pt-3 md:mb-3 md:pt-0">{s.amount}</div>
                <p className="text-sm text-muted-foreground leading-relaxed md:mb-7">{s.desc}</p>
              </MobileFold>
            </GlowCard>
          ))}
        </div>

        <div className="flex justify-center mt-7 md:mt-10">
          <a
            href="mailto:hello@nas-irbid.com?subject=طلب رعاية - ناس إربد"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-warm text-primary-foreground text-sm font-bold shadow-glow hover:opacity-90 elastic-move hover:scale-105"
          >
            تواصلوا معنا بشأن الرعاية
          </a>
        </div>
        
        <div className="max-w-3xl mx-auto mt-7 md:mt-12 p-5 md:p-6 rounded-2xl bg-secondary/30 border border-border/50">
          <MobileFold
            label="ضوابط الرعاية"
            {...fold("rules")}
            head={<h4 className="font-display text-lg md:mb-3">ضوابط الرعاية</h4>}
          >
          <ul className="pt-3 md:pt-0 list-disc list-inside text-sm text-muted-foreground leading-relaxed space-y-2">
            <li>يظهر شعار الراعي على شاشة مستقلة بعنوان «بدعم من»، من 3 إلى 5 ثوانٍ.</li>
            <li>تخلو مشاهد الحلقة من شعارات الرعاة.</li>
            <li>لكل حلقة راعٍ رئيسي واحد، وشاشة مشتركة لعدد محدود من الرعاة.</li>
            <li>راسلونا للحصول على ملف الرعاية والأسعار وخيارات الموسم.</li>
          </ul>
          </MobileFold>
        </div>
      </section>


      {/* ============ 3. Institutional Partners ============ */}
      <section id="partners" className="container mx-auto px-6 py-14 md:py-20 scroll-mt-24 border-t border-border/60">
        <SectionHeader
          id="partners"
          eyebrow="3 · الشركاء المعرفيون"
          title="التعاون في توثيق إربد"
          description="ندعو المؤسسات الثقافية والجامعات والمنظمات غير الربحية إلى التعاون معنا في جمع حكايات إربد وتوثيقها وإتاحتها للناس."
        />

        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-3 md:gap-6 mt-8 md:mt-12">
          {[
            {
              icon: Landmark,
              title: "المؤسسات الثقافية والحكومية",
              desc: "نسعى إلى التعاون مع بلدية إربد الكبرى ووزارة الثقافة والمراكز الثقافية في توثيق حياة المدينة ومهنها.",
            },
            {
              icon: PartnersIcon,
              title: "المنظمات غير الربحية",
              desc: "نرحّب بالتعاون مع المؤسسات العاملة في التراث والتاريخ الشفوي والتنمية المحلية.",
            },
            {
              icon: GraduationCap,
              title: "الجامعات والباحثون",
              desc: "أرشيف «ناس إربد» متاح مجاناً للباحثين في الأنثروبولوجيا والتاريخ الشفوي.",
            },
            {
              icon: GuestIcon,
              title: "المبادرات الشبابية",
              desc: "ندعو المساحات الثقافية ونوادي القراءة والفرق التطوعية إلى تعريف الأجيال الشابة بحكايات المدينة.",
            },
          ].map((p) => (
            <div key={p.title} className="p-4 md:p-7 rounded-2xl bg-card border border-border/60 hover:border-primary/40 transition">
              <div className="flex items-start gap-4 md:gap-5">
                <div className="w-11 h-11 md:w-14 md:h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                  <p.icon size={24} className="text-primary" />
                </div>
                <MobileFold
                  className="flex-1 min-w-0"
                  label={p.title}
                  {...fold(p.title)}
                  headClassName="flex min-h-11 items-center md:block md:min-h-0"
                  head={<h3 className="font-display text-lg md:text-xl text-foreground md:mb-2">{p.title}</h3>}
                >
                  <p className="text-sm text-muted-foreground leading-relaxed mb-3 pt-2 md:mb-4 md:pt-0">{p.desc}</p>
                  <a href="mailto:hello@nas-irbid.com" className="text-sm font-bold text-primary hover:underline inline-flex items-center gap-1">
                    تواصل معنا <ArrowLeft size={14} />
                  </a>
                </MobileFold>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ 4. Non-Monetary Support ============ */}
      <section id="non-monetary" className="container mx-auto px-6 py-14 md:py-20 scroll-mt-24 border-t border-border/60">
        <SectionHeader
          id="non-monetary"
          eyebrow="4 · الوقت والخبرة"
          title="12 طريقة للمساهمة في البرنامج"
          description="قد تعرف صاحب حكاية، أو تملك صورة قديمة، أو تتقن عملاً يحتاج إليه الفريق."
        />

        <div className="max-w-6xl mx-auto grid md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5 mt-8 md:mt-12">
          {(() => {
          const cards = [
            { icon: ShareIcon, title: "شارك الحلقات", desc: "شارك الحلقات في مجموعات عائلات إربد وقراها على فيسبوك." },
            { icon: MessageCircle, title: "عرّف الصحفيين بالبرنامج", desc: "أرسل الحلقات إلى صحفيين ومهتمّين بحكايات المدينة." },
            { icon: GuestIcon, title: "رشّح شخصية", desc: "إن كنت تعرف من يودّ أن يروي حكايته، فعرّفنا إليه.", to: "/suggest" },
            { icon: PlaceIcon, title: "اقترح مكاناً للتصوير", desc: "قد يكون بيتك أو محلّك في إربد القديمة مكاناً للتصوير." },
            { icon: PartnersIcon, title: "صِلنا بأهل المهن", desc: "ساعدنا في الوصول إلى أصحاب المهن والحكواتيين في إربد." },
            { icon: Mic2, title: "تطوّع بخبرتك", desc: "نرحّب بخبرتك في المونتاج أو التقنية أو تحسين الظهور في محرّكات البحث." },
            { icon: Lightbulb, title: "اقترح موضوعاً لحلقة", desc: "ميدان أو مهنة أو حدث من ذاكرة إربد." },
            { icon: Palette, title: "ترجم الحلقات", desc: "ساعدنا في ترجمة الحلقات إلى لغات أخرى أو إلى لغة الإشارة." },
            { icon: Megaphone, title: "اكتب عن البرنامج", desc: "اكتب عن إحدى الحلقات أو عن تجربة «ناس إربد»." },
            { icon: Scale, title: "قدّم استشارة قانونية", desc: "ساعدنا في مراجعة العقود وموافقات النشر." },
            { icon: Sparkles, title: "نظّم عرضاً للحلقات", desc: "اعرض إحدى الحلقات في مدرستك أو جامعتك أو مقهاك." },
            { icon: Quote, title: "شارك في البحث والتدقيق", desc: "ساعدنا في مراجعة أسماء الأماكن وتواريخ الأحداث." },
          ].map((item: { icon: ComponentType<{ size?: number; className?: string }>; title: string; desc: string; to?: string }) => {
            const Inner = (
              <>
                <div className="w-11 h-11 rounded-lg bg-primary/10 border border-primary/20 flex shrink-0 items-center justify-center md:mb-4 elastic-move group-hover:scale-110 group-hover:rotate-6">
                  <item.icon size={18} className="text-primary" />
                </div>
                <div>
                  <h3 className="font-display text-lg text-foreground mb-1 md:mb-1.5">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </>
            );
            return item.to ? (
              <Link
                key={item.title}
                to={item.to}
                className="group flex gap-4 p-4 md:block md:p-6 rounded-xl bg-card border border-border/60 hover:border-primary/40 transition"
              >
                {Inner}
              </Link>
            ) : (
              <div key={item.title} className="group flex gap-4 p-4 md:block md:p-6 rounded-xl bg-card border border-border/60 hover:border-primary/40 transition">
                {Inner}
              </div>
            );
          });
          return (
            <>
              {cards.slice(0, 3)}
              <MobileMore more="اعرض الطرق التسع الأخرى" less="اعرض أقل" className="grid gap-3 pb-3">
                {cards.slice(3)}
              </MobileMore>
            </>
          );
          })()}
        </div>
      </section>

      {/* ============ 5. Transparency ============ */}
      <section id="transparency" className="container mx-auto px-6 py-14 md:py-20 scroll-mt-24 border-t border-border/60">
        <div className="max-w-4xl mx-auto">
          <SectionHeader
            id="transparency"
            eyebrow="5 · الشفافية"
            title="كيف يُنفق الدعم؟"
            description={
              <>
                ننشر تقريراً دورياً يبيّن أوجه صرف الدعم الذي يصل إلى البرنامج.{" "}
                <span className="group/fact relative inline-block align-middle outline-none" tabIndex={0} role="note">
                  <AboutIcon size={17} className="text-primary translate-y-[2px]" />
                  <span className="absolute bottom-full left-0 sm:left-auto sm:right-0 mb-2 w-[260px] p-3 bg-card border border-border/50 text-foreground text-xs rounded-xl opacity-0 group-hover/fact:opacity-100 group-focus/fact:opacity-100 transition-all pointer-events-none z-50 text-right shadow-lg">
                    <strong className="font-bold text-primary block mb-1">وقت الإنتاج</strong>
                    يتطلّب إنتاج الحلقة الواحدة أكثر من 40 ساعة عمل، تتوزّع على البحث الميداني والتصوير والمونتاج.
                  </span>
                </span>
              </>
            }
          />

          <div className="mt-12">
            <div className="p-8 rounded-2xl bg-card border border-border/60 shadow-deep max-w-2xl mx-auto">
              <h3 className="font-display text-xl text-foreground mb-5">كيف تتوزّع تكلفة الحلقة</h3>
              <div className="space-y-4">
                {[
                  { l: "التصوير والمعدّات", v: 38, tooltip: "فريق التصوير واستئجار الكاميرات والعدسات." },
                  { l: "المونتاج وتلوين الصورة", v: 32, tooltip: "أجهزة المونتاج وتراخيص البرامج ومعالجة ألوان الصورة." },
                  { l: "إدارة الإنتاج والإخراج", v: 20, tooltip: "إعداد الحلقة وتنسيق مواعيد التصوير وعمل الفريق." },
                  { l: "البحث الميداني والتنقّلات", v: 10, tooltip: "التنقّل إلى القرى وأطراف المدينة للقاء كبار السن وجمع المعلومات." },
                ].map((row) => (
                  <div key={row.l}>
                    <div className="flex justify-between text-xs mb-1.5 gap-3">
                      <span className="text-foreground/80 font-semibold group/tooltip relative cursor-help outline-none" tabIndex={0}>
                        <span className="border-b border-dashed border-primary/50">{row.l}</span>
                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-foreground text-background text-[10px] rounded opacity-0 group-hover/tooltip:opacity-100 group-focus/tooltip:opacity-100 transition-opacity pointer-events-none z-50 text-center shadow-md">
                          {row.tooltip}
                        </span>
                      </span>
                      <span className="font-bold text-primary shrink-0">
                        <AnimatedCounter from={0} to={row.v} formatter={(v) => `${Math.round(v)}%`} />
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        whileInView={{ width: `${row.v}%` }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        viewport={{ once: true }}
                        className="h-full bg-gradient-warm" 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ============ Final CTA ============ */}
      <section className="container mx-auto px-6 py-24">
        <div className="max-w-3xl mx-auto text-center p-12 rounded-3xl bg-gradient-warm shadow-deep relative overflow-hidden group">
          <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
          <h3 className="font-display text-3xl md:text-4xl text-primary-foreground mb-4 relative z-10">
            شارك في حفظ ذاكرة إربد
          </h3>
          <p className="text-primary-foreground/90 text-base mb-7 leading-relaxed relative z-10">
            اكتب إلينا بما تودّ أن تقدّمه، ونرتّب معك ما يناسب وقتك وإمكاناتك.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
            <div className="relative group/glow">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-primary via-background to-primary rounded-full blur opacity-30 group-hover/glow:opacity-75 transition duration-1000 group-hover/glow:duration-200 animate-tilt"></div>
              <a
                href={`mailto:${contactEmail}?subject=أودّ المساهمة في ناس إربد`}
                className="relative inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-background text-foreground text-sm font-bold hover:bg-background/90 elastic-move group/btn hover:scale-105"
              >
                <ContactIcon size={18} className="text-primary transition-transform duration-300 group-hover/btn:scale-125 group-hover/btn:animate-pulse" />
                <span>راسلنا</span>
                
                {/* Email tooltip on hover */}
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-max text-center text-[11px] text-primary-foreground/90 bg-background/20 backdrop-blur-sm rounded-md py-1.5 px-3 opacity-0 group-hover/btn:opacity-100 transition-all pointer-events-none font-sans tracking-wider" dir="ltr">
                  {contactEmail}
                  <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-background/20" />
                </span>
              </a>
            </div>
            
            <div className="relative">
              <button
                onClick={copyEmail}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full border border-primary-foreground/30 text-primary-foreground text-sm font-bold hover:bg-primary-foreground/10 transition"
              >
                {emailCopied ? <Check size={16} /> : <ShareIcon size={18} />}
                {emailCopied ? "تم النسخ" : "انسخ عنوان البريد"}
              </button>
              <AnimatePresence>
                {emailCopied && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-48 text-center text-[11px] text-primary-foreground/80 bg-background/20 backdrop-blur-sm rounded py-1 px-2 pointer-events-none"
                  >
                    يمكنك الآن لصقه في تطبيق البريد الخاص بك
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ eyebrow, title, description, id }: { eyebrow: string; title: string; description: React.ReactNode; id?: string }) {
  const [copied, setCopied] = useState(false);

  const copyAnchor = () => {
    if (!id) return;
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("تم نسخ رابط القسم المباشر");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto text-center group">
      <span className="block text-xs font-bold text-primary tracking-widest mb-3">{eyebrow}</span>
      <h2 className="font-display text-3xl md:text-5xl mb-4 text-foreground relative flex items-center justify-center gap-3">
        {title}
        {id && (
          <button 
            onClick={copyAnchor}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-full hover:bg-secondary/50 text-muted-foreground hover:text-primary"
            title="انسخ رابط هذا القسم"
          >
            {copied ? <Check size={20} className="text-green-500" /> : <ShareIcon size={21} />}
          </button>
        )}
      </h2>
      <div className="text-base text-muted-foreground leading-relaxed">{description}</div>
    </div>
  );
}
