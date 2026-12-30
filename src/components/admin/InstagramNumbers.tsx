import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { parseCount } from "@/lib/parse-count";

const FIELDS = [
  { key: "instagram_views", label: "مشاهدات" },
  { key: "instagram_likes", label: "إعجابات" },
  { key: "instagram_shares", label: "مشاركات" },
  { key: "facebook_views", label: "فيسبوك: مشاهدات" },
  { key: "facebook_likes", label: "فيسبوك: إعجابات" },
  { key: "facebook_shares", label: "فيسبوك: مشاركات" },
] as const;

type Field = (typeof FIELDS)[number]["key"];
type Row = { id: string; title: string; published: boolean; instagram_code: string | null } & Record<
  Field,
  number | null
>;

/** أرقام إنستغرام لكل الحلقات في مكان واحد: افتح الريل، اكتب الرقم كما تراه، ثم احفظ مرة واحدة. */
export function InstagramNumbers({ episodes }: { episodes: Row[] }) {
  const qc = useQueryClient();
  // ما كتبه المستخدم فقط، بمفتاح "id:field"
  const [typed, setTyped] = useState<Record<string, string>>({});
  const rows = episodes.filter((ep) => ep.published);

  const changes = rows.flatMap((ep) => {
    const patch: Partial<Record<Field, number>> = {};
    for (const { key } of FIELDS) {
      const text = typed[`${ep.id}:${key}`]?.trim();
      const value = text ? parseCount(text) : null;
      if (value !== null && value !== ep[key]) patch[key] = value;
    }
    return Object.keys(patch).length ? [{ id: ep.id, title: ep.title, patch }] : [];
  });
  const invalid = Object.values(typed).some((t) => t.trim() && parseCount(t) === null);

  const save = useMutation({
    mutationFn: async () => {
      for (const { id, title, patch } of changes) {
        const { data, error } = await supabase.from("episodes").update(patch).eq("id", id).select("id");
        if (error || !data.length) throw new Error(`لم تُحفظ أرقام «${title}»`);
      }
    },
    onSuccess: () => {
      setTyped({});
      toast.success("تحدّثت الأرقام على الموقع");
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["admin-episodes"] });
      qc.invalidateQueries({ queryKey: ["public-episodes"] });
    },
  });

  return (
    <details className="mb-6 rounded-xl border border-border/60 bg-card">
      <summary className="cursor-pointer p-4 text-sm font-bold text-foreground">تحديث أرقام إنستغرام وفيسبوك</summary>
      <div className="border-t border-border/60 p-4">
        <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
          الصف الأول لإنستغرام والثاني لفيسبوك. افتح الريل، واكتب الرقم كما تراه (113K أو 9,856). الخانة الفارغة تبقى على رقمها الحالي.
        </p>
        <ul className="divide-y divide-border/50">
          {rows.map((ep) => (
            <li key={ep.id} className="grid gap-2 py-3 md:grid-cols-[1fr_22rem] md:items-center">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-foreground">{ep.title}</span>
                {ep.instagram_code ? (
                  <a
                    href={`https://www.instagram.com/p/${ep.instagram_code}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 py-1 text-xs font-bold text-primary hover:underline"
                  >
                    افتح الريل <ExternalLink size={12} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="shrink-0 text-xs text-muted-foreground">بلا رابط ريل</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {FIELDS.map(({ key, label }) => {
                  const id = `${ep.id}:${key}`;
                  const text = typed[id] ?? "";
                  const bad = !!text.trim() && parseCount(text) === null;
                  return (
                    <label key={key} className="block">
                      <span className="mb-1 block text-[11px] text-muted-foreground">{label}</span>
                      <input
                        dir="ltr"
                        value={text}
                        placeholder={ep[key]?.toLocaleString("en-US") ?? "-"}
                        aria-label={`${label} ${ep.title}`}
                        aria-invalid={bad}
                        onChange={(e) => setTyped((t) => ({ ...t, [id]: e.target.value }))}
                        className={`w-full rounded-lg border bg-input px-2 py-2 text-base text-foreground outline-none focus:border-primary md:text-sm ${bad ? "border-destructive" : "border-border"}`}
                      />
                    </label>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-end gap-3">
          {invalid && <span className="text-xs text-destructive">في رقم غير مفهوم</span>}
          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={save.isPending || invalid || !changes.length}
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            {save.isPending ? "جاري الحفظ…" : changes.length ? `احفظ (${changes.length} حلقة)` : "احفظ"}
          </button>
        </div>
      </div>
    </details>
  );
}
