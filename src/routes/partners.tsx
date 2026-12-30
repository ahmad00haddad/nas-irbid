import { ViewsSplit } from "@/components/site/ViewsSplit";
import { LivingNoon } from "@/components/site/Brand";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import { ContactIcon } from "@/components/site/icons";
import { useSiteSettings, DEFAULT_SETTINGS } from "@/lib/site-settings";
import { FadeIn } from "@/components/ui/fade-in";
import { supabase } from "@/integrations/supabase/client";
import { formatCount } from "@/lib/format-count";

const PAGE_URL = "https://nas-irbid.com/partners";
const TITLE = "شركاء ناس إربد · رعاية برنامج وثائقي عن المدينة";
const DESCRIPTION =
  "للشركات والمؤسسات: خيارات رعاية حلقات «ناس إربد» ومواسمه، وأرقام المشاهدة، وضوابط ظهور الرعاة.";

async function fetchReach() {
  const { data, error } = await supabase
    .from("episodes")
    .select("slug,instagram_views,instagram_likes,instagram_shares,facebook_views,facebook_likes,facebook_shares")
    .eq("published", true);
  if (error) throw error;
  return data;
}

export const Route = createFileRoute("/partners")({
  // نفس أرقام الحلقات، فتتحدّث معها. لو تعذّرت القراءة تختفي الأرقام وتبقى الصفحة.
  loader: async () => ({ reach: await fetchReach().catch(() => []) }),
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

const topEpisodes = [
  {
    slug: "om-mohammad-masreyya",
    title: "أم محمد المصرية",
    note: "أربعون عاماً في إربد",
  },
  { slug: "qadri", title: "قدري", note: "سبعون سنة مع التمر الهندي" },
  {
    slug: "saroukis-baker",
    title: "مخبز سركيس",
    note: "خبز الكماج الماوي على الإيدين",
  },
  {
    slug: "cinema-street-hawazen",
    title: "شارع السينما",
    note: "سينما الزهراء وساحة الأفراح",
  },
];

const options = [
  { title: "رعاية مقطع قصير", desc: "بطاقة باسم الراعي في مقطع قصير واحد (ريل)، وذكر اسمه في وصف المنشور." },
  { title: "رعاية حلقة", desc: "يظهر شعار المؤسسة بعد الحلقة على شاشة «بدعم من» وفي الموقع، ويُذكر اسمها في وصف الحلقة." },
  { title: "رعاية موسم", desc: "يظهر اسم المؤسسة في جميع حلقات الموسم وحملة إطلاقه، وتتسلّم تقريراً شاملاً عن الأداء." },
];

const rules = [
  "تظهر الرعاية على شاشة مستقلة من 3 إلى 5 ثوانٍ، وتخلو مشاهد الحلقة من الشعارات.",
  "لكل حلقة راعٍ رئيسي واحد.",
  "يمكنكم اقتراح حكايات وشخصيات، ويبقى القرار التحريري لفريق البرنامج.",
  "محتوى إنساني وتراثي، بعيد عن السياسة والجدل.",
];

function PartnersPage() {
  const { reach } = Route.useLoaderData();
  const sum = (key: "views" | "likes" | "shares") =>
    reach.reduce((total, ep) => total + (ep[`instagram_${key}`] ?? 0) + (ep[`facebook_${key}`] ?? 0), 0);
  const facebookViews = reach.reduce((total, ep) => total + (ep.facebook_views ?? 0), 0);
  const stats = [
    { value: sum("views"), label: "مشاهدة" },
    { value: sum("likes"), label: "إعجاب" },
    { value: sum("shares"), label: "مشاركة" },
  ];
  const counted = reach.filter((ep) => ep.instagram_views).length;
  const viewsOf = (slug: string) => {
    const ep = reach.find((e) => e.slug === slug);
    return ep && (ep.instagram_views ?? 0) + (ep.facebook_views ?? 0);
  };
  const { data } = useSiteSettings();
  const email = (data ?? DEFAULT_SETTINGS).contact_email;
  const mailto = `mailto:${email}?subject=${encodeURIComponent("شراكة مع ناس إربد")}`;

  return (
    <div className="container mx-auto px-6 py-20">
      <FadeIn lead className="mx-auto max-w-3xl text-center">
        <LivingNoon className="mx-auto mb-6 w-16 md:w-20" />
        <h1 className="mb-5 font-display text-4xl leading-[1.5] text-foreground md:text-6xl md:leading-[1.4]">
          شاركونا في <span className="text-gradient-gold">توثيق إربد</span>
        </h1>
        <p className="text-lg leading-loose text-muted-foreground">
          «ناس إربد» سلسلة وثائقية مستقلة عن حرف المدينة ومقاهيها وعائلاتها، بصوت أهلها. رعايتكم تعني
          حلقة جديدة تُصوَّر وتُحفظ، ويقترن اسمكم بها على الموقع والمنصات.
        </p>
      </FadeIn>

      {counted > 0 && (
        <section aria-labelledby="reach" className="mx-auto mt-16 max-w-4xl">
          <h2 id="reach" className="sr-only">
            «ناس إربد» بالأرقام
          </h2>
          <dl className="grid grid-cols-3 gap-3 sm:gap-6">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex flex-col-reverse rounded-2xl border border-border/60 bg-card px-2 py-4 text-center sm:p-7"
              >
                <dt className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.label}</dt>
                <dd className="whitespace-nowrap font-display text-xl text-gradient-gold sm:text-4xl">
                  {formatCount(s.value)}
                </dd>
              </div>
            ))}
          </dl>
          <ViewsSplit instagram={sum("views") - facebookViews} facebook={facebookViews} className="mx-auto mt-3" />
          <p className="mt-3 text-center text-xs text-muted-foreground">
            حصيلة {counted} حلقة على إنستغرام وفيسبوك، من دون إعلانات مدفوعة.
          </p>
        </section>
      )}

      <section aria-labelledby="watch" className="mx-auto mt-20 max-w-4xl">
        <h2 id="watch" className="mb-8 text-center font-display text-3xl text-foreground">
          حلقات مختارة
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
              {!!viewsOf(ep.slug) && (
                <span className="shrink-0 font-bold text-primary">
                  {formatCount(viewsOf(ep.slug)!)}
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="options" className="mx-auto mt-20 max-w-5xl">
        <h2 id="options" className="mb-8 text-center font-display text-3xl text-foreground">
          خيارات الرعاية
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {options.map((o) => (
            <div key={o.title} className="rounded-2xl border border-border/60 bg-card p-7">
              <h3 className="mb-3 font-display text-xl text-gradient-gold">{o.title}</h3>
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
          لنبدأ الحديث
        </h2>
        <p className="mb-8 leading-loose text-muted-foreground">
          أخبرونا عن مؤسستكم وما يهمّها في إربد، نرسل إليكم الملف التعريفي ونقترح الرعاية المناسبة.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={mailto}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-warm px-8 py-3.5 font-bold text-primary-foreground shadow-glow transition hover:opacity-90"
          >
            <ContactIcon size={20} />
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
