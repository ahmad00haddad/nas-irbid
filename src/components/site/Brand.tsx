import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HELD_NOON, STAMP, WORDMARK } from "@/lib/brand-paths";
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
    <div className={`relative aspect-[180/154] ${className ?? ""}`} role="img" aria-label="وجوه من ضيوف ناس إربد">
      <svg viewBox={HELD_NOON.viewBox} className="absolute inset-0 h-full w-full text-primary" fill="currentColor" aria-hidden="true">
        <path transform="translate(0 152)" d={HELD_NOON.d} />
      </svg>
      <div className="absolute left-[16.67%] top-[2.6%] aspect-square w-[66.67%]">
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
      </div>
    </div>
  );
}
