import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpenText, Clapperboard, Download, Handshake, Heart, HelpCircle, House, Info,
  LayoutDashboard, Mail, MapPinned, Menu, MessageSquarePlus,
} from "lucide-react";
import { BottomSheet, preloadBottomSheet } from "@/components/ui/bottom-sheet";
import { trackSiteEvent } from "@/components/site/AnalyticsTracker";
import { useAuth } from "@/lib/auth";
import { requestInstall, useInstallMode } from "@/lib/pwa-install";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", label: "الرئيسية", icon: House },
  { to: "/episodes", label: "الحلقات", icon: Clapperboard },
  { to: "/map", label: "الخريطة", icon: MapPinned },
  { to: "/suggest", label: "اقترح", icon: MessageSquarePlus },
] as const;

const more = [
  { to: "/ask", label: "اسأل الضيف", icon: HelpCircle },
  { to: "/irbid-memory", label: "ذاكرة إربد", icon: BookOpenText },
  { to: "/about", label: "عن البرنامج", icon: Info },
  { to: "/partners", label: "للشركات والرعاة", icon: Handshake },
  { to: "/contact", label: "تواصل معنا", icon: Mail },
] as const;

const ROW = "elastic-tap flex min-h-14 items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 text-start text-sm font-bold text-foreground";

/** شريط التنقل العائم للموبايل. المسافة التي يحجزها في --bottom-nav-h (styles.css). */
export function BottomNav() {
  const { pathname } = useLocation();
  const { isEditor } = useAuth();
  const reduceMotion = useReducedMotion();
  const installMode = useInstallMode();
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);

  // نخفي الشريط أثناء الكتابة حتى لا يركب فوق لوحة المفاتيح
  useEffect(() => {
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches("input, textarea, [contenteditable=true]");
    const onIn = (e: FocusEvent) => setTyping(isField(e.target));
    const onOut = () => setTyping(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);

  if (pathname.startsWith("/admin")) return null;

  const active = tabs.find((t) => (t.to === "/" ? pathname === "/" : pathname.startsWith(t.to)))?.to ?? (more.some((m) => m.to === pathname) ? "more" : null);
  const item = (isActive: boolean) =>
    cn("elastic-tap relative flex h-full flex-1 flex-col items-center justify-center gap-1 text-[11px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl", isActive ? "text-primary" : "text-muted-foreground");
  const pill = (
    <motion.span
      layoutId="bottom-nav-pill"
      className="absolute inset-x-1 inset-y-1.5 rounded-2xl bg-primary/10"
      transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 28 }}
    />
  );

  return (
    <>
      <nav aria-label="التنقل الرئيسي" data-typing={typing} className="bottom-nav fixed inset-x-3 z-50 flex h-16 rounded-[1.4rem] border border-border/70 bg-card/95 px-1 backdrop-blur-md md:hidden">
        {tabs.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} aria-current={active === to ? "page" : undefined} className={item(active === to)}>
            {active === to && pill}
            <Icon size={21} className="relative" aria-hidden="true" />
            <span className="relative">{label}</span>
          </Link>
        ))}
        <button type="button" aria-haspopup="dialog" aria-expanded={open} onPointerDown={preloadBottomSheet} onClick={() => setOpen(true)} className={item(active === "more")}>
          {active === "more" && pill}
          <Menu size={21} className="relative" aria-hidden="true" />
          <span className="relative">المزيد</span>
        </button>
      </nav>

      <BottomSheet open={open} onOpenChange={setOpen} title="المزيد">
        <div className="grid grid-cols-2 gap-3">
          {more.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} onClick={() => setOpen(false)} className={cn(ROW, pathname === to && "border-primary/50 text-primary")}>
              <Icon size={19} className="shrink-0 text-primary" aria-hidden="true" /> {label}
            </Link>
          ))}
          {installMode !== "installed" && (
            <button
              type="button"
              className={ROW}
              onClick={() => {
                setOpen(false);
                void requestInstall("menu");
              }}
            >
              <Download size={19} className="shrink-0 text-primary" aria-hidden="true" /> ثبّت التطبيق
            </button>
          )}
          {isEditor && (
            <Link to="/admin" onClick={() => setOpen(false)} className={ROW}>
              <LayoutDashboard size={19} className="shrink-0 text-primary" aria-hidden="true" /> لوحة الإدارة
            </Link>
          )}
        </div>
        <Link
          to="/about"
          hash="support"
          onClick={() => {
            setOpen(false);
            void trackSiteEvent("cta_click", "/about#support", { button: "mobile_menu_support" });
          }}
          className="elastic-tap mt-4 flex min-h-13 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground"
        >
          <Heart size={17} fill="currentColor" aria-hidden="true" /> ادعم البرنامج
        </Link>
      </BottomSheet>
    </>
  );
}
