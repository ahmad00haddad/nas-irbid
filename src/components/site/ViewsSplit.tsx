import { formatCount } from "@/lib/format-count";

/** توزيع المشاهدات على المنصّتين ومجموعها. لا يظهر إن لم تُدخل أرقام فيسبوك. */
export function ViewsSplit({ instagram, facebook, className = "" }: { instagram: number; facebook: number; className?: string }) {
  if (!facebook) return null;
  const items = [
    { label: "إنستغرام", value: instagram },
    { label: "فيسبوك", value: facebook },
    { label: "المجموع", value: instagram + facebook },
  ];
  return (
    <dl data-nosnippet="" aria-label="المشاهدات" className={`grid max-w-sm grid-cols-3 rounded-2xl border border-border/60 bg-card py-3 text-center ${className}`}>
      {items.map((i, n) => (
        <div key={i.label} className="flex flex-col-reverse px-2 [&:not(:last-child)]:border-l [&:not(:last-child)]:border-border/60">
          <dt className="text-[11px] text-muted-foreground">{i.label}</dt>
          <dd className={`whitespace-nowrap font-display text-base ${n === 2 ? "text-primary" : "text-foreground"}`}>{formatCount(i.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
