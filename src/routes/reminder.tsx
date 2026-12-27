import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BellOff, BellRing, Loader2 } from "lucide-react";
import { Noon, NoonDot } from "@/components/site/Brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reminder")({
  component: ReminderPage,
  head: () => ({ meta: [{ title: "التذكير بالحلقات · ناس إربد" }, { name: "robots", content: "noindex" }] }),
});

const TEXT = {
  c: {
    ask: "نذكّرك بكل حلقة جديدة؟",
    note: "رسالة واحدة عند نزول كل حلقة، وتلغيها متى شئت.",
    button: "أكّد اشتراكي",
    done: "تمّ. نراك في الحلقة القادمة.",
  },
  u: {
    ask: "إلغاء التذكير؟",
    note: "سنحذف إيميلك من القائمة، ولن تصلك رسائل بعدها.",
    button: "ألغِ التذكير",
    done: "تمّ الإلغاء وحُذف إيميلك.",
  },
} as const;

/** الكبسة مقصودة: برامج فحص البريد تفتح الروابط وحدها، فلا نؤكد أو نلغي بمجرد الفتح. */
function ReminderPage() {
  const [link, setLink] = useState<{ kind: "c" | "u"; token: string } | null | undefined>(undefined);
  const [state, setState] = useState<"idle" | "busy" | "done" | "expired" | "error">("idle");

  useEffect(() => {
    const read = () => {
      const m = /^#([cu])=([0-9a-f-]{36})$/i.exec(window.location.hash);
      setLink(m ? { kind: m[1] as "c" | "u", token: m[2] } : null);
      setState("idle");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const go = async () => {
    if (!link) return;
    setState("busy");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any).rpc(link.kind === "c" ? "email_confirm" : "email_unsubscribe", {
      _token: link.token,
    });
    setState(error ? "error" : link.kind === "c" && !data ? "expired" : "done");
  };

  if (link === undefined) return <div className="min-h-[60vh]" />;
  const t = link && TEXT[link.kind];
  const heading = !t || state === "expired" ? "هذا الرابط لم يعد يعمل" : state === "done" ? t.done : t.ask;

  return (
    <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-6 py-20 text-center">
      <Noon className="mb-6 w-16 md:w-20">
        <NoonDot>{link?.kind === "u" ? <BellOff className="h-1/2 w-1/2" /> : <BellRing className="h-1/2 w-1/2" />}</NoonDot>
      </Noon>
      <h1 className="font-display text-4xl text-foreground md:text-5xl" aria-live="polite">{heading}</h1>
      {t && (state === "idle" || state === "busy" || state === "error") ? (
        <>
          <p className="mt-4 text-lg text-muted-foreground">{t.note}</p>
          <button
            type="button"
            onClick={go}
            disabled={state === "busy"}
            className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-8 font-bold text-primary-foreground disabled:opacity-60"
          >
            {state === "busy" && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
            {t.button}
          </button>
          {state === "error" && <p role="alert" className="mt-4 text-sm text-destructive">لم تنجح العملية. جرّب مرة ثانية.</p>}
        </>
      ) : (
        <Link to="/episodes" className="mt-8 font-bold text-primary underline-offset-4 hover:underline">شاهد الحلقات</Link>
      )}
    </div>
  );
}
