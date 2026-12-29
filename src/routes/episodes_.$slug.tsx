import { createFileRoute, notFound } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { type PublicEpisode } from "@/components/site/PublicEpisodeCard";
import { ErrorState } from "@/components/ui/error-state";
import { findTopic } from "@/lib/seo-topics";
import { videoMeta, isoDuration, uploadDateTime } from "@/lib/video-meta";
import { EpisodePage } from "@/components/site/EpisodePage";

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
              uploadDate: uploadDateTime(video?.uploaded ?? ep.published_at ?? ep.created_at),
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
  return <EpisodePage ep={Route.useLoaderData() as unknown as PublicEpisode & Record<string, any>} />;
}
