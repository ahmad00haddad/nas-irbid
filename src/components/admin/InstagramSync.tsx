import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Run = {
  created_at: string;
  finished_at: string | null;
  updated_count: number | null;
  error: string | null;
};
type Status = { last: Run | null; last_success: string | null };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

async function fetchStatus(): Promise<Status> {
  const { data, error } = await db.rpc("instagram_sync_status");
  if (error) throw error;
  return data as Status;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("ar-JO-u-nu-latn", {
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  });

function describe(status: Status | undefined): string {
  const last = status?.last;
  if (!last) return "لم يعمل السحب بعد. أول تشغيل الساعة 4 صباحاً.";
  if (last.error === "not_connected")
    return "بانتظار ربط حساب Meta. الأرقام المحفوظة ظاهرة كما هي.";
  if (!last.finished_at) return "جاري السحب، أو لم يصل رد بعد.";
  const success = status?.last_success ? ` آخر نجاح كامل: ${when(status.last_success)}.` : "";
  if (last.error) return `آخر محاولة لم تكتمل (${last.error}).${success}`;
  return `آخر تحديث: ${when(last.finished_at)}، ${last.updated_count ?? 0} حلقة.`;
}

/** حالة السحب اليومي لأرقام إنستغرام، وزر تشغيله الآن. */
export function InstagramSync() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data, isError } = useQuery({ queryKey: ["instagram-sync"], queryFn: fetchStatus });

  const run = async () => {
    setBusy(true);
    try {
      const { error } = await db.rpc("instagram_sync_request");
      if (error) throw error;
      let status = await fetchStatus();
      for (let i = 0; i < 15 && !status.last?.finished_at; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        status = await fetchStatus();
      }
      qc.setQueryData(["instagram-sync"], status);
      qc.invalidateQueries({ queryKey: ["admin-episodes"] });
      if (status.last?.finished_at && !status.last.error) toast.success("تحدّثت الأرقام");
      else toast.info(describe(status));
    } catch (e) {
      console.error(e);
      toast.error("تعذّر تشغيل السحب");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-card p-4"
      aria-label="أرقام إنستغرام"
    >
      <div className="min-w-0">
        <h2 className="text-sm font-bold text-foreground">أرقام إنستغرام</h2>
        <p className="mt-1 break-words text-xs text-muted-foreground">
          {isError ? "تعذّرت قراءة حالة السحب." : describe(data)}
        </p>
      </div>
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground disabled:opacity-50"
      >
        <RefreshCw size={14} className={busy ? "animate-spin" : ""} />{" "}
        {busy ? "جاري التحديث…" : "حدّث الآن"}
      </button>
    </section>
  );
}
