import { useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Clapperboard } from "lucide-react";
import { BlurImage } from "@/components/ui/blur-image";
import { coverSrcSet } from "@/lib/covers";
import { elastic } from "@/lib/motion";
import type { NextEpisode } from "@/lib/next-episode";

/**
 * تشويقة الحلقة القادمة: لا رابط ولا زر، فقط «قريباً»، لأن الحلقة لم تُنشر بعد.
 * tile = بشكل بطاقات الأرشيف، wide = بعرض السطر.
 */
export function NextEpisodeCard({ next, layout = "wide" }: { next: NextEpisode; layout?: "wide" | "tile" }) {
  const wide = layout === "wide";

  return (
    <div className={`cursor-default overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-lg ${wide ? "grid sm:grid-cols-[1fr_1.4fr]" : "h-full"}`}>
      <div className={`relative overflow-hidden bg-secondary ${wide ? "aspect-video sm:aspect-auto sm:min-h-64" : "aspect-[4/3]"}`}>
        {next.cover ? (
          // absolute: الصورة تملأ ارتفاع البطاقة مهما طال النص
          <div className="absolute inset-0">
            <BlurImage
              src={next.cover}
              srcSet={coverSrcSet(next.cover)}
              sizes="(max-width: 768px) 100vw, 460px"
              alt={`صورة الحلقة القادمة ${next.title}`}
              width={480}
              height={wide ? 270 : 360}
              className={`h-full w-full object-cover brightness-[0.65] ${wide ? "object-[50%_18%]" : ""}`}
            />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center pattern-geo" aria-hidden="true">
            <Clapperboard className="text-primary/50" size={36} />
          </div>
        )}
        <span className="absolute inset-x-4 bottom-4 flex justify-end">
          <span className="rounded-full bg-card px-6 py-2 font-display text-lg font-bold text-primary shadow-lg">
            قريباً
          </span>
        </span>
      </div>
      <div className={wide ? "relative flex flex-col justify-center overflow-hidden p-5 md:p-8 lg:pl-36" : "p-5"}>
        {wide && <div className="pattern-noon-col absolute inset-y-3 left-5 hidden w-[91px] lg:block" aria-hidden="true" />}
        <span className="text-xs font-bold tracking-widest text-gold">
          الحلقة القادمة{next.when && ` · ${next.when}`}
        </span>
        <h2 className={`mt-2 font-display leading-tight text-primary-foreground ${wide ? "text-xl md:text-2xl" : "text-xl"}`}>{next.title}</h2>
        {next.teaser && <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">{next.teaser}</p>}
      </div>
    </div>
  );
}

/**
 * ما بعد القادمة: طرف بطاقة طالع من تحت البطاقة الكبيرة. بالتأشير (أو اللمس) ينزل
 * بنابض مرن وتظهر صورته كاملة. يوضع مباشرة تحت NextEpisodeCard بدون فراغ.
 */
export function LaterEpisodeHint({ next }: { next: NextEpisode }) {
  const [open, setOpen] = useState(false);
  const pointer = useRef("");
  const still = useReducedMotion();
  const id = useId();

  return (
    <div
      className="mx-4 overflow-hidden rounded-b-2xl border border-t-0 border-primary/15 bg-card shadow-sm md:mx-8"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={(e) => (pointer.current = e.pointerType)}
        onClick={() => {
          // الماوس فتحها بالتأشير أصلاً، فالنقرة لا تغلقها
          setOpen((v) => (pointer.current === "mouse" ? true : !v));
          pointer.current = "";
        }}
        className="flex w-full items-center justify-between gap-3 px-5 py-3 text-start"
      >
        <span className="text-sm text-muted-foreground">
          وبعدها… <span className="font-display text-base text-foreground">{next.title}</span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={still ? { duration: 0 } : elastic} aria-hidden="true">
          <ChevronDown size={18} className="text-primary" />
        </motion.span>
      </button>
      <motion.div
        id={id}
        initial={false}
        animate={{ height: open ? "auto" : 0 }}
        transition={still ? { duration: 0 } : elastic}
        className="overflow-hidden"
        aria-hidden={!open}
      >
        <motion.div
          animate={{ y: open ? 0 : -24, scale: open ? 1 : 0.96, opacity: open ? 1 : 0 }}
          transition={still ? { duration: 0 } : elastic}
          className="grid border-t border-primary/10 bg-card text-foreground sm:grid-cols-[1fr_1.4fr]"
        >
          {next.cover && (
            <div className="relative aspect-[4/5] sm:aspect-auto sm:min-h-72">
              <img
                src={next.cover}
                srcSet={coverSrcSet(next.cover)}
                sizes="(max-width: 768px) 100vw, 460px"
                alt={`صورة الحلقة التي بعدها ${next.title}`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-[50%_18%]"
              />
            </div>
          )}
          <div className="flex flex-col justify-center p-5 md:p-8">
            <span className="text-xs font-bold tracking-widest text-primary">وبعدها{next.when && ` · ${next.when}`}</span>
            <p className="mt-2 font-display text-xl leading-tight text-foreground md:text-2xl">{next.title}</p>
            {next.teaser && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{next.teaser}</p>}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
