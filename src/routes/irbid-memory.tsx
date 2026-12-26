import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { MobileFold, useFoldGroup } from "@/components/ui/mobile-fold";
import { PLAYLIST_URL, SITE_URL, episodeSlugs, faq, siteKeywords, themes, topicEpisodes } from "@/lib/seo-topics";

const TITLE = "ذاكرة إربد · مهن وأماكن وحكايات أهلها · ناس إربد";
const DESC =
  "دليل إلى ذاكرة إربد القديمة من حلقات ناس إربد: مخبز حارة البارحة، العطارة في شارع الهاشمي، مقهى الكمال، سينما الزهراء، ديوان التل، الدحنون والتمر الهندي وحكايات الناس.";

/** الحلقات التي لها صفحة تظهر هنا فقط بعد نشرها، حتى لا يفتح الرابط على ٤٠٤ */
async function fetchVisibleTopicIds() {
  const { data, error } = await supabase.from("episodes").select("slug").eq("published", true);
  const live = error ? null : new Set(data.map((e) => e.slug));
  return topicEpisodes
    .filter((e) => !live || !episodeSlugs[e.youtubeId] || live.has(episodeSlugs[e.youtubeId]))
    .map((e) => e.youtubeId);
}

export const Route = createFileRoute("/irbid-memory")({
  component: IrbidMemoryPage,
  loader: async () => ({ ids: await fetchVisibleTopicIds() }),
  head: ({ loaderData }) => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: siteKeywords.join("، ") },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/irbid-memory` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/irbid-memory` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "FAQPage",
              mainEntity: faq.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
            {
              "@type": "ItemList",
              name: "حلقات ناس إربد",
              itemListElement: topicEpisodes.filter((e) => loaderData?.ids.includes(e.youtubeId)).map((e, i) => ({
                "@type": "ListItem",
                position: i + 1,
                url: episodeSlugs[e.youtubeId] ? `${SITE_URL}/episodes/${episodeSlugs[e.youtubeId]}` : `https://www.youtube.com/watch?v=${e.youtubeId}`,
                name: e.title,
              })),
            },
          ],
        }),
      },
    ],
  }),
});

function IrbidMemoryPage() {
  const { fold } = useFoldGroup();
  const { ids } = Route.useLoaderData();

  return (
    <div className="container mx-auto max-w-4xl px-6 py-14 md:py-20">
      <header className="mb-10 md:mb-14 text-center">
        <h1 className="font-display text-4xl leading-[1.6] text-foreground md:text-5xl">
          ذاكرة إربد: مهن وأماكن وحكايات أهلها
        </h1>
        <p className="mx-auto mt-5 max-w-2xl leading-loose text-muted-foreground">
          في هذا الدليل نجمع ما يرويه ضيوف «ناس إربد» عن مهن المدينة وأماكنها وأهلها: من مخبز في حارة البارحة
          وعطّار في شارع الهاشمي، إلى مقهى الكمال وسينما الزهراء وديوان التل. لكلّ حكاية خلاصتها.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/episodes" className="rounded-full bg-gradient-warm px-7 py-3 font-bold text-primary-foreground shadow-glow">
            أرشيف الحلقات
          </Link>
          <Link to="/map" className="rounded-full border-2 border-primary/40 px-7 py-3 font-bold text-foreground hover:bg-primary/10">
            خريطة الحكايات
          </Link>
        </div>
      </header>

      {themes.map((theme) => {
        const items = topicEpisodes.filter((e) => e.theme === theme && ids.includes(e.youtubeId));
        if (!items.length) return null;
        return (
          <section key={theme} className="mb-9 md:mb-14">
            <h2 className="mb-4 md:mb-6 font-display text-3xl leading-[1.6] text-foreground">{theme} في إربد</h2>
            <div className="space-y-3 md:space-y-8">
              {items.map((e) => (
                <article key={e.youtubeId} className="rounded-2xl border border-border/60 bg-card px-5 py-4 md:p-6">
                  <MobileFold
                    label={e.title}
                    {...fold(e.youtubeId)}
                    head={<h3 className="font-display text-lg leading-[1.7] text-foreground md:text-2xl">{e.title}</h3>}
                  >
                  <p className="mt-3 leading-loose text-muted-foreground">{e.summary}</p>
                  <ul className="mt-4 flex flex-wrap gap-2" aria-label="كلمات مفتاحية">
                    {e.keywords.map((k) => (
                      <li key={k} className="rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">
                        {k}
                      </li>
                    ))}
                  </ul>
                  {episodeSlugs[e.youtubeId] ? (
                    <Link
                      to="/episodes/$slug"
                      params={{ slug: episodeSlugs[e.youtubeId] }}
                      className="mt-4 inline-block font-bold text-primary hover:underline"
                    >
                      انتقل إلى الحلقة
                    </Link>
                  ) : (
                    <a
                      href={`https://www.youtube.com/watch?v=${e.youtubeId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-block font-bold text-primary hover:underline"
                    >
                      شاهد على يوتيوب
                    </a>
                  )}
                  </MobileFold>
                </article>
              ))}
            </div>
          </section>
        );
      })}

      <section className="mb-10 md:mb-14">
        <h2 className="mb-4 md:mb-6 font-display text-3xl leading-[1.6] text-foreground">أسئلة شائعة عن ناس إربد</h2>
        <div className="divide-y divide-border/50 md:space-y-6 md:divide-y-0">
          {faq.map((f) => (
            <MobileFold
              key={f.q}
              label={f.q}
              {...fold(f.q)}
              className="py-4 md:py-0"
              head={<h3 className="font-bold text-foreground">{f.q}</h3>}
            >
              <p className="pt-2 leading-loose text-muted-foreground">{f.a}</p>
            </MobileFold>
          ))}
        </div>
      </section>

      <p className="text-center text-muted-foreground">
        جميع الحلقات في{" "}
        <a href={PLAYLIST_URL} target="_blank" rel="noreferrer" className="font-bold text-primary hover:underline">
          قائمة «ناس إربد» على يوتيوب
        </a>
        .
      </p>
    </div>
  );
}
