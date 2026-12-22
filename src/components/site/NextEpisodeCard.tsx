import { Clapperboard } from "lucide-react";
import { BlurImage } from "@/components/ui/blur-image";
import { coverSrcSet } from "@/lib/covers";
import type { NextEpisode } from "@/lib/next-episode";

/**
 * تشويقة الحلقة القادمة: لا رابط ولا زر، فقط «قريباً»، لأن الحلقة لم تُنشر بعد.
 * tile = بشكل بطاقات الأرشيف، wide = بعرض السطر.
 */
export function NextEpisodeCard({ next, layout = "wide" }: { next: NextEpisode; layout?: "wide" | "tile" }) {
  const wide = layout === "wide";

  return (
    <div className={`cursor-default overflow-hidden rounded-2xl border border-dashed border-primary/40 bg-card ${wide ? "grid sm:grid-cols-[1fr_1.4fr]" : "h-full"}`}>
      <div className={`relative overflow-hidden bg-secondary ${wide ? "aspect-video" : "aspect-[4/3]"}`}>
        {next.cover ? (
          <BlurImage
            src={next.cover}
            srcSet={coverSrcSet(next.cover)}
            sizes="(max-width: 768px) 100vw, 460px"
            alt={`صورة الحلقة القادمة ${next.title}`}
            width={480}
            height={wide ? 270 : 360}
            className="h-full w-full object-cover brightness-[0.65]"
          />
        ) : (
          <div className="flex h-full items-center justify-center pattern-geo" aria-hidden="true">
            <Clapperboard className="text-primary/50" size={36} />
          </div>
        )}
        <span className="absolute inset-x-0 bottom-4 flex justify-center">
          <span className="rounded-full bg-primary px-6 py-2 font-display text-lg font-bold text-primary-foreground shadow-glow">
            قريباً
          </span>
        </span>
      </div>
      <div className={wide ? "flex flex-col justify-center p-5 md:p-8" : "p-5"}>
        <span className="text-xs font-bold tracking-widest text-primary">
          الحلقة القادمة{next.when && ` · ${next.when}`}
        </span>
        <h2 className={`mt-2 font-display leading-tight text-foreground ${wide ? "text-xl md:text-2xl" : "text-xl"}`}>{next.title}</h2>
        {next.teaser && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{next.teaser}</p>}
      </div>
    </div>
  );
}
