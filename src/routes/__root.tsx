import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useLocation,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";

import appCss from "../styles.css?url";
import headingFont from "../assets/fonts/amiri-700-arabic.woff2?url";
import bodyFont from "../assets/fonts/plex-arabic-400-arabic.woff2?url";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth";
import { useHydrated } from "@/hooks/use-hydrated";
import { Cursor } from "@/components/ui/cursor";
import { RippleEffect } from "@/components/ui/ripple-effect";
import { ScrollToTop } from "@/components/ui/scroll-to-top";

import { AnalyticsTracker } from "@/components/site/AnalyticsTracker";
import { Preloader } from "@/components/site/Preloader";
import { LivingNoon } from "@/components/site/Brand";
import { BottomNav } from "@/components/site/BottomNav";
import { InstallSteps } from "@/components/site/Install";
import { INSTALL_CAPTURE_SCRIPT } from "@/lib/pwa-install";

function NotFoundComponent() {
  return (
    <div className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-background px-4">
      <div className="arch-backdrop" aria-hidden="true" />
      <div className="pattern-geo pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="relative z-[1] max-w-lg text-center">
        {/* الصفر بالعربي نقطة، والنقطة إنسان */}
        <h1 aria-label="٤٠٤" className="flex items-end justify-center gap-4 font-display text-[clamp(5rem,18vw,9rem)] leading-none text-primary md:gap-6">
          <span aria-hidden="true">٤</span>
          <LivingNoon className="w-24 md:w-32" />
          <span aria-hidden="true">٤</span>
        </h1>
        <h2 className="mt-6 font-display text-3xl leading-[1.6] text-foreground">
          ضاع الطريق في حواري إربد
        </h2>
        <p className="mt-4 leading-loose text-muted-foreground">
          الصفحة التي تبحث عنها غير موجودة، أو أن هذه الحكاية لم تُروَ بعد. جرّب العودة للبداية أو تصفّح أرشيف الحلقات.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="inline-flex rounded-full bg-gradient-warm px-8 py-3.5 font-bold text-primary-foreground shadow-glow transition hover:opacity-90">
            العودة للرئيسية
          </Link>
          <Link to="/episodes" className="inline-flex rounded-full border-2 border-primary/40 px-8 py-3.5 font-bold text-foreground transition hover:bg-primary/10">
            أرشيف الحلقات
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-20">
      <div className="max-w-md text-center">
        <div className="inline-flex w-16 h-16 rounded-2xl bg-destructive/10 border border-destructive/20 items-center justify-center mb-6">
           <span className="font-display text-3xl text-destructive">!</span>
        </div>
        <h1 className="font-display text-3xl text-foreground mb-3">حدث خطأ غير متوقع</h1>
        <p className="text-muted-foreground leading-relaxed">نأسف لهذا الخلل. واجهنا مشكلة أثناء تحميل هذه الصفحة.</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-8 inline-flex items-center gap-2 px-8 py-3.5 rounded-full border-2 border-primary/40 text-foreground font-bold hover:bg-primary/10 transition"
        >
          إعادة المحاولة
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "ناس إربد · برنامج وثائقي عن تاريخ إربد وحكايات أهلها" },
      { name: "description", content: "ناس إربد برنامج وثائقي يوثّق قصص أهل إربد ومهنهم القديمة وأماكنها العريقة: مخبز حارة البارحة، العطارة في شارع الهاشمي، مقهى الكمال، سينما الزهراء، وديوان التل." },
      { name: "keywords", content: "ناس إربد، تاريخ إربد، إربد القديمة، حكايات إربد، مهن إربد القديمة، شارع الهاشمي، مقهى الكمال، سينما الزهراء إربد، تراث أردني، الذاكرة الشفوية، برنامج وثائقي أردني" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-video-preview:-1" },
      { property: "og:site_name", content: "ناس إربد" },
      { property: "og:title", content: "ناس إربد · برنامج وثائقي" },
      { property: "og:description", content: "ناس إربد برنامج وثائقي إنساني يوثّق قصص أهل إربد ومهنهم القديمة وذاكرتهم الشفوية." },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "ar_JO" },
      { name: "twitter:title", content: "ناس إربد · برنامج وثائقي" },
      { name: "twitter:description", content: "ناس إربد برنامج وثائقي إنساني يوثّق قصص أهل إربد ومهنهم القديمة وذاكرتهم الشفوية." },
      { property: "og:image", content: "https://nas-irbid.com/og-image.jpg?v=2" },
      { name: "twitter:image", content: "https://nas-irbid.com/og-image.jpg?v=2" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#90101a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "ناس إربد" },
      { name: "mobile-web-app-capable", content: "yes" },
    ],
    links: [
      { rel: "preload", as: "font", type: "font/woff2", href: headingFont, crossOrigin: "anonymous" },
      { rel: "preload", as: "font", type: "font/woff2", href: bodyFont, crossOrigin: "anonymous" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest?v=3" },
      { rel: "icon", type: "image/png", sizes: "96x96", href: "/favicon.png?v=3" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icon-192.png?v=3" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=3" },
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": "https://nas-irbid.com/#website",
            name: "ناس إربد",
            alternateName: ["Nas Irbid", "ناس اربد"],
            url: "https://nas-irbid.com",
            inLanguage: "ar",
            description: "برنامج وثائقي إنساني يوثّق قصص أهل إربد وذاكرتهم الشفوية.",
            publisher: { "@id": "https://nas-irbid.com/#organization" },
          },
          {
            "@type": "Organization",
            "@id": "https://nas-irbid.com/#organization",
            name: "ناس إربد",
            alternateName: ["Nas Irbid", "ناس اربد"],
            url: "https://nas-irbid.com",
            logo: { "@type": "ImageObject", url: "https://nas-irbid.com/icon-512.png", width: 512, height: 512 },
            image: "https://nas-irbid.com/og-image.jpg",
            email: "hello@nas-irbid.com",
          },
          {
            "@type": "TVSeries",
            "@id": "https://nas-irbid.com/#series",
            name: "ناس إربد",
            alternateName: ["Nas Irbid", "ناس اربد"],
            inLanguage: "ar",
            genre: "Documentary",
            url: "https://nas-irbid.com/episodes",
            image: "https://nas-irbid.com/og-image.jpg",
            productionCompany: { "@id": "https://nas-irbid.com/#organization" },
            director: { "@type": "Person", "@id": "https://nas-irbid.com/#ahmad-haddad", name: "أحمد حدّاد", alternateName: ["أحمد حداد", "Ahmad Haddad"], url: "https://ahmadhaddad.lovable.app", sameAs: ["https://www.instagram.com/ahmad00haddad/"] },
            contributor: [
              { "@type": "Role", roleName: "فكرة وتقديم", contributor: { "@type": "Person", name: "بسمة الذينات", alternateName: "Basma Althainat", sameAs: ["https://www.instagram.com/bsmtli4_irbd/"] } },
              { "@type": "Role", roleName: "تصوير ومونتاج", contributor: { "@id": "https://nas-irbid.com/#ahmad-haddad" } },
            ],
            sameAs: ["https://www.youtube.com/playlist?list=PL2kh_LOeNn-cakuboTWXV3kxhrqTsYRLS"],
            description: "سلسلة وثائقية تعرض حكايات أهل إربد: مخبز، عطارة، مقهى، سينما، ديوان عشائري، وتراث.",
            contentLocation: { "@type": "City", name: "إربد", containedInPlace: { "@type": "Country", name: "الأردن" } },
            about: ["تاريخ إربد", "المهن القديمة", "شارع الهاشمي", "مقهى الكمال", "سينما الزهراء", "الذاكرة الشفوية", "التراث الأردني"],
          },
        ],
      }),
    }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Covers the page before first paint so it does not flash before the Preloader mounts.
// Same conditions as Preloader.tsx; styles.css removes the cover after 6s if JS fails.
const INTRO_COVER_SCRIPT = `try{if(location.pathname==="/"&&!sessionStorage.getItem("nas-irbid-intro-seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="1"}catch(e){}`;

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_COVER_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

import { useEffect, useRef } from "react";

function SmartTitle() {
  const originalTitle = useRef(typeof document !== "undefined" ? document.title : "ناس إربد");

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        originalTitle.current = document.title;
        document.title = "للحكاية بقيّة · ناس إربد";
      } else {
        document.title = originalTitle.current;
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const location = useLocation();
  const hydrated = useHydrated();

  return (
    <QueryClientProvider client={queryClient}>
      <SmartTitle />
      <AuthProvider>
        <div className="min-h-screen flex flex-col relative z-[2]">
          <Header />
          <AnimatePresence mode="wait">
            <motion.main
              key={location.pathname}
              // أول صفحة تصل ظاهرة من السيرفر؛ الحركة للتنقل بين الصفحات فقط
              initial={hydrated && { opacity: 0, y: 15, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -15, filter: "blur(8px)" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1"
            >
              <Outlet />
            </motion.main>
          </AnimatePresence>
          <Footer />
        </div>
        <div className="film-grain" />
        <Cursor />
        <RippleEffect />
        <ScrollToTop />
        <AnalyticsTracker />
        <BottomNav />
        <InstallSteps />
        <Preloader />
        <Toaster position="top-center" richColors />

      </AuthProvider>
    </QueryClientProvider>
  );
}
