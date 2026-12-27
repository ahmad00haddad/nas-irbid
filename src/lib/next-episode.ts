import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings, type SettingsMap } from "@/lib/site-settings";

/** صف واحد في site_settings. المسودّات نفسها لا يقرأها الزوار، فننسخ هنا ما يظهر في التشويقة فقط. */
export const NEXT_EPISODE_KEY = "next_episode";

export type NextEpisode = {
  id: string;
  title: string;
  cover: string | null;
  teaser: string;
  /** نص حر مثل «الخميس»؛ فارغ = «قريباً» فقط */
  when: string;
  /** الموقع الدقيق، لدبوس الخريطة. بلا موقع لا يظهر دبوس */
  lat?: number | null;
  lng?: number | null;
};

const validCoord = (x: unknown, max: number) => (typeof x === "number" && Math.abs(x) <= max ? x : null);

function toNextEpisode(v: any): NextEpisode | null {
  if (typeof v?.id !== "string" || typeof v?.title !== "string") return null;
  return {
    id: v.id,
    title: v.title,
    cover: typeof v.cover === "string" && v.cover ? v.cover : null,
    teaser: typeof v.teaser === "string" ? v.teaser : "",
    when: typeof v.when === "string" ? v.when : "",
    lat: validCoord(v.lat, 90),
    lng: validCoord(v.lng, 180),
  };
}

/** القيمة قائمة بترتيب النشر؛ الصف القديم (حلقة واحدة) ما زال مقروءاً. */
export function parseNextEpisodes(settings: SettingsMap | undefined): NextEpisode[] {
  const raw = settings?.[NEXT_EPISODE_KEY];
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return (Array.isArray(v) ? v : [v]).map(toNextEpisode).filter((x): x is NextEpisode => x !== null);
  } catch {
    return [];
  }
}

export function useNextEpisodes() {
  return parseNextEpisodes(useSiteSettings().data);
}

/** يضيف تشويقة أو يحدّثها في مكانها. */
export function upsertNext(list: NextEpisode[], value: NextEpisode) {
  return list.some((n) => n.id === value.id)
    ? list.map((n) => (n.id === value.id ? value : n))
    : [...list, value];
}

/** قائمة فارغة تلغي التشويقات. قيمة فارغة بدل الحذف لأن المحرّر لا يملك صلاحية حذف الإعدادات. */
export async function saveNextEpisodes(list: NextEpisode[]) {
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: NEXT_EPISODE_KEY, value: list.length ? JSON.stringify(list) : "" }, { onConflict: "key" });
  if (error) throw error;
}
