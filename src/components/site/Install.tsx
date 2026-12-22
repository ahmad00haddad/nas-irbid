import { useEffect, useState, type ReactNode } from "react";
import { Compass, Download, MoreVertical, PlusSquare, Share, X } from "lucide-react";
import { InstallIcon } from "@/components/site/icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { detectDevice, isInAppBrowser, onInstallSteps, requestInstall, useInstallMode, type Device } from "@/lib/pwa-install";

const WATCHED = "nas-irbid-watched";
const DISMISSED = "nas-irbid-install-dismissed";
const WATCH_MS = 20_000;

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string) => {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // التصفح الخاص قد يمنع التخزين
  }
};

const icon = "mx-1 inline align-[-3px] text-primary";

const STEPS: Record<Device, ReactNode[]> = {
  ios: [
    <>اضغط زر المشاركة <Share size={17} className={icon} /> في شريط المتصفح.</>,
    <>اختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> <PlusSquare size={17} className={icon} /></>,
    <>اضغط <strong>«إضافة»</strong>، وبتلاقي ناس إربد بين تطبيقاتك.</>,
  ],
  android: [
    <>اضغط زر القائمة <MoreVertical size={17} className={icon} /> في أعلى المتصفح.</>,
    <>اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</>,
    <>أكّد التثبيت، وبتلاقي ناس إربد بين تطبيقاتك.</>,
  ],
  desktop: [
    <>افتح الموقع من Chrome أو Edge.</>,
    <>اضغط أيقونة التثبيت <Download size={17} className={icon} /> في نهاية شريط العنوان، ثم <strong>«تثبيت»</strong>.</>,
  ],
};

/** لوحة الخطوات: مركّبة مرة واحدة في __root وتفتح من أي زر تثبيت. */
export function InstallSteps() {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<Device>("ios");
  const [inApp, setInApp] = useState(false);

  useEffect(
    () =>
      onInstallSteps(() => {
        setDevice(detectDevice());
        setInApp(isInAppBrowser());
        setOpen(true);
      }),
    [],
  );

  const steps = inApp
    ? [
        <>اضغط زر القائمة <MoreVertical size={17} className={icon} /> أو <span dir="ltr">•••</span> في أعلى الشاشة.</>,
        <>اختر <strong>«فتح في المتصفح»</strong> <Compass size={17} className={icon} /></>,
        <>من هناك اضغط «ثبّت التطبيق» مرة ثانية.</>,
      ]
    : STEPS[device];

  return (
    <BottomSheet open={open} onOpenChange={setOpen} title={inApp ? "افتح الموقع بالمتصفح أولاً" : "ثبّت ناس إربد على جهازك"}>
      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={i} className="flex items-start gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-warm text-sm font-bold text-primary-foreground">{i + 1}</span>
            <span className="pt-1 leading-relaxed text-foreground/90">{s}</span>
          </li>
        ))}
      </ol>
    </BottomSheet>
  );
}

/** بطاقة تظهر على الموبايل بعد تشغيل فيديو حلقة، مرة واحدة إلى أن يغلقها الزائر. */
export function InstallCard() {
  const mode = useInstallMode();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (read(DISMISSED)) return;
    if (read(WATCHED)) {
      setShow(true);
      return;
    }
    // النقر على مشغّل يوتيوب ينقل التركيز إلى الـ iframe، وهذا دليلنا الوحيد على التشغيل
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onBlur = () => {
      setTimeout(() => {
        if (timer || document.activeElement?.tagName !== "IFRAME") return;
        timer = setTimeout(() => {
          write(WATCHED);
          setShow(true);
        }, WATCH_MS);
      }, 0);
    };
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("blur", onBlur);
      clearTimeout(timer);
    };
  }, []);

  const visible = show && (mode === "prompt" || mode === "steps");

  return (
    <div className="md:hidden">
      <div className="fold" data-open={visible}>
        <div className="fold-clip">
          <div className="fold-inner px-6 pb-10">
            <div className="relative flex items-center gap-4 rounded-2xl border border-primary/30 bg-card p-4">
              <img src="/icon-192.png?v=3" alt="" width={52} height={52} loading="lazy" className="h-13 w-13 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="pe-6 font-display text-lg leading-snug text-foreground">خلّي ناس إربد على شاشتك</p>
                <button
                  type="button"
                  onClick={() => void requestInstall("card")}
                  className="elastic-tap mt-2 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
                >
                  <InstallIcon size={17} /> ثبّت التطبيق
                </button>
              </div>
              <button
                type="button"
                aria-label="إخفاء"
                onClick={() => {
                  write(DISMISSED);
                  setShow(false);
                }}
                className="absolute end-1 top-1 flex h-10 w-10 items-center justify-center text-muted-foreground"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
