import { useState } from "react";
import { Play } from "lucide-react";
import { Noon, NoonDot, faceFocus } from "@/components/site/Brand";
import { coverSrcSet, coverThumb } from "@/lib/covers";
import { videoMeta } from "@/lib/video-meta";

type Props = { slug: string; title: string; youtubeId: string; cover?: string | null };

/** صورة الضيف مع زر تشغيل بهوية البرنامج. مشغّل يوتيوب لا يُحمّل إلا بعد الضغط. */
export function EpisodeVideo({ slug, title, youtubeId, cover }: Props) {
  const [playing, setPlaying] = useState(false);
  const seconds = videoMeta[youtubeId]?.seconds;
  // على الموبايل يظهر نحو ثلثي عرض الصورة: نزيحها حتى يبقى الوجه في الوسط
  const x = Math.min(1, Math.max(0, (faceFocus(slug)[0] - 0.333) / 0.333));

  // حلقة بلا غلاف: يبقى مشغّل يوتيوب كما هو
  if (playing || !cover) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${youtubeId}${playing ? "?autoplay=1&playsinline=1" : ""}`}
        title={title}
        className="h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`شغّل حلقة ${title}`} className="group relative block h-full w-full overflow-hidden text-start">
      <img
        src={coverThumb(cover, 960)}
        srcSet={coverSrcSet(cover)}
        sizes="(max-width: 768px) 130vw, 576px"
        alt=""
        className="elastic-zoom h-full w-full object-cover"
        style={{ objectPosition: `${Math.round(x * 100)}% 20%` }}
      />
      <span className="absolute bottom-24 start-5 md:bottom-5 flex h-16 items-stretch overflow-hidden rounded-xl bg-card shadow-deep">
        <span className="grid w-16 place-items-center bg-primary">
          <Noon className="w-10 text-primary-foreground">
            <NoonDot>
              <Play className="h-[58%] w-[58%] translate-x-[6%] fill-current" strokeWidth={0} />
            </NoonDot>
          </Noon>
        </span>
        <span className="flex flex-col justify-center px-5 leading-tight">
          <span className="text-base font-bold text-primary">شاهد الحلقة</span>
          {seconds && (
            <span className="mt-1 text-xs text-muted-foreground" dir="ltr">
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
