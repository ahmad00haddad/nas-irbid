import { Link, useLocation } from "@tanstack/react-router";
import { Instagram, Youtube } from "lucide-react";
import { ContactIcon } from "@/components/site/icons";
import { Wordmark } from "@/components/site/Brand";
import { RemindMe } from "@/components/site/RemindMe";
import { MobileFold } from "@/components/ui/mobile-fold";
import { useSiteSettings, DEFAULT_SETTINGS } from "@/lib/site-settings";

export function Footer() {
  const { data: s } = useSiteSettings();
  const { pathname } = useLocation();
  const settings = s ?? DEFAULT_SETTINGS;
  const igUrl = `https://instagram.com/${settings.instagram_handle.replace(/^@/, "")}`;

  return (
    <footer className="mt-14 bg-forest pb-[var(--bottom-nav-h)] text-card md:mt-24">
      <div className="container mx-auto px-6 pt-9 md:pt-12" aria-hidden="true">
        <div className="pattern-noon-row h-[54px]" />
      </div>
      <div className="container mx-auto px-6 pt-8 empty:hidden md:pt-10">
        {!/^\/(admin|auth|reminder)/.test(pathname) && <RemindMe place="footer" />}
      </div>
      <div className="container mx-auto px-6 py-10 md:py-14 grid md:grid-cols-3 gap-7 md:gap-10">
        <div>
          <Wordmark className="mb-4 h-12 w-auto text-card" />
          <p className="text-sm text-card/75 leading-relaxed max-w-sm">
            سلسلة وثائقية مستقلة تسجّل حكايات أهل إربد بصوتهم، وتحفظ أسماء الحارات والمهن
            وتفاصيل الحياة فيها. <bdi className="whitespace-nowrap">Nas Irbid</bdi>
          </p>
        </div>

        <MobileFold
          label="في الموقع"
          className="border-y border-card/15 py-4 md:border-0 md:py-0"
          head={<h4 className="font-display text-lg text-gold md:mb-4 ">في الموقع</h4>}
        >
          <ul className="space-y-3 pt-4 text-sm text-card/75 md:space-y-2 md:pt-0">
            <li><Link to="/episodes" className="hover:text-gold">أرشيف الحلقات</Link></li>
            <li><Link to="/irbid-memory" className="hover:text-gold">ذاكرة إربد</Link></li>
            <li><Link to="/map" className="hover:text-gold">خريطة الحكايات</Link></li>
            <li><Link to="/suggest" className="hover:text-gold">اقترح حكاية</Link></li>
            <li><Link to="/about" className="hover:text-gold">عن البرنامج وفريقه</Link></li>
            <li><Link to="/about" hash="support" className="hover:text-gold">ادعم البرنامج</Link></li>
            <li><Link to="/partners" className="hover:text-gold">الشراكات والرعاية</Link></li>
            <li className="pt-2">
              <Link to="/install" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-card/10 text-card font-bold hover:bg-card/20 transition">
                ثبّت التطبيق <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
              </Link>
            </li>
          </ul>
        </MobileFold>

        <div>
          <h4 className="font-display text-lg text-gold mb-4">تابعنا</h4>
          <div className="flex gap-3">
            <a href={igUrl} target="_blank" rel="noreferrer" aria-label="إنستغرام"
               className="w-10 h-10 rounded-full border border-card/30 flex items-center justify-center text-card/75 hover:border-gold hover:text-gold transition">
              <Instagram size={18} />
            </a>
            <a href={settings.youtube_url} target="_blank" rel="noreferrer" aria-label="يوتيوب"
               className="w-10 h-10 rounded-full border border-card/30 flex items-center justify-center text-card/75 hover:border-gold hover:text-gold transition">
              <Youtube size={18} />
            </a>
            <a href={`mailto:${settings.contact_email}`} aria-label="بريد"
               className="w-10 h-10 rounded-full border border-card/30 flex items-center justify-center text-card/75 hover:border-gold hover:text-gold transition">
              <ContactIcon size={19} />
            </a>
          </div>
          <div className="mt-6 md:mt-8 md:pt-6 md:border-t border-card/15 text-xs text-card/75 leading-relaxed flex flex-col gap-1">
            <div className="flex gap-2">
              <span>إخراج <a href="https://instagram.com/ahmad00haddad" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-gold">أحمد حداد</a></span>
              <span>·</span>
              <span>تقديم <a href="https://instagram.com/bsmtli4_irbd" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-gold">بسمة الذينات</a></span>
            </div>
            <span className="mt-1">
              جميع الحقوق محفوظة ©{" "}
              {/* مدخل الفريق: التطبيق المثبّت بلا شريط عنوان */}
              <Link to="/auth" aria-label="دخول الفريق">{new Date().getFullYear()}</Link>
            </span>
            <span className="mt-2 text-[10px] opacity-80">
              تصميم وتطوير:{" "}
              <a href="https://haddad-dev.lovable.app/" target="_blank" rel="noreferrer" className="hover:text-gold hover:opacity-100 transition-colors underline underline-offset-2">
                أحمد حداد
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
