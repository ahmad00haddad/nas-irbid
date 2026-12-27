import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackSiteEvent } from "@/components/site/AnalyticsTracker";
import { HONEYPOT_INPUT_PROPS, useSpamGuard } from "@/lib/spam-guard";

/** «ذكّرني»: اشتراك واحد بالإيميل لكل حلقة جديدة. يوضع داخل بطاقة الحلقة القادمة الحمراء. */
export function RemindMe() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const spam = useSpamGuard();
  const { data: ready } = useQuery({
    queryKey: ["reminder-ready"],
    staleTime: Infinity,
    retry: false,
    queryFn: async () => ((await (await fetch("/api/email")).json()) as { ready: boolean }).ready,
  });

  if (!ready) return null;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (spam.isSpam(form)) return setState("sent");
    setError("");
    setState("sending");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: failed } = await (supabase as any).rpc("email_subscribe", {
      _email: String(new FormData(form).get("email") ?? ""),
    });
    if (failed || data !== "ok") {
      setState("idle");
      return setError(
        data === "invalid"
          ? "تأكّد من كتابة الإيميل."
          : data === "busy"
            ? "الطلبات كثيرة اليوم. جرّب غداً."
            : "لم ينجح الإرسال. جرّب مرة ثانية.",
      );
    }
    setState("sent");
    trackSiteEvent("form_submitted", "/reminder", { form: "reminder" });
  };

  if (state === "sent") {
    return (
      <p role="status" className="mt-5 flex items-start gap-2 text-sm font-bold leading-relaxed text-primary-foreground">
        <MailCheck size={18} className="mt-1 shrink-0 text-gold" aria-hidden="true" />
        افتح إيميلك واكبس «أكّد اشتراكي». إن لم تجد الرسالة، انظر في البريد غير المرغوب.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-card px-5 text-sm font-bold text-primary shadow-sm transition-transform active:scale-95"
      >
        <Bell size={16} aria-hidden="true" /> ذكّرني عند نزول الحلقة
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-5 w-full max-w-sm">
      <div className="flex gap-2">
        <input
          name="email"
          type="email"
          required
          autoFocus
          maxLength={254}
          autoComplete="email"
          dir="ltr"
          placeholder="name@example.com"
          aria-label="إيميلك"
          aria-invalid={!!error}
          aria-describedby="remind-note"
          className="h-11 min-w-0 flex-1 rounded-full border-0 bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-gold"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex h-11 shrink-0 items-center rounded-full bg-gold px-5 text-sm font-bold text-foreground disabled:opacity-60"
        >
          {state === "sending" ? <Loader2 size={16} className="animate-spin" aria-label="جاري الإرسال" /> : "ذكّرني"}
        </button>
      </div>
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <input {...HONEYPOT_INPUT_PROPS} />
      </div>
      <p id="remind-note" role={error ? "alert" : undefined} className="mt-2 text-xs leading-relaxed text-primary-foreground/85">
        {error || "رسالة واحدة لكل حلقة جديدة، وتلغيها متى شئت."}
      </p>
    </form>
  );
}
