import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Handshake, Mail } from "lucide-react";
import { useSiteSettings, DEFAULT_SETTINGS } from "@/lib/site-settings";
import { FadeIn } from "@/components/ui/fade-in";

const PAGE_URL = "https://nas-irbid.com/partners";
const TITLE = "شركاء ناس إربد · رعاية برنامج وثائقي عن المدينة";
const DESCRIPTION =
  "للشركات والمؤسسات: كيف ترعى حلقة أو موسماً من ناس إربد، وكيف يظهر اسمك، وما الذي وصل إليه البرنامج حتى الآن.";

export const Route = createFileRoute("/partners")({
  component: PartnersPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
});

// أرقام أول 11 حلقة على السوشال ميديا، كما في الملف التعريفي للبرنامج.
const stats = [
  { value: "2.5M", label: "مشاهدة" },
  { value: "97.8K", label: "إعجاب" },
  { value: "713K", label: "أعلى حلقة" },
];

const topEpisodes = [
  {
    slug: "om-mohammad-masreyya",
    title: "أم محمد المصرية",
    note: "أربعون عاماً في إربد",
    views: "713K",
  },
  { slug: "qadri", title: "قدري", note: "سبعون سنة مع التمر الهندي", views: "464K" },
  {
    slug: "saroukis-baker",
    title: "مخبز سركيس",
    note: "خبز الكماج الماوي على الإيدين",
    views: "334K",
  },
  {
    slug: "cinema-street-hawazen",
    title: "شارع السينما",
    note: "سينما الزهراء وساحة الأفراح",
    views: "250K",
  },
];

const options = [
  { title: "رعاية ريل", desc: "بطاقة رعاية في ريل واحد، وذكر في وصف المنشور." },
  { title: "رعاية حلقة", desc: "شاشة «بدعم من» بعد الحلقة، وذكر في الوصف، وشعار على الموقع." },
  { title: "رعاية موسم", desc: "ظهور في كل حلقات الموسم وحملة إطلاقه، مع تقرير أداء شامل." },
];

const rules = [
  "شاشة مستقلة من 3 إلى 5 ثوانٍ، ولا شعار داخل المشاهد أثناء السرد.",
  "راعٍ رئيسي واحد لكل حلقة.",
  "القرار التحريري يبقى لفريق البرنامج، ويمكنكم اقتراح قصص وشخصيات.",
  "محتوى إنساني وتراثي، بلا سياسة ولا جدل.",
];

function PartnersPage() {
  const { data } = useSiteSettings();
  const email = (data ?? DEFAULT_SETTINGS).contact_email;
  const mailto = `mailto:${email}?subject=${encodeURIComponent("شراكة مع ناس إربد")}`;

  return (
    <div className="container mx-auto px-6 py-20">
      <FadeIn className="mx-auto max-w-3xl text-center">
        <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-warm shadow-glow">
          <Handshake size={28} className="text-primary-foreground" aria-hidden="true" />
        </div>
        <h1 className="mb-5 font-display text-4xl leading-[1.5] text-foreground md:text-6xl md:leading-[1.4]">
          كونوا شركاء في <span className="text-gradient-gold">ذاكرة إربد</span>
        </h1>
        <p className="text-lg leading-loose text-muted-foreground">
          «ناس إربد» برنامج وثائقي مستقل يوثّق حرف المدينة ومقاهيها وعائلاتها بصوت أهلها. رعايتكم
          تعني حلقة جديدة تُصوَّر وتُحفظ، واسمكم مرتبط بها على الموقع والمنصات.
        </p>
      </FadeIn>

      <section aria-labelledby="reach" className="mx-auto mt-16 max-w-4xl">
        <h2 id="reach" className="sr-only">
          أرقام البرنامج
        </h2>
        <dl className="grid grid-cols-3 gap-3 sm:gap-6">
          {stats.map((s) => (
            <div
              key={s.label}
              className="flex flex-col-reverse rounded-2xl border border-border/60 bg-card p-4 text-center sm:p-7"
            >
              <dt className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.label}</dt>
              <dd className="font-display text-2xl text-gradient-gold sm:text-4xl" dir="ltr">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          من أول 11 حلقة على السوشال ميديا، بنشر مستقل دون إعلان ممول.
        </p>
      </section>

      <section aria-labelledby="watch" className="mx-auto mt-20 max-w-4xl">
        <h2 id="watch" className="mb-8 text-center font-display text-3xl text-foreground">
          شاهدوا حلقة قبل أن نلتقي
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {topEpisodes.map((ep) => (
            <Link
              key={ep.slug}
              to="/episodes/$slug"
              params={{ slug: ep.slug }}
              className="flex items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card p-5 transition hover:border-primary/50"
            >
              <span>
                <span className="block font-display text-xl text-foreground">{ep.title}</span>
                <span className="text-sm text-muted-foreground">{ep.note}</span>
              </span>
              <span className="shrink-0 font-bold text-primary" dir="ltr">
                {ep.views}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="options" className="mx-auto mt-20 max-w-5xl">
        <h2 id="options" className="mb-8 text-center font-display text-3xl text-foreground">
          أشكال الشراكة
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {options.map((o) => (
            <div key={o.title} className="rounded-2xl border border-border/60 bg-card p-7">
              <h3 className="mb-3 font-display text-2xl text-gradient-gold">{o.title}</h3>
              <p className="text-sm leading-loose text-muted-foreground">{o.desc}</p>
            </div>
          ))}
        </div>
        <ul className="mx-auto mt-8 max-w-3xl space-y-3 rounded-2xl border border-border/50 bg-secondary/30 p-6 text-sm leading-relaxed text-muted-foreground">
          {rules.map((r) => (
            <li key={r} className="flex items-start gap-3">
              <Check size={16} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start" className="mx-auto mt-20 max-w-3xl text-center">
        <h2 id="start" className="mb-4 font-display text-3xl text-foreground">
          نبدأ بلقاء قصير
        </h2>
        <p className="mb-8 leading-loose text-muted-foreground">
          أخبرونا عن مؤسستكم وما يهمّها في المدينة، ونقترح حلقة تناسبها ونرسل لكم الملف التعريفي.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={mailto}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-warm px-8 py-3.5 font-bold text-primary-foreground shadow-glow transition hover:opacity-90"
          >
            <Mail size={18} aria-hidden="true" />
            راسلونا
          </a>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-full border-2 border-primary/40 px-8 py-3.5 font-bold text-foreground transition hover:bg-primary/10"
          >
            نموذج التواصل
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
