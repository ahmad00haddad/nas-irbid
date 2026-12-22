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
    <div className={`cursor-default overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-lg ${wide ? "grid sm:grid-cols-[1fr_1.4fr]" : "h-full"}`}>
      <div className={`relative overflow-hidden bg-secondary ${wide ? "aspect-video" : "aspect-[4/3]"}`}>
        {next.cover ? (
          <BlurImage
            src={next.cover}
            srcSet={coverSrcSet(next.cover)}
            sizes="(max-width: 768px) 100vw, 460px"
            alt={`صورة الحلقة القادمة ${next.title}`}
            width={480}
            height={wide ? 270 : 360}
            className={`h-full w-full object-cover brightness-[0.65] ${wide ? "object-[50%_18%]" : ""}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center pattern-geo" aria-hidden="true">
            <Clapperboard className="text-primary/50" size={36} />
          </div>
        )}
        <span className="absolute inset-x-0 bottom-4 flex justify-center">
          <span className="rounded-full bg-card px-6 py-2 font-display text-lg font-bold text-primary shadow-lg">
            قريباً
          </span>
        </span>
      </div>
      <div className={wide ? "relative flex flex-col justify-center overflow-hidden p-5 md:p-8 lg:pl-32" : "p-5"}>
        {wide && <div className="pattern-noon absolute inset-y-0 left-0 hidden w-24 lg:block" aria-hidden="true" />}
        <span className="text-xs font-bold tracking-widest text-gold">
          الحلقة القادمة{next.when && ` · ${next.when}`}
        </span>
        <h2 className={`mt-2 font-display leading-tight text-primary-foreground ${wide ? "text-xl md:text-2xl" : "text-xl"}`}>{next.title}</h2>
        {next.teaser && <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">{next.teaser}</p>}
      </div>
    </div>
  );
}
