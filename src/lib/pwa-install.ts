import { useEffect, useState } from "react";
import { trackSiteEvent } from "@/components/site/AnalyticsTracker";

/**
 * زر التثبيت الذكي: أندرويد/كروم يثبّت بنقرة، وغيره يفتح خطوات جهازه.
 * المتصفح قد يرسل beforeinstallprompt قبل تحميل React، لذلك نلتقطه بسكربت صغير في <head>.
 */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
declare global {
  interface Window {
    __nasInstall?: InstallPromptEvent | null;
  }
}

const CHANGED = "nas-install-changed";
const OPEN_STEPS = "nas-install-steps";

export const INSTALL_CAPTURE_SCRIPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__nasInstall=e;dispatchEvent(new Event("${CHANGED}"))});addEventListener("appinstalled",function(){window.__nasInstall=null;document.documentElement.dataset.installed="1";dispatchEvent(new Event("${CHANGED}"))})`;

export type Device = "ios" | "android" | "desktop";

export function detectDevice(): Device {
  const ua = navigator.userAgent;
  // iPadOS يعرّف نفسه كـ Mac لكن بشاشة لمس
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return /Android/.test(ua) ? "android" : "desktop";
}

/** متصفحات انستغرام وفيسبوك الداخلية لا تستطيع التثبيت. */
export const isInAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly/i.test(navigator.userAgent);

function isInstalled() {
  return (
    document.documentElement.dataset.installed === "1" ||
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** null قبل التحميل، ثم: مثبّت / تثبيت بنقرة / خطوات يدوية. */
export function useInstallMode() {
  const [mode, setMode] = useState<null | "installed" | "prompt" | "steps">(null);
  useEffect(() => {
    const update = () => setMode(isInstalled() ? "installed" : window.__nasInstall ? "prompt" : "steps");
    update();
    window.addEventListener(CHANGED, update);
    return () => window.removeEventListener(CHANGED, update);
  }, []);
  return mode;
}

export async function requestInstall(from: string) {
  void trackSiteEvent("cta_click", window.location.pathname, { button: `install_${from}` });
  const event = window.__nasInstall;
  if (!event) {
    window.dispatchEvent(new Event(OPEN_STEPS));
    return;
  }
  // الحدث يُستخدم مرة واحدة فقط
  window.__nasInstall = null;
  await event.prompt();
  await event.userChoice;
  window.dispatchEvent(new Event(CHANGED));
}

export function onInstallSteps(cb: () => void) {
  window.addEventListener(OPEN_STEPS, cb);
  return () => window.removeEventListener(OPEN_STEPS, cb);
}
