import { createFileRoute } from "@tanstack/react-router";

import { findTopic } from "@/lib/seo-topics";
import { videoMeta } from "@/lib/video-meta";

const BASE_URL = "https://nas-irbid.com";

const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function videoBlock(ep: { youtube_id: string | null; title: string; short_description: string | null; cover_image_url: string | null }) {
  if (!ep.youtube_id) return undefined;
  const topic = findTopic(ep.youtube_id);
  const meta = videoMeta[ep.youtube_id];
  return [
    "    <video:video>",
    `      <video:thumbnail_loc>${xml(ep.cover_image_url ?? `https://img.youtube.com/vi/${ep.youtube_id}/hqdefault.jpg`)}</video:thumbnail_loc>`,
    `      <video:title>${xml(topic?.title ?? ep.title)}</video:title>`,
    `      <video:description>${xml((topic?.summary ?? ep.short_description ?? ep.title).slice(0, 2000))}</video:description>`,
    `      <video:player_loc>https://www.youtube.com/embed/${ep.youtube_id}</video:player_loc>`,
    meta ? `      <video:duration>${meta.seconds}</video:duration>` : null,
    meta ? `      <video:publication_date>${meta.uploaded}</video:publication_date>` : null,
    "    </video:video>",
  ].filter(Boolean).join("\n");
}

type SitemapEntry = {
  path: string;
  lastmod?: string;
  changefreq: "weekly" | "monthly";
  priority: string;
  video?: string;
};

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/episodes", changefreq: "weekly", priority: "0.9" },
          { path: "/irbid-memory", changefreq: "monthly", priority: "0.9" },
          { path: "/map", changefreq: "monthly", priority: "0.7" },
          { path: "/about", changefreq: "monthly", priority: "0.8" },
          { path: "/partners", changefreq: "monthly", priority: "0.7" },
          { path: "/suggest", changefreq: "monthly", priority: "0.6" },
          { path: "/ask", changefreq: "monthly", priority: "0.6" },
        ];

        const url = process.env.SUPABASE_URL;
        const key = process.env.SUPABASE_PUBLISHABLE_KEY;
        if (url && key) {
          const response = await fetch(`${url}/rest/v1/episodes?select=slug,updated_at,youtube_id,title,short_description,cover_image_url&published=eq.true`, {
            headers: { apikey: key, Authorization: `Bearer ${key}` },
          });
          if (response.ok) {
            const episodes = await response.json() as Array<{
              slug: string; updated_at: string | null; youtube_id: string | null;
              title: string; short_description: string | null; cover_image_url: string | null;
            }>;
            episodes.forEach((episode) => entries.push({
              path: `/episodes/${encodeURIComponent(episode.slug)}`,
              lastmod: episode.updated_at ?? undefined,
              changefreq: "monthly",
              priority: "0.8",
              video: videoBlock(episode),
            }));
          }
        }

        const urls = entries.map((entry) => [
          "  <url>",
          `    <loc>${BASE_URL}${entry.path}</loc>`,
          entry.lastmod ? `    <lastmod>${entry.lastmod}</lastmod>` : null,
          `    <changefreq>${entry.changefreq}</changefreq>`,
          `    <priority>${entry.priority}</priority>`,
          entry.video ?? null,
          "  </url>",
        ].filter(Boolean).join("\n"));

        return new Response([
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
          ...urls,
          "</urlset>",
        ].join("\n"), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});