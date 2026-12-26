import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Check, X, MapPin, Phone, Trash2, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/admin/suggestions")({
  component: AdminSuggestions,
});

function ConfirmDialog({ title, description, onConfirm, onCancel }: {
  title: string; description: string; onConfirm: () => void; onCancel: () => void;
}) {
  // Portal: an animated ancestor in the admin layout would otherwise trap "fixed" inside the long page.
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
          <button onClick={onConfirm} className="px-4 py-2 rounded-full bg-destructive text-destructive-foreground text-sm font-bold">تأكيد الحذف</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function AdminSuggestions() {
  const qc = useQueryClient();
  const { isAdmin } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState<any>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-suggestions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guest_suggestions").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("guest_suggestions").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-suggestions"] });
      qc.invalidateQueries({ queryKey: ["admin-counts"] });
      toast.success("تم التحديث");
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      // RLS hides rows from non-admins without an error, so check that a row really went.
      const { data, error } = await supabase
        .from("guest_suggestions").delete().eq("id", id).select("id");
      if (error) throw error;
      if (!data.length) throw new Error("no row deleted");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-suggestions"] });
      qc.invalidateQueries({ queryKey: ["admin-counts"] });
      setConfirmDelete(null);
      toast.success("تم الحذف");
    },
    onError: () => toast.error("تعذّر حذف الاقتراح"),
  });

  const statuses: Record<string, { label: string; color: string }> = {
    new: { label: "جديد", color: "text-primary bg-primary/10" },
    contacted: { label: "تم التواصل", color: "text-blue-500 bg-blue-500/10" },
    approved: { label: "مقبول للتصوير", color: "text-green-500 bg-green-500/10" },
    rejected: { label: "غير مناسب", color: "text-muted-foreground bg-background/60" },
  };

  return (
    <div>
      <h1 className="font-display text-4xl text-foreground mb-2">اقتراحات الجمهور</h1>
      <p className="text-sm text-muted-foreground mb-8">شخصيات رشّحها متابعو البرنامج.</p>

      {isLoading ? <p className="text-muted-foreground text-sm">جاري التحميل…</p> :
       data.length === 0 ? (
        <div className="text-center p-12 rounded-2xl bg-card border border-dashed border-border">
          <p className="text-muted-foreground">لا اقتراحات بعد.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.map((s: any) => {
            const st = statuses[s.status] ?? statuses.new;
            return (
              <div key={s.id} className="p-6 rounded-2xl bg-card border border-border/60">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-bold tracking-widest px-2 py-0.5 rounded-full ${st.color}`}>{st.label}</span>
                      {s.profession && <span className="text-xs text-muted-foreground">{s.profession}</span>}
                    </div>
                    <h3 className="font-display text-xl text-foreground">{s.candidate_name}</h3>
                    {s.neighborhood && (
                      <div className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-1">
                        <MapPin size={12} /> {s.neighborhood}
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground shrink-0">
                    {new Date(s.created_at).toLocaleDateString("ar-JO")}
                  </div>
                </div>

                <p className="text-sm text-foreground/90 leading-relaxed mb-4 whitespace-pre-wrap">{s.story_summary}</p>

                {(s.submitter_name || s.contact_info) && (
                  <div className="text-xs text-muted-foreground border-t border-border/60 pt-3 mb-4 flex flex-wrap gap-x-4 gap-y-1">
                    {s.submitter_name && <span>المقترِح: {s.submitter_name}</span>}
                    {s.contact_info && <span className="inline-flex items-center gap-1"><Phone size={11} /> {s.contact_info}</span>}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {(["contacted", "approved", "rejected"] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => updateStatus.mutate({ id: s.id, status: st })}
                      disabled={s.status === st}
                      className="px-3 py-1.5 rounded-full border border-border text-xs hover:border-primary/60 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {st === "contacted" && <><Phone size={11} className="inline ms-1" /> تم التواصل</>}
                      {st === "approved" && <><Check size={11} className="inline ms-1" /> مقبول</>}
                      {st === "rejected" && <><X size={11} className="inline ms-1" /> غير مناسب</>}
                    </button>
                  ))}
                  {isAdmin && (
                    <button
                      onClick={() => setConfirmDelete(s)}
                      className="px-3 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:border-destructive/60 hover:text-destructive ms-auto"
                    >
                      <Trash2 size={11} className="inline ms-1" /> حذف
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="حذف الاقتراح"
          description={`هل أنت متأكد من حذف اقتراح «${confirmDelete.candidate_name}»؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={() => { if (!remove.isPending) remove.mutate(confirmDelete.id); }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
