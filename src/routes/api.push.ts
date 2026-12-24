import { createFileRoute } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { VAPID_PUBLIC_KEY } from "@/lib/push-key";
import { sendPush, type PushTarget } from "@/lib/web-push";

type Claimed = { title: string; body: string; url: string; targets: PushTarget[] };

/**
 * تناديه قاعدة البيانات عند وصول شيء جديد، برقم إشعار عشوائي يُستخدم مرة واحدة.
 * المحتوى والأجهزة تُقرأ من القاعدة نفسها، فلا يستطيع أحد من الخارج إرسال إشعار.
 */
export const Route = createFileRoute("/api/push")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const input = (await request.json().catch(() => null)) as { id?: unknown } | null;
        const id = typeof input?.id === "string" ? input.id : "";
        if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "bad id" }, { status: 400 });

        const privateKey = process.env.VAPID_PRIVATE_KEY;
        if (!privateKey) {
          console.error("[push] VAPID_PRIVATE_KEY is missing");
          return Response.json({ error: "not configured" }, { status: 503 });
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = supabase as any;
        const { data, error } = await db.rpc("push_claim", { _id: id });
        if (error) {
          console.error("[push] claim failed", error.message);
          return Response.json({ error: "claim failed" }, { status: 502 });
        }
        const item = data as Claimed | null;
        if (!item) return Response.json({ error: "not found" }, { status: 404 });

        const vapid = { publicKey: VAPID_PUBLIC_KEY, privateKey, subject: "https://nas-irbid.com" };
        const payload = { title: item.title, body: item.body, url: item.url, tag: id };
        const statuses = await Promise.all(
          item.targets.map(async (target) => {
            try {
              const status = await sendPush(target, payload, vapid);
              // الجهاز ألغى الاشتراك أو حذف التطبيق
              if (status === 404 || status === 410) await db.rpc("push_gone", { _id: id, _endpoint: target.endpoint });
              else if (status >= 400) console.error("[push] rejected", new URL(target.endpoint).host, status);
              return status;
            } catch (e) {
              console.error("[push] send failed", e);
              return 0;
            }
          }),
        );
        return Response.json({ statuses });
      },
    },
  },
});
