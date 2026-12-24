// إشعارات لوحة الإدارة فقط: لا تخزين مؤقت ولا اعتراض لأي طلب.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // حمولة غير مقروءة: نعرض النص الافتراضي
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "ناس إربد", {
      body: data.body || "وصل شيء جديد على الموقع",
      icon: "/icon-192.png?v=3",
      lang: "ar",
      dir: "rtl",
      tag: data.tag,
      data: { url: data.url || "/admin" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/admin", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        try {
          await client.navigate(url);
          return await client.focus();
        } catch {
          // نافذة لا يمكن توجيهها: نفتح واحدة جديدة
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
