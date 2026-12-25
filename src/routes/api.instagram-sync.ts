import { createFileRoute } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { fetchReelStats, type ReelStats } from "@/lib/instagram-stats";

// @ahmad00haddad: الحساب المتعاون في كل حلقات البرنامج
const INSTAGRAM_ACCOUNT_ID = "17841400858427716";

/**
 * تناديه قاعدة البيانات مرة كل يوم برقم تشغيل عشوائي يُستخدم مرة واحدة.
 * لا يقبل أرقاماً من الطلب: يقرأها من Meta ثم يحفظها بالرقم نفسه.
 */
export const Route = createFileRoute("/api/instagram-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const input = (await request.json().catch(() => null)) as { id?: unknown } | null;
        const id = typeof input?.id === "string" ? input.id : "";
        if (!/^[0-9a-f-]{36}$/i.test(id))
          return Response.json({ error: "bad id" }, { status: 400 });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = supabase as any;
        const { data: codes, error } = await db.rpc("instagram_sync_claim", { _id: id });
        if (error) {
          console.error("[instagram] claim failed", error.message);
          return Response.json({ error: "claim failed" }, { status: 502 });
        }
        if (!codes) return Response.json({ error: "not found" }, { status: 404 });

        let rows: ReelStats[] = [];
        let problem: string | null = null;
        const token = process.env.META_ACCESS_TOKEN;
        if (!token) {
          problem = "not_connected";
        } else {
          try {
            rows = await fetchReelStats(token, INSTAGRAM_ACCOUNT_ID, codes as string[]);
            if (rows.length < codes.length)
              problem = `missing ${codes.length - rows.length} of ${codes.length} reels`;
          } catch (e) {
            problem = e instanceof Error ? e.message : "unknown error";
          }
        }
        if (problem) console.error("[instagram]", problem);

        const saved = await db.rpc("instagram_sync_finish", {
          _id: id,
          _rows: rows,
          _error: problem,
        });
        if (saved.error) {
          console.error("[instagram] save failed", saved.error.message);
          return Response.json({ error: "save failed" }, { status: 502 });
        }
        return Response.json({ ok: !problem });
      },
    },
  },
});
