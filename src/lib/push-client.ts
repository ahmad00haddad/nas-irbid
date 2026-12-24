import { supabase } from "@/integrations/supabase/client";
import { VAPID_PUBLIC_KEY } from "@/lib/push-key";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export const pushSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

async function save(subscription: PushSubscription) {
  const { endpoint, keys } = subscription.toJSON();
  const { error } = await db.rpc("push_subscribe", { _endpoint: endpoint, _p256dh: keys?.p256dh, _auth: keys?.auth });
  if (error) throw error;
}

/** هل الإشعارات مفعّلة على هذا الجهاز؟ يعيد تسجيل الاشتراك إن وُجد حتى يبقى محفوظاً. */
export async function syncPush(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const subscription = await currentSubscription();
  if (!subscription) return false;
  await save(subscription);
  return true;
}

/** يُنادى من ضغطة زر مباشرة: آيفون يرفض طلب الإذن بغير ذلك. */
export async function enablePush(): Promise<"on" | "denied"> {
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  await navigator.serviceWorker.register("/push-sw.js", { scope: "/" });
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_PUBLIC_KEY }));
  await save(subscription);
  return "on";
}

export async function disablePush() {
  if (!pushSupported()) return;
  const subscription = await currentSubscription();
  if (!subscription) return;
  const { error } = await db.rpc("push_unsubscribe", { _endpoint: subscription.endpoint });
  await subscription.unsubscribe();
  if (error) throw error;
}

export async function testPush() {
  const { error } = await db.rpc("push_test");
  if (error) throw error;
}
