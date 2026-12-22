import { useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * طيّ خاص بالموبايل: تحت 768px المحتوى مغلق ويفتح بحركة مرنة خفيفة،
 * وعلى الشاشات الأكبر يظهر كاملاً كما هو. النص يبقى دائماً في الـ HTML.
 * الحركة نفسها في styles.css (.fold).
 */

/** يثبّت العنصر المنقور مكانه على الشاشة أثناء فتح/إغلاق ما فوقه، ويتوقف فور لمس المستخدم للشاشة. */
function keepInPlace(el: HTMLElement, ms = 550) {
  const top = el.getBoundingClientRect().top;
  const start = performance.now();
  let stopped = false;
  const stop = () => {
    stopped = true;
  };
  const events = ["touchstart", "wheel", "keydown"] as const;
  events.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }));
  const tick = () => {
    if (stopped || performance.now() - start > ms) {
      events.forEach((e) => window.removeEventListener(e, stop));
      return;
    }
    const diff = el.getBoundingClientRect().top - top;
    if (Math.abs(diff) >= 1) window.scrollBy({ top: diff, behavior: "instant" });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** مجموعة لا يفتح فيها إلا عنصر واحد. */
export function useFoldGroup(initial: string | null = null) {
  const [openId, setOpenId] = useState<string | null>(initial);
  return {
    setOpenId,
    fold: (id: string) => ({
      open: openId === id,
      onToggle: () => setOpenId((cur) => (cur === id ? null : id)),
    }),
  };
}

interface MobileFoldProps {
  /** اسم القسم لقارئات الشاشة */
  label: string;
  head: ReactNode;
  children: ReactNode;
  open?: boolean;
  onToggle?: () => void;
  className?: string;
  headClassName?: string;
  bodyClassName?: string;
}

export function MobileFold({ label, head, children, open, onToggle, className, headClassName, bodyClassName }: MobileFoldProps) {
  const [ownOpen, setOwnOpen] = useState(false);
  const isOpen = open ?? ownOpen;
  const id = useId();

  return (
    <div className={className}>
      <div className={cn("fold-head relative pe-9 md:pe-0", headClassName)}>
        {head}
        <ChevronDown
          size={20}
          aria-hidden="true"
          data-open={isOpen}
          className="fold-chevron absolute end-0 top-1/2 -mt-2.5 text-primary md:hidden"
        />
        <button
          type="button"
          aria-label={label}
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={(e) => {
            keepInPlace(e.currentTarget);
            if (onToggle) onToggle();
            else setOwnOpen((v) => !v);
          }}
          className="absolute -inset-x-2 -inset-y-3 z-10 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/50 md:hidden"
        />
      </div>
      <div id={id} className="fold" data-open={isOpen}>
        <div className="fold-clip">
          <div className={cn("fold-inner", bodyClassName)}>{children}</div>
        </div>
      </div>
    </div>
  );
}

const PILL =
  "elastic-tap inline-flex items-center gap-2 rounded-full border-2 border-primary/40 px-6 py-2.5 text-sm font-bold text-foreground md:hidden";

/** باقي عناصر شبكة: مطوية على الموبايل، وعلى الكمبيوتر تنضم لنفس الشبكة الأصلية. */
export function MobileMore({ more, less, children, className }: { more: string; less: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="md:contents">
      <div id={id} className="fold fold-flat" data-open={open}>
        <div className="fold-clip">
          <div className={cn("fold-inner", className)}>{children}</div>
        </div>
      </div>
      <div className="flex justify-center md:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          className={PILL}
          onClick={(e) => {
            if (open) keepInPlace(e.currentTarget);
            setOpen(!open);
          }}
        >
          {open ? less : more}
          <ChevronDown size={16} aria-hidden="true" data-open={open} className="fold-chevron" />
        </button>
      </div>
    </div>
  );
}

/** نص طويل: أول أسطره ظاهرة على الموبايل مع تلاشٍ وزر للمتابعة. */
export function MobileReadMore({ text, more, className }: { text: string; more: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  if (text.length <= 340) return <div className={className}>{text}</div>;

  return (
    <div>
      <div
        id={id}
        ref={ref}
        data-open={open}
        // بدون cn: tailwind-merge يحذف leading-* إذا جاء بعده text-*
        className={`read-more ${className ?? ""}`}
        onTransitionEnd={(e) => {
          // بعد الفتح نترك الارتفاع حراً (تكبير الخط، تدوير الشاشة)
          if (e.propertyName === "max-height" && open && ref.current) ref.current.style.maxHeight = "none";
        }}
      >
        {text}
      </div>
      <div className="mt-4 flex justify-center md:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          className={PILL}
          onClick={(e) => {
            const el = ref.current;
            if (!el) return;
            el.style.maxHeight = `${el.scrollHeight}px`;
            if (open) {
              keepInPlace(e.currentTarget);
              void el.offsetHeight; // ثبّت الارتفاع الحالي قبل الإغلاق
              el.style.maxHeight = "";
            }
            setOpen(!open);
          }}
        >
          {open ? "اطوِ النص" : more}
          <ChevronDown size={16} aria-hidden="true" data-open={open} className="fold-chevron" />
        </button>
      </div>
    </div>
  );
}

/** صف يُسحب أفقياً على الموبايل وشبكة عادية على الكمبيوتر (أضف md:grid-cols-*). */
export const SWIPE_ROW =
  "-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pt-2 pb-10 -mb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:mb-0 md:grid md:gap-6 md:overflow-visible md:p-0";
export const SWIPE_ITEM = "w-[78%] shrink-0 snap-start md:w-auto";
