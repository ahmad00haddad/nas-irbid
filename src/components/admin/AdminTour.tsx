import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { X, ArrowLeft, ArrowRight, Compass } from "lucide-react";

type Step = { target: string; title: string; body: string; touchBody?: string };

const STEPS: Step[] = [
  { target: "[data-tour='nav']", title: "قائمة الأقسام", body: "تنقّل بين الحلقات والاقتراحات وبنك الأسئلة والرسائل. الأرقام الحمراء تعني عناصر جديدة تنتظر مراجعتك." },
  { target: "[data-tour='stats']", title: "المؤشرات السريعة", body: "لمحة فورية عن حالة الموقع: المنشور والمسودّات والوارد الجديد. اضغط أي بطاقة للانتقال لقسمها." },
  { target: "[data-tour='activity']", title: "أحدث النشاطات", body: "آخر ما وصلك من رسائل واقتراحات وآخر ما أضفته من حلقات، مرتّبة بالأحدث." },
  { target: "[data-tour='quick']", title: "إجراءات سريعة", body: "اختصارات لأكثر ما تفعله يومياً: إضافة حلقة، تعديل نصوص الموقع، ومعاينة الموقع كما يراه الزوّار." },
  { target: "[data-tour='palette']", title: "البحث السريع", body: "اضغط Ctrl+K (أو ⌘K) في أي لحظة للقفز إلى أي قسم دون استخدام الفأرة.", touchBody: "اضغط زر «بحث سريع» في أي لحظة للقفز إلى أي قسم." },
];

const KEY = "nas-irbid-admin-tour-v1";
// الحسابات الأقدم من هذا التاريخ تعرف اللوحة: لا تظهر لها الجولة تلقائياً
const TOUR_SINCE = Date.parse("2026-12-26T00:00:00Z");
const HEADER_SPACE = 96;

function hasSeenTour(user: User) {
  if (user.user_metadata?.admin_tour_seen) return true;
  if (Date.parse(user.created_at) < TOUR_SINCE) return true;
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

// تُحفظ لحظة الظهور لا عند الإغلاق، وعلى الحساب نفسه لتشمل كل الأجهزة
function markTourSeen() {
  try { localStorage.setItem(KEY, "done"); } catch { /* التخزين مغلق: يكفي الحفظ على الحساب */ }
  supabase.auth.updateUser({ data: { admin_tour_seen: true } })
    .then(({ error }) => { if (error) console.error(error); })
    .catch(console.error);
}

/** `user` من السيرفر (beforeLoad) لا من الجلسة المحفوظة، فقد تكون قديمة على جهاز آخر. */
export function AdminTour({ user, autoStart }: { user: User; autoStart: boolean }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [steps, setSteps] = useState<Step[]>([]);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const start = useCallback(() => {
    // بعض الأهداف موجودة في صفحة «نظرة عامة» فقط
    const available = STEPS.filter((s) => document.querySelector(s.target));
    if (!available.length) return false;
    setSteps(available);
    setI(0);
    setOpen(true);
    return true;
  }, []);

  useEffect(() => {
    if (!autoStart || hasSeenTour(user)) return;
    const t = setTimeout(() => { if (start()) markTourSeen(); }, 700);
    return () => clearTimeout(t);
  }, [autoStart, user, start]);

  useEffect(() => {
    window.addEventListener("admin-tour:start", start);
    return () => window.removeEventListener("admin-tour:start", start);
  }, [start]);

  const target = steps[i]?.target;

  useLayoutEffect(() => {
    if (!open || !target) return;
    const el = document.querySelector(target);
    if (!el) { setRect(null); return; }
    const measure = () => setRect(el.getBoundingClientRect());

    // تمرير مرة واحدة لكل خطوة؛ بعدها المستمعات تقيس فقط ولا تعاند إصبع المستخدم
    const r = el.getBoundingClientRect();
    const free = window.innerHeight - HEADER_SPACE - (window.innerWidth < 640 ? 250 : 0);
    const offset = HEADER_SPACE + Math.max(0, (free - r.height) / 2);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: window.scrollY + r.top - offset, behavior: reduce ? "auto" : "smooth" });

    measure();
    const id = setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(id);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, target]);

  const finish = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowLeft") setI((v) => Math.min(steps.length - 1, v + 1));
      if (e.key === "ArrowRight") setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, steps.length]);

  const step = steps[i];
  if (!open || !step) return null;
  const compact = window.innerWidth < 640;
  const pad = 8;
  const top = rect ? rect.top - pad : window.innerHeight / 2 - 60;
  const left = rect ? rect.left - pad : 24;
  const width = rect ? rect.width + pad * 2 : 0;
  const height = rect ? rect.height + pad * 2 : 0;

  // Card placement: below the highlight when there's room, otherwise above.
  const belowSpace = window.innerHeight - (top + height);
  const cardBelow = belowSpace > 220 || !rect;

  // خارج main: الـ filter عليه يجعل fixed يُحسب من الصفحة لا من الشاشة
  return createPortal(
    <div className="fixed inset-0 z-[80] overflow-hidden" role="dialog" aria-label="جولة تعريفية">
      <div className={`absolute inset-0 ${rect ? "" : "bg-background/80"}`} onClick={finish} />

      {rect && (
        <div
          className="absolute rounded-2xl border-2 border-primary pointer-events-none"
          style={{
            top, left, width, height,
            boxShadow: "0 0 0 9999px color-mix(in oklab, var(--background) 72%, transparent), 0 0 40px color-mix(in oklab, var(--primary) 35%, transparent)",
          }}
        />
      )}

      <div
        className="absolute w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-primary/40 bg-card p-5 shadow-deep"
        style={compact ? { insetInline: 16, width: "auto", bottom: "calc(16px + env(safe-area-inset-bottom))" } : {
          top: cardBelow ? top + height + 14 : Math.min(Math.max(16, top - 200), window.innerHeight - 220),
          left: Math.min(Math.max(16, left), window.innerWidth - 368),
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <Compass size={16} className="text-primary" />
            <h3 className="font-display text-lg text-foreground">{step.title}</h3>
          </div>
          <button onClick={finish} aria-label="إغلاق الجولة" className="text-muted-foreground hover:text-foreground">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5">{(compact && step.touchBody) || step.body}</p>

        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            {steps.map((_, idx) => (
              <span key={idx} className={`h-1.5 rounded-full transition-all ${idx === i ? "w-5 bg-primary" : "w-1.5 bg-border"}`} />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {i > 0 && (
              <button onClick={() => setI(i - 1)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border text-xs">
                <ArrowRight size={12} /> السابق
              </button>
            )}
            {i < steps.length - 1 ? (
              <button onClick={() => setI(i + 1)} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                التالي <ArrowLeft size={12} />
              </button>
            ) : (
              <button onClick={finish} className="px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                تمام، فهمت
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function startAdminTour() {
  window.dispatchEvent(new Event("admin-tour:start"));
}
