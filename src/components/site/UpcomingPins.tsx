import L from "leaflet";
import { Marker, Popup, Tooltip } from "react-leaflet";
import { coverThumb } from "@/lib/covers";
import type { NextEpisode } from "@/lib/next-episode";

export type PlacedNext = NextEpisode & { lat: number; lng: number; later: boolean };

/** أقرب حلقة ثم التي بعدها فقط، مثل الرئيسية؛ ولا تظهر حلقة بلا موقع. */
export function placeUpcoming(list: NextEpisode[]): PlacedNext[] {
  return list.slice(0, 2).flatMap((n, i) =>
    n.lat != null && n.lng != null ? [{ ...n, lat: n.lat, lng: n.lng, later: i > 0 }] : [],
  );
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function pinIcon(n: PlacedNext) {
  const src = coverThumb(n.cover, 160);
  const face = src ? `<img src="${esc(src)}" alt="" class="nas-next-face" />` : "";
  const badge = n.later ? "" : `<span class="nas-next-badge">${esc(n.when || "قريباً")}</span>`;
  return new L.DivIcon({
    className: "custom-map-pin bg-transparent border-0",
    html: `<div class="nas-next ${n.later ? "nas-next-later" : ""}"><span class="nas-next-dot">${face}</span>${badge}</div>`,
    iconSize: [52, 52],
    iconAnchor: [26, 26],
    popupAnchor: [0, -30],
    tooltipAnchor: [0, -28],
  });
}

const icons = new globalThis.Map<string, L.DivIcon>();
function cachedIcon(n: PlacedNext) {
  const key = [n.id, n.cover, n.when, n.later].join("|");
  let icon = icons.get(key);
  if (!icon) icons.set(key, (icon = pinIcon(n)));
  return icon;
}

/** بطاقة الحلقة التي لم تُنشر: بلا رابط ولا اتجاهات. */
export function UpcomingCard({ next }: { next: PlacedNext }) {
  const img = coverThumb(next.cover, 640);
  return (
    <div dir="rtl" className="w-[248px] shrink-0 cursor-default rounded-xl p-2 font-sans sm:w-[270px]">
      {img && (
        <div className="relative mb-3 aspect-video overflow-hidden rounded-lg bg-secondary">
          <img
            src={img}
            alt={`صورة الحلقة ${next.title}`}
            className={`h-full w-full object-cover object-[center_20%] ${next.later ? "" : "brightness-[0.8]"}`}
          />
          <span className="absolute bottom-2 left-2 rounded-full bg-card px-3 py-0.5 font-display text-sm font-bold text-primary shadow">
            قريباً
          </span>
        </div>
      )}
      <div className="px-1 pb-1">
        <span className="text-[11px] font-bold text-primary">
          {next.later ? "وبعدها…" : "الحلقة القادمة"}
          {next.when && ` · ${next.when}`}
        </span>
        <h3 className="m-0 mt-0.5 font-display text-lg font-bold leading-tight text-foreground">{next.title}</h3>
        {next.teaser && <p className="!m-0 !mt-1.5 line-clamp-4 text-[12.5px] leading-relaxed text-muted-foreground">{next.teaser}</p>}
      </div>
    </div>
  );
}

/**
 * دبابيس الحلقات القادمة: «النقطة تنتظر صاحبها».
 * القادمة وجه بإطار متقطع وشارة، والتي بعدها دائرة متقطعة فارغة يكبر الوجه داخلها عند فتحها.
 */
export function UpcomingPins({ items, onOpen, openId }: {
  items: PlacedNext[];
  /** على الجوال تفتح اللوحة السفلية بدل النافذة */
  onOpen?: (n: PlacedNext) => void;
  openId?: string | null;
}) {
  return items.map((n) => (
    <Marker
      key={`${n.id}-${onOpen ? openId === n.id : ""}`}
      position={[n.lat, n.lng]}
      icon={cachedIcon(n)}
      zIndexOffset={n.later ? 400 : 500}
      eventHandlers={{
        add: (e) => {
          // إطار واحد حتى يبدأ الوجه من الصفر فتظهر حركته
          if (onOpen && openId === n.id) requestAnimationFrame(() => e.target.getElement()?.classList.add("is-open"));
        },
        click: () => onOpen?.(n),
        popupopen: (e) => e.target.getElement()?.classList.add("is-open"),
        popupclose: (e) => e.target.getElement()?.classList.remove("is-open"),
      }}
    >
      <Tooltip direction="top" opacity={1} className="leaflet-tooltip-nas" offset={[0, -4]}>
        {n.later ? "وبعدها…" : n.title}
      </Tooltip>
      {!onOpen && (
        <Popup className="leaflet-popup-nas" maxWidth={300} minWidth={248} autoPanPaddingTopLeft={[24, 130]} autoPanPaddingBottomRight={[24, 24]}>
          <UpcomingCard next={n} />
        </Popup>
      )}
    </Marker>
  ));
}

export const UPCOMING_PIN_CSS = `
  .nas-next { position: relative; width: 52px; height: 52px; display: grid; place-items: center; cursor: pointer; }
  .nas-next-dot {
    display: block;
    width: 52px;
    height: 52px;
    padding: 2px;
    border: 2.5px dashed #90101a;
    border-radius: 50%;
    background: #fdf6e8;
    box-shadow: 0 4px 14px rgba(0,0,0,.24);
    transition: scale .55s cubic-bezier(.34,1.3,.64,1);
  }
  .nas-next-face {
    display: block;
    width: 100% !important;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
    object-position: center 20%;
    filter: brightness(.72);
    transition: scale .6s cubic-bezier(.34,1.3,.64,1), filter .3s ease;
  }
  .nas-next-badge {
    position: absolute;
    top: calc(100% - 9px);
    left: 50%;
    translate: -50% 0;
    padding: 1px 10px 2px;
    border-radius: 999px;
    background: #fdf6e8;
    color: #90101a;
    font-family: var(--font-display);
    font-size: 13px;
    font-weight: 700;
    line-height: 1.5;
    white-space: nowrap;
    box-shadow: 0 2px 8px rgba(0,0,0,.22);
  }
  .nas-next-later .nas-next-dot { scale: .62; background: rgba(253,246,232,.86); border-width: 3.5px; }
  .nas-next-later .nas-next-face { scale: 0; filter: none; }
  .custom-map-pin.is-open .nas-next-dot { scale: 1.1; }
  .custom-map-pin.is-open .nas-next-face { scale: 1; filter: none; }
  @media (hover: hover) {
    .custom-map-pin:hover .nas-next-dot { scale: 1.1; }
    .custom-map-pin:hover .nas-next-later .nas-next-dot { scale: .74; }
    .custom-map-pin.is-open:hover .nas-next-dot { scale: 1.1 !important; }
  }
  @media (prefers-reduced-motion: reduce) {
    .nas-next-dot, .nas-next-face { transition: none; }
  }
`;
