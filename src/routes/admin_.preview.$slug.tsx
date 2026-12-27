import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { createPortal } from "react-dom";
import { ArrowRight } from "lucide-react";
import { EpisodePage } from "@/components/site/EpisodePage";
import type { PublicEpisode } from "@/components/site/PublicEpisodeCard";
import { ErrorState } from "@/components/ui/error-state";
import { supabase } from "@/integrations/supabase/client";

/** معاينة صفحة الحلقة قبل نشرها. قاعدة البيانات لا تعيد المسوّدة إلا لحساب الإدارة. */
export const Route = createFileRoute("/admin_/preview/$slug")({
  // الجلسة محفوظة في المتصفح، فلا يستطيع الخادم قراءة المسوّدة
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
  },
  loader: async ({ params }) => {
    const { data, error } = await supabase.from("episodes").select("*").eq("slug", params.slug).maybeSingle();
    if (error) throw error;
    if (!data) throw notFound();
    return data;
  },
  head: () => ({ meta: [{ title: "معاينة حلقة · ناس إربد" }, { name: "robots", content: "noindex" }] }),
  component: EpisodePreview,
  notFoundComponent: () => (
    <div className="container mx-auto px-6 py-20">
      <ErrorState
        title="الحلقة غير موجودة"
        description="تأكد من أنك داخل بحساب الإدارة، وأن رابط الحلقة لم يتغيّر."
        variant="notfound"
        backTo={{ to: "/admin/episodes", label: "العودة إلى الحلقات" }}
      />
    </div>
  ),
  errorComponent: () => (
    <div className="container mx-auto px-6 py-20">
      <ErrorState
        title="تعذّر تحميل المعاينة"
        description="تحقق من الاتصال ثم حاول مرة أخرى."
        variant="generic"
        action={{ label: "إعادة المحاولة", onClick: () => window.location.reload() }}
      />
    </div>
  ),
});

function EpisodePreview() {
  const ep = Route.useLoaderData() as unknown as PublicEpisode & Record<string, any>;
  return (
    <>
      <EpisodePage ep={ep} />
      {/* خارج حركة انتقال الصفحة، وإلا ثبت الشريط بآخر الصفحة لا بآخر الشاشة */}
      {createPortal(
        <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-4 rounded-full bg-foreground py-2.5 pe-5 ps-3 text-sm text-background shadow-deep">
            <Link to="/admin/episodes" className="inline-flex items-center gap-1.5 rounded-full bg-background/15 px-3 py-1.5 font-bold hover:bg-background/25">
              <ArrowRight size={14} /> الإدارة
            </Link>
            <span>{ep.published ? "معاينة: الحلقة منشورة" : "معاينة: لا يراها الزوار بعد"}</span>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
