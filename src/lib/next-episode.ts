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
};

export function parseNextEpisode(settings: SettingsMap | undefined): NextEpisode | null {
  const raw = settings?.[NEXT_EPISODE_KEY];
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (typeof v?.id !== "string" || typeof v?.title !== "string") return null;
    return {
      id: v.id,
      title: v.title,
      cover: typeof v.cover === "string" && v.cover ? v.cover : null,
      teaser: typeof v.teaser === "string" ? v.teaser : "",
      when: typeof v.when === "string" ? v.when : "",
    };
  } catch {
    return null;
  }
}

export function useNextEpisode() {
  return parseNextEpisode(useSiteSettings().data);
}

/** null يلغي التشويقة. قيمة فارغة بدل الحذف لأن المحرّر لا يملك صلاحية حذف الإعدادات. */
export async function saveNextEpisode(next: NextEpisode | null) {
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: NEXT_EPISODE_KEY, value: next ? JSON.stringify(next) : "" }, { onConflict: "key" });
  if (error) throw error;
}
