import { createFileRoute, Link as RouterLink } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { InstagramNumbers } from "@/components/admin/InstagramNumbers";
import { SendReminder, useReminderStats } from "@/components/admin/SendReminder";
import { reelCode } from "@/lib/reel-code";
import { NextEpisodeCard } from "@/components/site/NextEpisodeCard";
import { saveNextEpisodes, upsertNext, useNextEpisodes, type NextEpisode } from "@/lib/next-episode";
import { Plus, Trash2, Pencil, X, Eye, EyeOff, AlertTriangle, Link, MapPin, CalendarClock, MonitorPlay } from "lucide-react";


export const Route = createFileRoute("/admin/episodes")({
  component: AdminEpisodes,
});

type Episode = {
  id: string;
  slug: string;
  title: string;
  character_name: string | null;
  profession: string | null;
  neighborhood: string | null;
  decade: string | null;
  youtube_id: string | null;
  cover_image_url: string | null;
  short_description: string | null;
  story: string | null;
  behind_the_scenes: string | null;
  episode_number: number | null;
  season: number | null;
  latitude: number | null;
  longitude: number | null;
  instagram_views: number | null;
  instagram_likes: number | null;
  instagram_shares: number | null;
  facebook_views: number | null;
  facebook_likes: number | null;
  facebook_shares: number | null;
  instagram_code: string | null;
  audience_comments: string[] | null;
  published: boolean;
};

const empty: Partial<Episode> = {
  slug: "", title: "", character_name: "", profession: "", neighborhood: "",
  decade: "", youtube_id: "", cover_image_url: "", short_description: "", story: "",
  behind_the_scenes: "", episode_number: null, season: 1, latitude: null, longitude: null, instagram_views: null, instagram_likes: null, instagram_shares: null, facebook_views: null, facebook_likes: null, facebook_shares: null, instagram_code: null, audience_comments: null, published: false,
};

/** Sanitize a slug: lowercase, strip non-alphanumeric (except hyphens), collapse hyphens */
function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9\u0600-\u06ff-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Extracts lat/lng from a Google Maps URL.
 * Supports formats:
 *   https://maps.google.com/?q=32.55,35.85
 *   https://www.google.com/maps/place/.../@32.55,35.85,15z
 *   https://www.google.com/maps?ll=32.55,35.85
 *   Decimal coords pasted directly: "32.55, 35.85"
 */
function parseGoogleMapsCoords(input: string): { lat: number; lng: number } | null {
  // Direct decimal pair: "32.123456, 35.654321"
  const directMatch = input.match(/^\s*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);
  if (directMatch) {
    const lat = parseFloat(directMatch[1]);
    const lng = parseFloat(directMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat, lng };
  }

  // /@lat,lng,zoom or /@lat,lng pattern
  const atMatch = input.match(/\/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };

  // ?q=lat,lng
  const qMatch = input.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch) return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };

  // ?ll=lat,lng
  const llMatch = input.match(/[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (llMatch) return { lat: parseFloat(llMatch[1]), lng: parseFloat(llMatch[2]) };

  return null;
}


/** Confirm dialog component for destructive actions */
function ConfirmDialog({
  title, description, onConfirm, onCancel,
}: { title: string; description: string; onConfirm: () => void; onCancel: () => void }) {
  // Portal: the page wrapper has a filter, which would keep "fixed" inside the long page
  return createPortal(
    <div className="fixed inset-0 z-[60] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-destructive/40 rounded-2xl w-full max-w-sm shadow-deep p-6">
        <div className="flex items-center gap-3 mb-3">
          <AlertTriangle size={20} className="text-destructive shrink-0" />
          <h3 className="font-display text-lg text-foreground">{title}</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-6">{description}</p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 rounded-full border border-border text-sm">إلغاء</button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-full bg-destructive text-destructive-foreground text-sm font-bold"
          >
            تأكيد الحذف
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function AdminEpisodes() {
  const qc = useQueryClient();
  const { isAdmin } = useAuth();
  const reminders = useReminderStats(isAdmin);
  const [editing, setEditing] = useState<Partial<Episode> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Episode | null>(null);
  const [teasing, setTeasing] = useState<NextEpisode | null>(null);
  const upcoming = useNextEpisodes();
  const teaserOf = (id?: string) => upcoming.find((n) => n.id === id);

  const setNext = useMutation({
    mutationFn: ({ id, value }: { id: string; value: NextEpisode | null }) =>
      saveNextEpisodes(value ? upsertNext(upcoming, value) : upcoming.filter((n) => n.id !== id)),
    onSuccess: (_, { value }) => {
      qc.invalidateQueries({ queryKey: ["site-settings"] });
      setTeasing(null);
      toast.success(value ? "ظهرت التشويقة في الموقع" : "أُلغيت التشويقة");
    },
    onError: (e: any) => toast.error(e.message),
  });

  /** يحدّث التشويقة بعد تعديل حلقتها، أو يلغيها (null) بعد نشرها أو حذفها */
  const syncNext = async (id: string, value: NextEpisode | null) => {
    try {
      await saveNextEpisodes(value ? upsertNext(upcoming, value) : upcoming.filter((n) => n.id !== id));
    } catch {
      toast.error("تعذّر تحديث تشويقة الحلقة القادمة. عدّلها يدوياً.");
    }
    qc.invalidateQueries({ queryKey: ["site-settings"] });
  };

  const { data: episodes = [], isLoading } = useQuery({
    queryKey: ["admin-episodes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("episodes").select("*")
        .order("episode_number", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data as Episode[];
    },
  });

  const save = useMutation({
    mutationFn: async (ep: Partial<Episode>) => {
      const payload = { ...ep };
      if (payload.id) {
        const { error } = await supabase.from("episodes").update(payload).eq("id", payload.id);
        if (error) throw error;
        const teased = teaserOf(payload.id);
        if (teased) {
          await syncNext(
            teased.id,
            payload.published ? null : {
              ...teased,
              cover: payload.cover_image_url || null,
              lat: payload.latitude ?? null,
              lng: payload.longitude ?? null,
            },
          );
        }
      } else {
        const { error } = await supabase.from("episodes").insert(payload as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-episodes"] });
      qc.invalidateQueries({ queryKey: ["public-episodes"] });
      setEditing(null);
      toast.success("تم الحفظ");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("episodes").delete().eq("id", id);
      if (error) throw error;
      if (teaserOf(id)) await syncNext(id, null);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-episodes"] });
      setConfirmDelete(null);
      toast.success("تم الحذف");
    },
  });

  const togglePublish = useMutation({
    mutationFn: async (ep: Episode) => {
      const { error } = await supabase
        .from("episodes")
        .update({ published: !ep.published, published_at: !ep.published ? new Date().toISOString() : null })
        .eq("id", ep.id);
      if (error) throw error;
      if (!ep.published && teaserOf(ep.id)) await syncNext(ep.id, null);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-episodes"] });
      qc.invalidateQueries({ queryKey: ["public-episodes"] });
      qc.invalidateQueries({ queryKey: ["reminder-stats"] });
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-4xl text-foreground">الحلقات</h1>
          <p className="text-sm text-muted-foreground mt-1">إدارة أرشيف حلقات البرنامج.{!!reminders?.subscribers && ` مشتركو التذكير بالإيميل: ${reminders.subscribers}.`}</p>
        </div>
        <button
          onClick={() => {
            const maxNum = episodes.reduce((m, e) => Math.max(m, e.episode_number ?? 0), 0);
            setEditing({ ...empty, episode_number: maxNum + 1 });
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-warm text-primary-foreground text-sm font-bold shadow-glow hover:opacity-90"
        >
          <Plus size={16} /> حلقة جديدة
        </button>
      </div>

      {episodes.length > 0 && <InstagramNumbers episodes={episodes} />}

      {isLoading ? (
        <p className="text-muted-foreground text-sm">جاري التحميل…</p>
      ) : episodes.length === 0 ? (
        <div className="text-center p-12 rounded-2xl bg-card border border-dashed border-border">
          <p className="text-muted-foreground">لا توجد حلقات بعد. ابدأ بإضافة أول حلقة.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {episodes.map((ep) => (
            <div key={ep.id} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border/60">
              <div className="w-20 h-14 rounded-lg bg-background/60 overflow-hidden shrink-0">
                {ep.cover_image_url && <img src={ep.cover_image_url} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {ep.episode_number && <span className="text-[10px] font-bold text-primary tracking-widest">حلقة {ep.episode_number}</span>}
                  {ep.published ? (
                    <span className="text-[10px] font-bold text-green-500 tracking-widest">منشورة</span>
                  ) : (
                    <span className="text-[10px] font-bold text-muted-foreground tracking-widest">مسوّدة</span>
                  )}
                  {teaserOf(ep.id) && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">الحلقة القادمة</span>
                  )}
                </div>
                <div className="font-display text-base text-foreground truncate">{ep.title}</div>
                <div className="text-xs text-muted-foreground truncate">{ep.character_name}</div>
              </div>
              <div className="flex items-center gap-1">
                {!ep.published && (
                  <RouterLink
                    to="/admin/preview/$slug"
                    params={{ slug: ep.slug } as never}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-lg p-2 text-xs font-bold text-muted-foreground hover:bg-background/60"
                    title="معاينة الصفحة قبل النشر"
                    aria-label="معاينة الصفحة قبل النشر"
                  >
                    <MonitorPlay size={16} /> <span className="hidden md:inline">معاينة</span>
                  </RouterLink>
                )}
                {!ep.published && (
                  <button
                    onClick={() =>
                      setTeasing({
                        ...(teaserOf(ep.id) ?? {
                              id: ep.id,
                              // تلميح بدل العنوان الحقيقي، حتى لا تُحرق الحلقة
                              title: [ep.profession, ep.neighborhood].filter(Boolean).join(" · ") || "حكاية جديدة",
                              cover: ep.cover_image_url || null,
                              teaser: "",
                              when: "",
                        }),
                        lat: ep.latitude,
                        lng: ep.longitude,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg p-2 text-xs font-bold hover:bg-background/60 ${teaserOf(ep.id) ? "text-primary" : "text-muted-foreground"}`}
                    title="الحلقة القادمة"
                    aria-label="الحلقة القادمة"
                  >
                    <CalendarClock size={16} /> <span className="hidden md:inline">الحلقة القادمة</span>
                  </button>
                )}
                {isAdmin && ep.published && !!reminders?.waiting[ep.id] && (
                  <SendReminder episode={ep} waiting={reminders.waiting[ep.id]} />
                )}
                {/* Publish toggle — admin only */}
                {isAdmin && (
                  <button
                    onClick={() => togglePublish.mutate(ep)}
                    className="p-2 rounded-lg hover:bg-background/60 text-muted-foreground"
                    title={ep.published ? "إلغاء النشر" : "نشر"}
                  >
                    {ep.published ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                )}
                <button onClick={() => setEditing(ep)} className="p-2 rounded-lg hover:bg-background/60 text-muted-foreground" title="تعديل">
                  <Pencil size={16} />
                </button>
                {/* Delete — admin only */}
                {isAdmin && (
                  <button
                    onClick={() => setConfirmDelete(ep)}
                    className="p-2 rounded-lg hover:bg-destructive/10 text-destructive"
                    title="حذف"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EpisodeEditor
          value={editing}
          onClose={() => setEditing(null)}
          onSave={(v) => save.mutate(v)}
          saving={save.isPending}
        />
      )}

      {teasing && (
        <NextEpisodeDialog
          value={teasing}
          active={!!teaserOf(teasing.id)}
          saving={setNext.isPending}
          onClose={() => setTeasing(null)}
          onSave={(v) => setNext.mutate({ id: teasing.id, value: v })}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="حذف الحلقة نهائياً"
          description={`هل أنت متأكد من حذف حلقة "${confirmDelete.title}"؟ هذا الإجراء لا يمكن التراجع عنه.`}
          onConfirm={() => remove.mutate(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

function NextEpisodeDialog({
  value, active, saving, onClose, onSave,
}: {
  value: NextEpisode;
  active: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (v: NextEpisode | null) => void;
}) {
  const [v, setV] = useState(value);

  // Portal: the page wrapper has a filter, which would keep the dialog under the site header
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <form
        role="dialog"
        aria-modal="true"
        aria-label="الحلقة القادمة"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...v, title: v.title.trim(), teaser: v.teaser.trim(), when: v.when.trim() });
        }}
        className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-deep"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-foreground">الحلقة القادمة</h2>
          <button type="button" onClick={onClose} className="p-2 text-muted-foreground" aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-muted-foreground">يظهر للزوار ما تكتبه هنا والصورة فقط. اسم الشخصية وعنوان الحلقة وقصتها تبقى مخفية.</p>
        <Input label="عنوان التشويقة *" required pattern=".*\S.*" value={v.title} onChange={(e) => setV((p) => ({ ...p, title: e.target.value }))} />
        <Textarea label="سطر تشويقي (اختياري)" rows={2} value={v.teaser} onChange={(e) => setV((p) => ({ ...p, teaser: e.target.value }))} />
        <Input label="الموعد (اختياري)" placeholder="الخميس" value={v.when} onChange={(e) => setV((p) => ({ ...p, when: e.target.value }))} />
        {!v.cover && <p className="text-sm text-destructive">لا توجد صورة غلاف لهذه الحلقة. أضفها من «تعديل».</p>}
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-foreground">هكذا ستظهر للزوار</span>
          <NextEpisodeCard next={v} remind={false} />
        </div>
        <div className="flex justify-end gap-2">
          {active && (
            <button type="button" disabled={saving} onClick={() => onSave(null)} className="me-auto rounded-full px-4 py-2 text-sm text-destructive disabled:opacity-50">
              إلغاء التشويقة
            </button>
          )}
          <button type="button" onClick={onClose} className="rounded-full border border-border px-4 py-2 text-sm">إغلاق</button>
          <button type="submit" disabled={saving} className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">
            {active ? "حفظ" : "إظهار في الموقع"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

function EpisodeEditor({
  value, onClose, onSave, saving,
}: { value: Partial<Episode>; onClose: () => void; onSave: (v: Partial<Episode>) => void; saving: boolean }) {
  const [v, setV] = useState(value);
  const [reel, setReel] = useState(value.instagram_code ? `https://www.instagram.com/reel/${value.instagram_code}/` : "");
  const [comments, setComments] = useState((value.audience_comments ?? []).join("\n"));

  const set = <K extends keyof Episode>(k: K, x: Episode[K]) => setV((p) => ({ ...p, [k]: x }));

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-card border border-border rounded-2xl w-full max-w-3xl my-8 shadow-deep">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="font-display text-xl text-foreground">
            {v.id ? "تعديل حلقة" : "حلقة جديدة"}
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-background/60"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="رقم الحلقة" type="number" value={v.episode_number ?? ""} onChange={(e) => set("episode_number", e.target.value ? Number(e.target.value) : null)} />
            <Input label="الموسم" type="number" value={v.season ?? 1} onChange={(e) => set("season", Number(e.target.value))} />
          </div>
          <Input label="العنوان *" value={v.title ?? ""} onChange={(e) => set("title", e.target.value)} required />
          <div>
            <Input
              label="المعرّف (slug) — بالإنجليزي *"
              value={v.slug ?? ""}
              onChange={(e) => set("slug", sanitizeSlug(e.target.value))}
              required
              placeholder="darkal-family"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              يُسمح فقط بالأحرف الإنجليزية الصغيرة والأرقام والشرطة (-). يُحوَّل تلقائياً.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="اسم الشخصية" value={v.character_name ?? ""} onChange={(e) => set("character_name", e.target.value)} />
            <Input label="المهنة" value={v.profession ?? ""} onChange={(e) => set("profession", e.target.value)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="العقد الزمني" placeholder="٧٠s, ٨٠s..." value={v.decade ?? ""} onChange={(e) => set("decade", e.target.value)} />
            <Input label="الحي / المنطقة" value={v.neighborhood ?? ""} onChange={(e) => set("neighborhood", e.target.value)} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <MapPin size={14} className="text-primary shrink-0" />
              <span className="text-xs font-semibold text-foreground">الموقع الجغرافي على الخريطة</span>
            </div>
            {/* Google Maps link paste helper */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="الصق رابط Google Maps هنا لاستخراج الإحداثيات تلقائياً..."
                className="flex-1 px-3 py-2.5 rounded-lg bg-input border border-border text-foreground text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                onPaste={(e) => {
                  const text = e.clipboardData.getData("text");
                  const coords = parseGoogleMapsCoords(text);
                  if (coords) {
                    e.preventDefault();
                    set("latitude", coords.lat);
                    set("longitude", coords.lng);
                    toast.success(`✓ تم استخراج الإحداثيات: ${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`);
                  }
                }}
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              />
              <button
                type="button"
                onClick={() => {
                  const url = (document.activeElement as HTMLInputElement)?.value;
                  if (!url) { toast.info("الصق الرابط في الحقل أولاً"); return; }
                  const coords = parseGoogleMapsCoords(url);
                  if (coords) {
                    set("latitude", coords.lat);
                    set("longitude", coords.lng);
                    toast.success(`✓ ${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`);
                  } else {
                    toast.error("لم يتم التعرف على الإحداثيات في هذا الرابط");
                  }
                }}
                className="px-3 py-2 rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs font-bold flex items-center gap-1 hover:bg-primary/20 transition shrink-0"
              >
                <Link size={13} /> استخراج
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Input
                label="خط العرض (Latitude)"
                type="number" step="any" placeholder="32.551445"
                value={v.latitude ?? ""}
                onChange={(e) => set("latitude", e.target.value ? Number(e.target.value) : null)}
              />
              <Input
                label="خط الطول (Longitude)"
                type="number" step="any" placeholder="35.851479"
                value={v.longitude ?? ""}
                onChange={(e) => set("longitude", e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            {v.latitude && v.longitude && (
              <a
                href={`https://www.google.com/maps?q=${v.latitude},${v.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
              >
                <MapPin size={10} /> تحقق من الموقع على خرائط جوجل
              </a>
            )}
          </div>

          <Input label="معرّف فيديو يوتيوب (YouTube ID)" placeholder="dQw4w9WgXcQ" value={v.youtube_id ?? ""} onChange={(e) => set("youtube_id", e.target.value)} />
          <p className="text-[11px] text-muted-foreground -mt-3">انسخ فقط الجزء بعد ?v= من رابط الفيديو على يوتيوب</p>

          <Input label="رابط صورة الغلاف" value={v.cover_image_url ?? ""} onChange={(e) => set("cover_image_url", e.target.value)} placeholder="https://..." />

          <Textarea label="وصف قصير" rows={2} value={v.short_description ?? ""} onChange={(e) => set("short_description", e.target.value)} />
          <Textarea label="قصة الشخصية" rows={5} value={v.story ?? ""} onChange={(e) => set("story", e.target.value)} />
          <Textarea label="ما لم يظهر في الحلقة (خلف الكواليس)" rows={5} value={v.behind_the_scenes ?? ""} onChange={(e) => set("behind_the_scenes", e.target.value)} />

          <Textarea
            label="تعليقات مختارة من الجمهور (كل تعليق في سطر، بلا أسماء)"
            rows={4}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />

          <Input label="رابط الريل على إنستغرام" dir="ltr" placeholder="https://www.instagram.com/reel/..." value={reel} onChange={(e) => setReel(e.target.value)} />
          <p className="text-[11px] text-muted-foreground -mt-3">لتحديث أرقام كل الحلقات مرة واحدة استخدم «تحديث أرقام إنستغرام وفيسبوك» أعلى الصفحة.</p>

          <div className="grid sm:grid-cols-3 gap-4">
            <Input label="إجمالي المشاهدات (إنستاجرام)" type="number" placeholder="مثال: 120500" value={v.instagram_views ?? ""} onChange={(e) => set("instagram_views", e.target.value ? Number(e.target.value) : null)} />
            <Input label="إجمالي الإعجابات (إنستاجرام)" type="number" placeholder="مثال: 5400" value={v.instagram_likes ?? ""} onChange={(e) => set("instagram_likes", e.target.value ? Number(e.target.value) : null)} />
            <Input label="إجمالي المشاركات (إنستاجرام)" type="number" placeholder="مثال: 1750" value={v.instagram_shares ?? ""} onChange={(e) => set("instagram_shares", e.target.value ? Number(e.target.value) : null)} />
          </div>

          <label className="flex items-center gap-3 p-3 rounded-lg bg-background/40 border border-border cursor-pointer">
            <input type="checkbox" checked={v.published ?? false} onChange={(e) => set("published", e.target.checked)} className="accent-[var(--gold)]" />
            <span className="text-sm text-foreground">نشر الحلقة على الموقع العام</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 p-6 border-t border-border">
          <button onClick={onClose} className="px-5 py-2.5 rounded-full border border-border text-sm">إلغاء</button>
          <button
            onClick={() => {
              if (!v.title?.trim()) { toast.error("العنوان مطلوب"); return; }
              if (!v.slug?.trim()) { toast.error("المعرّف (slug) مطلوب"); return; }
              if (!/^[a-z0-9\u0600-\u06ff-]+$/.test(v.slug)) { toast.error("المعرّف يحتوي على أحرف غير مسموح بها"); return; }
              const code = reelCode(reel);
              if (reel.trim() && !code) { toast.error("رابط الريل غير صحيح"); return; }
              const picked = comments.split("\n").map((c) => c.trim()).filter(Boolean);
              onSave({ ...v, instagram_code: code, audience_comments: picked.length ? picked : null });
            }}
            disabled={saving}
            className="px-6 py-2.5 rounded-full bg-gradient-warm text-primary-foreground text-sm font-bold shadow-glow disabled:opacity-60"
          >
            {saving ? "..." : "حفظ"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Input({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-foreground mb-1.5">{label}</span>
      <input {...props} className="w-full px-3 py-2.5 rounded-lg bg-input border border-border text-foreground text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none" />
    </label>
  );
}

function Textarea({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-foreground mb-1.5">{label}</span>
      <textarea {...props} className="w-full px-3 py-2.5 rounded-lg bg-input border border-border text-foreground text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none" />
    </label>
  );
}
