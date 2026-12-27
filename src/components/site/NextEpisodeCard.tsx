import { useId, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ChevronDown, Clapperboard } from "lucide-react";
import { Noon } from "@/components/site/Brand";
import { RemindMe } from "@/components/site/RemindMe";
import { BlurImage } from "@/components/ui/blur-image";
import { coverSrcSet } from "@/lib/covers";
import type { NextEpisode } from "@/lib/next-episode";

/** «قريباً»: نبضة مرنة هادئة كل بضع ثوانٍ، وتقف لمن طلب تقليل الحركة. */
function SoonBadge({ className }: { className: string }) {
  const still = useReducedMotion();
  return (
    <motion.span
      className={`inline-block rounded-full bg-card font-display font-bold text-primary ${className}`}
      animate={still ? undefined : { scale: [1, 1.14, 0.94, 1.06, 0.98, 1], rotate: [0, -3, 2, -1, 0, 0] }}
      transition={{ duration: 1, ease: "easeInOut", repeat: Infinity, repeatDelay: 2.8 }}
    >
      قريباً
    </motion.span>
  );
}

/** «قريباً» التي تنتقل بين العنوان والصورة: زنبرك ناعم بارتداد صغير، فلا تخرج من البطاقة. */
function FlyingSoon({ id, className }: { id: string; className: string }) {
  const still = useReducedMotion();
  return (
    <motion.span
      layoutId={id}
      className="relative z-10 inline-block"
      transition={still ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 16.5 }}
    >
      <SoonBadge className={className} />
    </motion.span>
  );
}

/**
 * تشويقة الحلقة القادمة: لا رابط، فقط «قريباً» وزر التذكير بالإيميل، لأن الحلقة لم تُنشر بعد.
 * tile = بشكل بطاقات الأرشيف، wide = بعرض السطر.
 */
export function NextEpisodeCard({ next, layout = "wide", remind = true }: { next: NextEpisode; layout?: "wide" | "tile"; remind?: boolean }) {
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
          <SoonBadge className="px-6 py-2 text-lg shadow-lg" />
        </span>
      </div>
      <div className={wide ? "relative flex flex-col justify-center overflow-hidden p-5 md:p-8 lg:pl-36" : "p-5"}>
        {wide && <div className="pattern-noon-col absolute inset-y-3 left-5 hidden w-[91px] lg:block" aria-hidden="true" />}
        <span className="text-xs font-bold tracking-widest text-gold">
          الحلقة القادمة{next.when && ` · ${next.when}`}
        </span>
        <h2 className={`mt-2 font-display leading-tight text-primary-foreground ${wide ? "text-xl md:text-2xl" : "text-xl"}`}>{next.title}</h2>
        {next.teaser && <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">{next.teaser}</p>}
        {remind && <RemindMe />}
      </div>
    </div>
  );
}

/**
 * ما بعد القادمة: «النقطة إنسان». نون نقطتها وجه الضيف؛ بالكبس تنزل النقطة نفسها
 * من الحرف وتكبر حتى تصير الصورة كاملة، ويبقى مكانها محفوظاً في النون.
 * الصورة عنصر واحد في الحالتين، والحركة والقياسات في styles.css (.dot-drop).
 * يوضع مباشرة تحت NextEpisodeCard بدون فراغ.
 */
export function LaterEpisodeHint({ next }: { next: NextEpisode }) {
  const [open, setOpen] = useState(false);
  const still = useReducedMotion();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { once: true, amount: 0.8 });

  const head = (
    <>
      <Noon className="dot-drop-noon shrink-0">
        {next.cover ? (
          <span className="block h-full w-full rounded-full border-2 border-dashed border-primary/60" />
        ) : (
          <span className="block h-full w-full rounded-full bg-primary" />
        )}
      </Noon>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-x-6 gap-y-2.5 self-center sm:flex-row sm:items-center sm:justify-between">
        <span className="min-w-0">
          <span className="block text-xs font-bold tracking-widest text-primary">وبعدها…{next.when && ` · ${next.when}`}</span>
          <span className="mt-1 flex items-center gap-3 font-display text-2xl font-bold leading-snug text-primary md:text-4xl">
            {next.title}
            {!open && <FlyingSoon id={`${id}-soon`} className="px-4 py-1 text-sm shadow-sm md:text-base" />}
          </span>
        </span>
        {next.cover && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-sm font-bold text-primary shadow-sm">
            {open ? "أغلق الحكاية" : "استكشف الحكاية"}
            <ChevronDown size={16} className="fold-chevron" data-open={open} aria-hidden="true" />
          </span>
        )}
      </span>
    </>
  );

  if (!next.cover) {
    return (
      <div className="dot-drop mx-4 rounded-b-2xl shadow-sm md:mx-14">
        <div className="dot-drop-head">{head}</div>
      </div>
    );
  }

  return (
    <div ref={root} data-open={open} className="dot-drop relative mx-4 overflow-hidden rounded-b-2xl shadow-sm md:mx-14">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="dot-drop-head cursor-pointer text-start"
      >
        {head}
      </button>
      <div id={id} className="relative" aria-hidden={!open}>
        {/* قفزة واحدة للنقطة عند أول ظهور، مثل نقطتي الختم */}
        <motion.div
          className="dot-drop-photo"
          animate={seen && !still ? { y: [0, -9, 0, -4, 0] } : undefined}
          transition={{ duration: 0.8, delay: 0.7, ease: "easeOut" }}
        >
          <img
            src={next.cover}
            srcSet={coverSrcSet(next.cover)}
            sizes="(min-width: 1024px) 384px, 288px"
            alt={`صورة الحلقة التي بعدها ${next.title}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
          {open && (
            <span className="absolute bottom-3 left-3">
              <FlyingSoon id={`${id}-soon`} className="px-5 py-1.5 text-base shadow-lg" />
            </span>
          )}
        </motion.div>
        <div className="dot-drop-body">
          <div className="min-h-0 overflow-hidden">
            <div className="dot-drop-inner sm:flex">
              <div className="dot-drop-space shrink-0" />
              <div className="dot-drop-text relative flex flex-1 flex-col justify-center pt-5 sm:px-8 sm:pt-0 lg:pl-[214px] xl:pl-[313px]">
                <div className="pattern-noon-field absolute inset-y-0 left-0 hidden w-[182px] lg:block xl:w-[273px]" aria-hidden="true" />
                <span className="text-xs font-bold tracking-widest text-primary">بعد الحلقة القادمة</span>
                <p className="mt-2 font-display text-lg leading-relaxed text-foreground md:text-2xl md:leading-relaxed">
                  {next.teaser || "الاسم والحكاية نتركهما للحلقة."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
