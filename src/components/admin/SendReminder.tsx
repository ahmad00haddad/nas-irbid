import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Stats = { subscribers: number; waiting: Record<string, number> };

/** أرقام المشتركين. فارغ لغير المسؤول أو قبل تجهيز القاعدة. */
export function useReminderStats(enabled: boolean) {
  return useQuery({
    queryKey: ["reminder-stats"],
    enabled,
    retry: false,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).rpc("email_stats");
      if (error) throw error;
      return data as Stats;
    },
  }).data;
}

/** «أرسل التذكير»: يظهر على حلقة منشورة لها مشتركون لم تصلهم رسالتها. */
export function SendReminder({ episode, waiting }: { episode: { id: string; title: string }; waiting: number }) {
  const qc = useQueryClient();
  const [asking, setAsking] = useState(false);
  const send = useMutation({
    mutationFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).rpc("email_send_episode", { _episode: episode.id });
      if (error) throw error;
      return data as number;
    },
    onSuccess: (n) => {
      if (n === 0) toast.error("انتهت حصة الرسائل لليوم. جرّب غداً.");
      else if (n < waiting) toast.success(`يُرسل الآن إلى ${n}. الباقي ${waiting - n}: اكبس مرة ثانية غداً.`);
      else toast.success(`يُرسل الآن إلى ${n}`);
    },
    onError: () => toast.error("لم يُرسل التذكير. جرّب مرة ثانية."),
    onSettled: () => {
      setAsking(false);
      qc.invalidateQueries({ queryKey: ["reminder-stats"] });
      // إن رفضت خدمة الإرسال الدفعة تعود للانتظار، فيظهر الزر من جديد
      setTimeout(() => qc.invalidateQueries({ queryKey: ["reminder-stats"] }), 15000);
    },
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 p-2 text-xs font-bold text-primary hover:bg-primary/15"
        title="أرسل التذكير بالإيميل"
      >
        <Mail size={16} /> <span className="hidden md:inline">أرسل التذكير</span> ({waiting})
      </button>
      {asking &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="إرسال التذكير">
            <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-deep">
              <h2 className="font-display text-2xl text-foreground">أرسل التذكير؟</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                رسالة «نزلت حلقة {episode.title.trim()}» إلى {waiting} مشترك. لا يمكن التراجع بعد الإرسال.
              </p>
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => send.mutate()} disabled={send.isPending} className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">
                  {send.isPending ? "جاري الإرسال…" : "أرسل"}
                </button>
                <button type="button" onClick={() => setAsking(false)} disabled={send.isPending} className="rounded-full border border-border px-6 py-2.5 text-sm">
                  إلغاء
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
