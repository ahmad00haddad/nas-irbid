import { useId, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackSiteEvent } from "@/components/site/AnalyticsTracker";
import { HONEYPOT_INPUT_PROPS, useSpamGuard } from "@/lib/spam-guard";

const PLACES = {
  // داخل بطاقة الحلقة القادمة الحمراء
  card: {
    box: "mt-5",
    line: "",
    label: "ذكّرني بالحلقات الجديدة",
    open: "bg-card text-primary",
    note: "text-primary-foreground/85",
    sent: "text-primary-foreground",
    icon: "text-gold",
    input: "",
    send: "bg-gold text-foreground",
  },
  // تحت فيديو الحلقة مباشرة
  episode: {
    box: "relative z-20 mx-auto mt-6 flex w-full max-w-md flex-col items-center gap-3 text-center",
    line: "عجبتك الحكاية؟ نذكّرك بالجاية.",
    label: "ذكّرني",
    open: "bg-primary text-primary-foreground",
    note: "text-muted-foreground",
    sent: "text-foreground",
    icon: "text-primary",
    input: "ring-1 ring-border",
    send: "bg-primary text-primary-foreground",
  },
  // سطر ثابت بأول الفوتر، يبقى حتى لو لا توجد حلقة قادمة
  footer: {
    box: "flex flex-col gap-4 border-b border-card/15 pb-7 md:flex-row md:items-center md:justify-between md:pb-9",
    line: "نذكّرك بالإيميل كلما نزلت حلقة جديدة.",
    label: "ذكّرني",
    open: "bg-card text-primary",
    note: "text-card/75",
    sent: "text-card",
    icon: "text-gold",
    input: "",
    send: "bg-gold text-foreground",
  },
} as const;

/** «ذكّرني»: اشتراك واحد بالإيميل لكل حلقة جديدة. */
export function RemindMe({ place = "card" }: { place?: keyof typeof PLACES }) {
  const look = PLACES[place];
  const noteId = useId();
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
    trackSiteEvent("form_submitted", "/reminder", { form: "reminder", place });
  };

  if (state === "sent") {
    return (
      <div className={look.box}>
        <p
          role="status"
          className={`flex items-start gap-2 text-sm font-bold leading-relaxed ${look.sent}`}
        >
          <MailCheck size={18} className={`mt-1 shrink-0 ${look.icon}`} aria-hidden="true" />
          افتح إيميلك واكبس «أكّد اشتراكي». إن لم تجد الرسالة، انظر في البريد غير المرغوب.
        </p>
      </div>
    );
  }

  if (!open) {
    return (
      <div className={look.box}>
        {look.line && <p className={`font-bold ${look.sent}`}>{look.line}</p>}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold shadow-sm transition-transform active:scale-95 ${place === "footer" ? "self-start md:self-auto" : ""} ${look.open}`}
        >
          <Bell size={16} aria-hidden="true" /> {look.label}
        </button>
      </div>
    );
  }

  return (
    <div className={look.box}>
      {look.line && <p className={`font-bold ${look.sent}`}>{look.line}</p>}
      <form onSubmit={submit} className="relative w-full max-w-sm">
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
            aria-describedby={noteId}
            className={`h-11 w-0 min-w-0 flex-1 rounded-full border-0 bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-gold ${look.input}`}
          />
          <button
            type="submit"
            disabled={state === "sending"}
            className={`inline-flex h-11 shrink-0 items-center rounded-full px-5 text-sm font-bold disabled:opacity-60 ${look.send}`}
          >
            {state === "sending" ? (
              <Loader2 size={16} className="animate-spin" aria-label="جاري الإرسال" />
            ) : (
              "ذكّرني"
            )}
          </button>
        </div>
        <div className="sr-only" aria-hidden="true">
          <input {...HONEYPOT_INPUT_PROPS} />
        </div>
        <p
          id={noteId}
          role={error ? "alert" : undefined}
          className={`mt-2 text-xs leading-relaxed ${look.note}`}
        >
          {error || "رسالة واحدة لكل حلقة جديدة، وتلغيها متى شئت."}
        </p>
      </form>
    </div>
  );
}
