import { cn } from "@/lib/utils";

// طقم أيقونات ناس إربد: شبكة 24، سماكة خط واحدة، والنقطة إنسان.
// يولّده logo/icons2.py (المسارات في logo/icons.json).
type IconProps = { size?: number; className?: string };

function brandIcon(d: string, ...dots: [number, number, number][]) {
  return function BrandIcon({ size = 24, className }: IconProps) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" className={cn("shrink-0", className)} aria-hidden="true">
        <path d={d} />
        {dots.map(([x, y, r]) => (
          <circle key={x} className="brand-dot" cx={x} cy={y} r={r} fill="currentColor" stroke="none" />
        ))}
      </svg>
    );
  };
}

/** الرئيسية */
export const HomeIcon = brandIcon("M8.5 20.5H4V10l8-6.5 8 6.5v10.5h-4.5", [12, 16.6, 2.7]);
/** الحلقات */
export const EpisodesIcon = brandIcon("M4 8v9h16V8M8 21h8", [12, 7.6, 3.6]);
/** الخريطة */
export const MapIcon = brandIcon("M6.5 2.5h11v9L12 16.5l-5.5-5ZM3 16v5h18v-5", [12, 7.6, 2.2]);
/** اقترح */
export const SuggestIcon = brandIcon("M12.5 4H3v13h4v4l4.5-4H21v-5.5M18 2v7M14.5 5.5h7", [10, 10.5, 2.3]);
/** المزيد */
export const MoreIcon = brandIcon("M3 6h18M3 12h18M10 18h11", [5, 18, 2.2]);
/** ادعمنا */
export const SupportIcon = brandIcon("M12 20.5 3.5 12V4.5h5.8L12 7.2l2.7-2.7h5.8V12Z", [12, 12.6, 2.3]);
/** اسأل الضيف */
export const AskIcon = brandIcon("M18 3.5H6.5v7H12v4", [12, 19.6, 2.4]);
/** ذاكرة إربد */
export const MemoryIcon = brandIcon("M12 11.5v8.7M3 4.5h6l3 2.6 3-2.6h6v13.4h-6L12 20.5l-3-2.6H3Z", [12, 11.4, 2.2]);
/** عن البرنامج */
export const AboutIcon = brandIcon("M8.5 11H12v9.5M8 20.5h8", [12, 5.2, 2.5]);
/** الشركاء */
export const PartnersIcon = brandIcon("M2.5 11.5v8h19v-8M12 14v5.5", [7.2, 9.2, 2.7], [16.8, 9.2, 2.7]);
/** تواصل معنا */
export const ContactIcon = brandIcon("M3 9.5v11h18v-11l-9 6.3Z", [12, 6.4, 3]);
/** ثبّت التطبيق */
export const InstallIcon = brandIcon("M4 13v7.5h16V13M12 8.5v7M8.5 12.5 12 16l3.5-3.5", [12, 4.6, 2.4]);
/** ضيف */
export const GuestIcon = brandIcon("M4.5 21v-7h15v7", [12, 6.8, 3.7]);
/** مكان */
export const PlaceIcon = brandIcon("M5 3h14v11.5L12 21l-7-6.5Z", [12, 9.3, 2.5]);
/** تاريخ */
export const DateIcon = brandIcon("M3.5 5.5h17v15h-17ZM8 2.5V7M16 2.5V7M3.5 11h17", [15.7, 15.7, 1.9]);
/** بحث */
export const SearchIcon = brandIcon("M16 10.5a6 6 0 1 1-12 0a6 6 0 0 1 12 0ZM14.6 15.1l5.9 5.9", [10, 10.5, 2]);
/** مشاركة */
export const ShareIcon = brandIcon("M4 12v8.5h16V12M12 13V4M8 7.5l4-4 4 4", [12, 15.6, 2]);
