import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { coverThumb } from "@/lib/covers";
import { HERO_NOON, STAMP, WORDMARK } from "@/lib/brand-paths";
import kiosk from "@/assets/faces/kiosk.webp";
import shabbar from "@/assets/faces/shabbar.webp";
import abuShtaya from "@/assets/faces/abu-shtaya.webp";
import kamal from "@/assets/faces/kamal.webp";
import altal from "@/assets/faces/altal.webp";

const FACES = [shabbar, kiosk, abuShtaya, kamal, altal];
const FACE_MS = 3600;

/** الاسم بسطر واحد: للهيدر والفوتر. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox={WORDMARK.viewBox} className={className} fill="currentColor" role="img" aria-label="ناس إربد">
      <path transform={WORDMARK.shift} d={WORDMARK.d} />
    </svg>
  );
}

/** الختم، يُكتب أمام المشاهد: النقطتان تدخلان مشياً، ثم تُكتب الحروف حولهما. */
export function StampReveal({ className }: { className?: string }) {
  const dots = STAMP.parts.filter((p) => p.dot).length;
  return (
    <svg viewBox={STAMP.viewBox} className={className} fill="currentColor" overflow="visible" aria-hidden="true">
      <g transform={STAMP.shift}>
        {STAMP.parts.map((part, i) =>
          part.dot ? (
            <motion.path
              key={i}
              d={part.d}
              initial={{ x: 130, opacity: 0 }}
              animate={{ x: 0, y: [0, -14, 0, -8, 0], opacity: 1 }}
              transition={{ duration: 0.7, delay: i * 0.12, ease: "easeOut" }}
            />
          ) : (
            <motion.path
              key={i}
              d={part.d}
              initial={{ clipPath: "inset(0% 0% 0% 100%)" }}
              animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
              transition={{ duration: 0.32, delay: 0.75 + (i - dots) * 0.13, ease: [0.22, 1, 0.36, 1] }}
            />
          ),
        )}
      </g>
    </svg>
  );
}

/** نون فارغة. ما يوضع داخلها يحلّ محل نقطتها. */
export function Noon({ className, label, children }: { className?: string; label?: string; children: ReactNode }) {
  return (
    <div className={cn("relative aspect-[180/184] text-primary", className)} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <svg viewBox={HERO_NOON.viewBox} className="absolute inset-0 h-full w-full" fill="currentColor" aria-hidden="true">
        <path transform={HERO_NOON.shift} d={HERO_NOON.d} />
      </svg>
      <div className="absolute aspect-square" style={HERO_NOON.dot}>{children}</div>
    </div>
  );
}

/** نقطة ذهبية فيها أيقونة أو رمز */
export function NoonDot({ children }: { children: ReactNode }) {
  return <div className="flex h-full w-full items-center justify-center rounded-full bg-gold text-primary">{children}</div>;
}

/** مكان الوجه في غلاف كل حلقة: [س، ص، قطر الدائرة]، نسبةً لعرض الصورة وارتفاعها وعرضها. */
const FACE_FOCUS: Record<string, [number, number, number]> = {
  "saroukis-baker": [0.28, 0.27, 0.42],
  "om-mohammad-masreyya": [0.58, 0.36, 0.42],
  qadri: [0.44, 0.4, 0.56],
  dalqamouni: [0.55, 0.33, 0.42],
  darkal: [0.49, 0.3, 0.4],
  "cinema-street-hawazen": [0.49, 0.41, 0.62],
  "zaraini-kiosk": [0.43, 0.4, 0.46],
  shabbar: [0.48, 0.34, 0.56],
  kamal: [0.45, 0.42, 0.64],
  abushtaya: [0.47, 0.44, 0.52],
  altal: [0.47, 0.41, 0.54],
  "irbid-cultural-kiosk": [0.53, 0.3, 0.44],
};
const DEFAULT_FOCUS: [number, number, number] = [0.49, 0.38, 0.56];

type Guest = { slug: string; cover_image_url?: string | null; youtube_id?: string | null };

function guestCover(g: Guest, width: number) {
  return coverThumb(g.cover_image_url, width) ?? (g.youtube_id ? `https://img.youtube.com/vi/${g.youtube_id}/hqdefault.jpg` : null);
}

export const faceFocus = (slug: string) => FACE_FOCUS[slug] ?? DEFAULT_FOCUS;

/** وجه الضيف، مقصوصاً من غلاف حلقته بدائرة */
function faceStyle(slug: string) {
  const [x, y, d] = faceFocus(slug);
  return { position: "absolute", left: "50%", top: "50%", width: `${100 / d}%`, maxWidth: "none", height: "auto", transform: `translate(${-x * 100}%, ${-y * 100}%)` } as const;
}

export function GuestNoon({ guest, name, className }: { guest: Guest; name: string; className?: string }) {
  const src = guestCover(guest, 800);
  return (
    <Noon className={className} label={`صورة ${name}`}>
      <div className="relative h-full w-full overflow-hidden rounded-full bg-gold">
        {src && <img src={src} alt="" style={faceStyle(guest.slug)} />}
      </div>
    </Noon>
  );
}

/** النقطة إنسان: نون ثابتة، وضيوف البرنامج يتبدّلون مكان نقطتها. */
export function LivingNoon({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % FACES.length);
    }, FACE_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  // Fetch the next face early, so it never slides in empty
  useEffect(() => {
    new Image().src = FACES[(index + 1) % FACES.length];
  }, [index]);

  return (
    <Noon className={className} label="وجوه من ضيوف ناس إربد">
        <AnimatePresence initial={false}>
          <motion.img
            key={index}
            src={FACES[index]}
            alt=""
            width={360}
            height={360}
            fetchPriority={index === 0 ? "high" : undefined}
            className="absolute inset-0 h-full w-full rounded-full object-cover"
            initial={{ x: "55%", y: "-22%", scale: 0.5, opacity: 0 }}
            animate={{ x: "0%", y: "0%", scale: 1, opacity: 1 }}
            exit={{ x: "-55%", y: "-22%", scale: 0.5, opacity: 0 }}
            transition={{ type: "spring", stiffness: 170, damping: 19, opacity: { duration: 0.25 } }}
          />
        </AnimatePresence>
    </Noon>
  );
}
