import covers from "./covers.json";

/** نسخ WebP صغيرة من أغلفة الحلقات (يولّدها scripts/covers.py). الغلاف غير الموجود هنا يُعرض من مصدره الأصلي. */
const files = import.meta.glob<string>("../assets/covers/*.webp", { eager: true, query: "?url", import: "default" });
const map = covers as Record<string, { name: string; widths: number[] }>;

function sources(url: string | null | undefined) {
  const c = url ? map[url] : undefined;
  if (!c) return [];
  return c.widths.flatMap((w) => {
    const src = files[`../assets/covers/${c.name}-${w}.webp`];
    return src ? [{ src, w }] : [];
  });
}

export function coverSrcSet(url: string | null | undefined): string | undefined {
  return sources(url).map((s) => `${s.src} ${s.w}w`).join(", ") || undefined;
}

/** أصغر نسخة عرضها `width` أو أكثر، وإلا الرابط الأصلي. */
export function coverThumb<T extends string | null | undefined>(url: T, width: number): string | T {
  const s = sources(url);
  return (s.find((x) => x.w >= width) ?? s.at(-1))?.src ?? url;
}
