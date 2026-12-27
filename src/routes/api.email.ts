import { createFileRoute } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import {
  REMINDER_FROM,
  REMINDER_REPLY_TO,
  confirmMail,
  episodeMail,
  oneClickUrl,
  type ReminderEpisode,
} from "@/lib/reminder-email";

type Claimed = { confirm: boolean; episode: ReminderEpisode | null; targets: { email: string; token: string }[] };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * تناديه قاعدة البيانات برقم دفعة عشوائي يُستخدم مرة واحدة.
 * العناوين والمحتوى تُقرأ من القاعدة نفسها، فلا يستطيع أحد من الخارج إرسال رسالة.
 */
export const Route = createFileRoute("/api/email")({
  server: {
    handlers: {
      // تظهر خانة الاشتراك فقط بعد وضع مفتاح الإرسال
      GET: async () => Response.json({ ready: !!process.env.RESEND_API_KEY }),
      POST: async ({ request }) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = supabase as any;

        const off = new URL(request.url).searchParams.get("u");
        if (off !== null) {
          if (!UUID.test(off)) return Response.json({ error: "bad token" }, { status: 400 });
          const { error } = await db.rpc("email_unsubscribe", { _token: off });
          return Response.json({ ok: !error }, { status: error ? 502 : 200 });
        }

        const input = (await request.json().catch(() => null)) as { id?: unknown } | null;
        const id = typeof input?.id === "string" ? input.id : "";
        if (!UUID.test(id)) return Response.json({ error: "bad id" }, { status: 400 });

        const key = process.env.RESEND_API_KEY;
        if (!key) {
          console.error("[email] RESEND_API_KEY is missing");
          return Response.json({ error: "not configured" }, { status: 503 });
        }

        const { data, error } = await db.rpc("email_claim", { _id: id });
        if (error) {
          console.error("[email] claim failed", error.message);
          return Response.json({ error: "claim failed" }, { status: 502 });
        }
        const batch = data as Claimed | null;
        if (!batch) return Response.json({ error: "not found" }, { status: 404 });

        const { episode } = batch;
        const mails =
          batch.confirm || episode
            ? batch.targets.map(({ email, token }) => ({
                from: REMINDER_FROM,
                reply_to: REMINDER_REPLY_TO,
                to: [email],
                ...(batch.confirm ? confirmMail(token) : episodeMail(episode!, token)),
                ...(batch.confirm
                  ? {}
                  : {
                      headers: {
                        "List-Unsubscribe": `<${oneClickUrl(token)}>`,
                        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                      },
                    }),
              }))
            : [];

        // المحاولات تحمل الرقم نفسه، فلا تكرّر الخدمة الرسالة. الرفض يعيد الدفعة للانتظار،
        // أما انقطاع الشبكة فقد يعني أنها وصلت، فلا نعيدها.
        let rejected = mails.length === 0;
        for (let attempt = 0; mails.length && attempt < 3; attempt++) {
          if (attempt) await new Promise((done) => setTimeout(done, attempt * 1500));
          try {
            const res = await fetch("https://api.resend.com/emails/batch", {
              method: "POST",
              headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": id },
              body: JSON.stringify(mails),
              signal: AbortSignal.timeout(8000),
            });
            rejected = !res.ok;
            if (res.ok) break;
            console.error("[email] rejected", res.status, (await res.text()).slice(0, 300));
            if (res.status < 500 && res.status !== 429) break;
          } catch (e) {
            rejected = false;
            console.error("[email] send failed", e);
          }
        }
        const { error: failed } = await db.rpc("email_result", { _id: id, _ok: !rejected });
        if (failed) console.error("[email] result not saved", failed.message);
        return Response.json({ ok: !rejected, count: mails.length }, { status: rejected ? 502 : 200 });
      },
    },
  },
});
