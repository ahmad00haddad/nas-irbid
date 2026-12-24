import { useEffect, useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { toast } from "sonner";
import { detectDevice } from "@/lib/pwa-install";
import { disablePush, enablePush, pushSupported, syncPush, testPush } from "@/lib/push-client";

type State = "hidden" | "install" | "denied" | "off" | "on";

/** تفعيل إشعارات الهاتف. لا يظهر على الحاسوب. */
export function PushToggle() {
  const [state, setState] = useState<State>("hidden");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (detectDevice() === "desktop") return;
    // آيفون لا يتيح الإشعارات إلا من التطبيق المثبّت
    if (!pushSupported()) return setState("install");
    if (Notification.permission === "denied") return setState("denied");
    syncPush()
      .then((on) => setState(on ? "on" : "off"))
      .catch(() => setState("off"));
  }, []);

  if (state === "hidden") return null;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      console.error(e);
      toast.error("لم تنجح العملية", { description: "حاول مرة ثانية. على متصفح Brave فعّل «خدمات Google للإشعارات» من إعدادات الخصوصية." });
    } finally {
      setBusy(false);
    }
  };

  const text = {
    install: "ثبّت الموقع على الشاشة الرئيسية وافتحه من أيقونته، ثم فعّل الإشعارات من هنا.",
    denied: "الإشعارات محظورة لهذا الموقع. اسمح بها من إعدادات الهاتف ثم افتح التطبيق من جديد.",
    off: "يصلك إشعار عند وصول سؤال أو اقتراح أو رسالة.",
    on: "مفعّلة على هذا الهاتف.",
  }[state];
  const Icon = state === "on" ? BellRing : Bell;
  const secondary = "rounded-full border border-border px-4 py-2.5 text-sm text-foreground disabled:opacity-50";

  return (
    <section className="mb-8 rounded-2xl border border-border/60 bg-card p-5" aria-label="إشعارات الهاتف">
      <div className="flex items-start gap-3">
        <Icon size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-bold text-foreground">إشعارات الهاتف</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
        </div>
      </div>
      {state === "off" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(async () => setState(await enablePush()))}
          className="elastic-tap mt-4 w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "جاري التفعيل…" : "فعّل الإشعارات"}
        </button>
      )}
      {state === "on" && (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(async () => { await testPush(); toast.success("أُرسل إشعار تجريبي"); })}
            className={secondary}
          >
            جرّب إشعاراً
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(async () => { await disablePush(); setState("off"); })}
            className={secondary}
          >
            إيقاف
          </button>
        </div>
      )}
    </section>
  );
}
