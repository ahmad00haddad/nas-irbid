import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { LayoutDashboard } from "lucide-react";
import { SupportIcon } from "@/components/site/icons";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { elastic } from "@/lib/motion";
import { useAuth } from "@/lib/auth";
import { Wordmark } from "@/components/site/Brand";
import { trackSiteEvent } from "@/components/site/AnalyticsTracker";

const navItems = [
  { to: "/", label: "الرئيسية" },
  { to: "/episodes", label: "الحلقات" },
  { to: "/map", label: "خريطة الحكايات" },
  { to: "/suggest", label: "اقترح حكاية" },
  { to: "/ask", label: "اسأل الضيف" },
  { to: "/contact", label: "تواصل معنا" },
  { to: "/about", label: "عن البرنامج" },
] as const;

export function Header() {
  const [hidden, setHidden] = useState(false);
  const { isEditor } = useAuth();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (latest > previous && latest > 150) {
      setHidden(true);
    } else {
      setHidden(false);
    }
  });

  return (
    <motion.header
      variants={{ visible: { y: 0 }, hidden: { y: "-100%" } }}
      animate={hidden ? "hidden" : "visible"}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="sticky top-0 z-50 pt-[var(--safe-top)] backdrop-blur-md bg-background/80 border-b border-border/60"
    >
      <div className="container mx-auto px-6 h-20 flex items-center justify-between gap-3">
        <Link to="/" aria-label="ناس إربد، الصفحة الرئيسية">
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }} transition={elastic}>
            <Wordmark className="h-10 w-auto text-primary md:h-8 lg:h-9 xl:h-11" />
          </motion.div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors rounded-md"
              activeProps={{
                className: "px-4 py-2 text-sm font-semibold text-primary rounded-md bg-primary/5",
              }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {isEditor && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-border text-xs font-bold text-foreground hover:border-primary/60 transition"
            >
              <LayoutDashboard size={13} /> الإدارة
            </Link>
          )}
          <Link
            to="/about"
            hash="support"
            onClick={() =>
              trackSiteEvent("cta_click", "/about#support", { button: "header_support" })
            }
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition shadow-glow hidden lg:inline-flex"
          >
            ادعم البرنامج
          </Link>
        </div>

        {/* على الموبايل التنقل في BottomNav */}
        <Link
          to="/about"
          hash="support"
          onClick={() => trackSiteEvent("cta_click", "/about#support", { button: "mobile_header_support" })}
          className="elastic-tap inline-flex items-center gap-1.5 rounded-full border border-primary/40 px-4 py-2 text-sm font-bold text-primary md:hidden"
        >
          <SupportIcon size={17} /> ادعم البرنامج
        </Link>
      </div>
    </motion.header>
  );
}
