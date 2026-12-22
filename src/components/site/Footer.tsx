import { Link } from "@tanstack/react-router";
import { Instagram, Youtube, Mail } from "lucide-react";
import { Wordmark } from "@/components/site/Brand";
import { MobileFold } from "@/components/ui/mobile-fold";
import { useSiteSettings, DEFAULT_SETTINGS } from "@/lib/site-settings";

export function Footer() {
  const { data: s } = useSiteSettings();
  const settings = s ?? DEFAULT_SETTINGS;
  const igUrl = `https://instagram.com/${settings.instagram_handle.replace(/^@/, "")}`;

  return (
    <footer className="border-t border-border/60 bg-card/30 mt-14 pb-[var(--bottom-nav-h)] md:mt-24">
      <div className="pattern-noon h-[61px] bg-primary" aria-hidden="true" />
      <div className="container mx-auto px-6 py-10 md:py-14 grid md:grid-cols-3 gap-7 md:gap-10">
        <div>
          <Wordmark className="mb-4 h-12 w-auto text-primary" />
          <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
            برنامج وثائقي إنساني يحكي قصص أهل إربد، يحفظ ذاكرتهم الشفوية، ويوثّق المهن والحارات
            قبل أن يطويها الزمن. (ناس اربد · Nas Irbid)
          </p>
        </div>

        <MobileFold
          label="روابط سريعة"
          className="border-y border-border/50 py-4 md:border-0 md:py-0"
          head={<h4 className="font-display text-lg text-foreground md:mb-4 divider-emerald">روابط سريعة</h4>}
        >
          <ul className="space-y-3 pt-4 text-sm text-muted-foreground md:space-y-2 md:pt-0">
            <li><Link to="/episodes" className="hover:text-primary">أرشيف الحلقات</Link></li>
            <li><Link to="/irbid-memory" className="hover:text-primary">ذاكرة إربد: مهن وأماكن</Link></li>
            <li><Link to="/map" className="hover:text-primary">خريطة الحكايات</Link></li>
            <li><Link to="/suggest" className="hover:text-primary">اقترح شخصية أو حكاية</Link></li>
            <li><Link to="/about" className="hover:text-primary">عن البرنامج وفريقه</Link></li>
            <li><Link to="/about" hash="support" className="hover:text-primary">ادعم البرنامج</Link></li>
            <li><Link to="/partners" className="hover:text-primary">للشركات والرعاة</Link></li>
            <li className="pt-2">
              <Link to="/install" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 text-primary font-bold hover:bg-primary/20 transition">
                ثبّت التطبيق <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              </Link>
            </li>
          </ul>
        </MobileFold>

        <div>
          <h4 className="font-display text-lg text-foreground mb-4">تابعنا</h4>
          <div className="flex gap-3">
            <a href={igUrl} target="_blank" rel="noreferrer" aria-label="انستغرام"
               className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:border-primary hover:text-primary transition">
              <Instagram size={18} />
            </a>
            <a href={settings.youtube_url} target="_blank" rel="noreferrer" aria-label="يوتيوب"
               className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:border-primary hover:text-primary transition">
              <Youtube size={18} />
            </a>
            <a href={`mailto:${settings.contact_email}`} aria-label="بريد"
               className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:border-primary hover:text-primary transition">
              <Mail size={18} />
            </a>
          </div>
          <div className="mt-6 md:mt-8 md:pt-6 md:border-t border-border/50 text-xs text-muted-foreground leading-relaxed flex flex-col gap-1">
            <div className="flex gap-2">
              <span>فيلم لـ <a href="https://instagram.com/ahmad00haddad" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-primary">أحمد حداد</a></span>
              <span>·</span>
              <span>تقديم بسمة الذينات</span>
            </div>
            <span className="mt-1">جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
            <span className="mt-2 text-[10px] opacity-70">
              تصميم وتطوير:{" "}
              <a href="https://haddad-dev.lovable.app/" target="_blank" rel="noreferrer" className="hover:text-primary hover:opacity-100 transition-colors underline underline-offset-2">
                أحمد حداد
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
