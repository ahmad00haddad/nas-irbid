import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle,
  ChevronDown,
  ClipboardPaste,
  ExternalLink,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  STATUSES,
  changeCandidates,
  emptyCandidate,
  hiddenMatch,
  loadCandidates,
  matchesSearch,
  parseCandidates,
  type Candidate,
  type CandidateStatus,
} from "@/lib/guest-candidates";

export const Route = createFileRoute("/admin/candidates")({
  component: AdminCandidates,
});

const field =
  "w-full px-3 py-2 rounded-lg bg-background border border-border/60 text-sm text-foreground focus:border-primary outline-none";
const pill =
  "px-4 py-2 rounded-full border border-border text-sm text-foreground hover:border-primary/60 inline-flex items-center gap-2";
const primary =
  "px-5 py-2 rounded-full bg-gradient-warm text-primary-foreground text-sm font-bold disabled:opacity-50";
const num = (n: number) => n.toLocaleString("ar-JO");
const priorityLabel: Record<number, string> = { 1: "الأقوى", 2: "جيد", 3: "احتياط" };

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  // Portal: the animated admin wrapper would otherwise trap "fixed" inside the long page
  return createPortal(
    <div
      className="fixed inset-0 z-[60] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="bg-card border border-border/60 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-deep p-6"
      >
        <h3 className="font-display text-xl text-foreground mb-4">{title}</h3>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function Editor({
  value,
  saving,
  onSave,
  onClose,
}: {
  value: Candidate;
  saving: boolean;
  onSave: (c: Candidate) => void;
  onClose: () => void;
}) {
  const [c, setC] = useState(value);
  const [sources, setSources] = useState(value.sources.join("\n"));
  const set = (patch: Partial<Candidate>) => setC((p) => ({ ...p, ...patch }));
  const area = (key: "story" | "angle" | "irbid" | "contact" | "caution", label: string) => (
    <label className="block text-xs font-semibold text-muted-foreground">
      {label}
      <textarea
        rows={2}
        value={c[key]}
        onChange={(e) => set({ [key]: e.target.value })}
        className={`${field} mt-1 font-normal resize-y`}
      />
    </label>
  );
  return (
    <Modal title={value.name ? "تعديل الشخصية" : "شخصية جديدة"} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...c,
            name: c.name.trim(),
            sources: sources
              .split("\n")
              .map((s) => s.trim())
              .filter((s) => /^https?:\/\//.test(s)),
          });
        }}
      >
        <label className="block text-xs font-semibold text-muted-foreground">
          الاسم
          <input
            autoFocus
            required
            pattern=".*\S.*"
            value={c.name}
            onChange={(e) => set({ name: e.target.value })}
            className={`${field} mt-1`}
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block text-xs font-semibold text-muted-foreground">
            الفئة
            <select
              value={c.category}
              onChange={(e) => set({ category: e.target.value })}
              className={`${field} mt-1`}
            >
              {[...new Set<string>([...CATEGORIES, c.category])].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-muted-foreground">
            الأولوية
            <select
              value={c.priority}
              onChange={(e) => set({ priority: Number(e.target.value) })}
              className={`${field} mt-1`}
            >
              {[1, 2, 3].map((p) => (
                <option key={p} value={p}>
                  {priorityLabel[p]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-muted-foreground">
            سنة آخر دليل
            <input
              value={c.year}
              onChange={(e) => set({ year: e.target.value })}
              className={`${field} mt-1`}
            />
          </label>
        </div>
        {area("story", "القصة")}
        {area("angle", "زاوية الحلقة")}
        {area("irbid", "الدليل أنه من إربد")}
        {area("contact", "طريقة التواصل")}
        {area("caution", "انتباه")}
        <label className="block text-xs font-semibold text-muted-foreground">
          المصادر (رابط في كل سطر)
          <textarea
            rows={2}
            dir="ltr"
            value={sources}
            onChange={(e) => setSources(e.target.value)}
            className={`${field} mt-1 font-normal resize-y`}
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={pill}>
            إلغاء
          </button>
          <button type="submit" disabled={saving} className={primary}>
            {saving ? "جاري الحفظ…" : "حفظ"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Importer({
  saving,
  onImport,
  onClose,
}: {
  saving: boolean;
  onImport: (l: Candidate[]) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState("");
  const submit = () => {
    try {
      const list = parseCandidates(value);
      if (!list.length) throw new Error("empty");
      onImport(list);
    } catch {
      toast.error("النص الملصوق ليس قائمة صحيحة");
    }
  };
  return (
    <Modal title="لصق قائمة شخصيات" onClose={onClose}>
      <p className="text-sm text-muted-foreground mb-3">
        الأسماء الموجودة مسبقاً لا تتكرر ولا تتغيّر.
      </p>
      <textarea
        autoFocus
        aria-label="القائمة"
        rows={10}
        dir="ltr"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={`${field} font-mono text-xs`}
      />
      <div className="flex justify-end gap-2 pt-4">
        <button onClick={onClose} className={pill}>
          إلغاء
        </button>
        <button onClick={submit} disabled={saving || !value.trim()} className={primary}>
          {saving ? "جاري الحفظ…" : "إضافة"}
        </button>
      </div>
    </Modal>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-bold text-muted-foreground mb-1">{label}</div>
      <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
        {children}
      </div>
    </div>
  );
}

function AdminCandidates() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [importing, setImporting] = useState(false);
  const [removing, setRemoving] = useState<Candidate | null>(null);

  // هيدر الموقع يختفي عند النزول ويعود عند الصعود (Header.tsx)، وشريط البحث يلتصق تحته
  const [headerHidden, setHeaderHidden] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) =>
    setHeaderHidden(y > (scrollY.getPrevious() ?? 0) && y > 150),
  );

  const {
    data = [],
    isLoading,
    isError,
  } = useQuery({ queryKey: ["guest-candidates"], queryFn: loadCandidates });

  const change = useMutation({
    mutationFn: changeCandidates,
    onSuccess: (list) => {
      qc.setQueryData(["guest-candidates"], list);
      toast.success("تم الحفظ");
    },
    onError: () => toast.error("تعذّر الحفظ"),
  });
  const patch = (id: string, p: Partial<Candidate>) =>
    change.mutate((list) => list.map((c) => (c.id === id ? { ...c, ...p } : c)));

  const rows = useMemo(() => {
    return data
      .filter((c) => (!category || c.category === category) && (!status || c.status === status))
      .filter((c) => matchesSearch(c, q))
      .sort((a, b) => a.priority - b.priority);
  }, [data, q, category, status]);
  const categories = [...new Set<string>([...CATEGORIES, ...data.map((c) => c.category)])];

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-4xl text-foreground mb-2">مرشّحو الحلقات</h1>
          <p className="text-sm text-muted-foreground">
            شخصيات من إربد نختار منها الحلقات القادمة. لا يراها الزوّار.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setImporting(true)} className={pill}>
            <ClipboardPaste size={14} /> لصق قائمة
          </button>
          <button
            onClick={() => setEditing(emptyCandidate())}
            className={`${primary} inline-flex items-center gap-2`}
          >
            <Plus size={14} /> شخصية
          </button>
        </div>
      </div>

      <div
        className={`md:sticky ${headerHidden ? "md:top-0" : "md:top-20"} transition-[top] duration-300 z-20 -mx-2 px-2 py-2 mb-1 rounded-b-xl bg-background grid grid-cols-2 sm:grid-cols-[1fr_auto_auto] gap-2`}
      >
        <div className="relative col-span-2 sm:col-span-1">
          <Search
            size={14}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            aria-label="بحث"
            placeholder="ابحث بأي كلمة: اسم، مهنة، مكان، جنسية"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={`${field} ps-9 pe-10`}
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="مسح البحث"
              className="absolute end-1 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-primary"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <select
          aria-label="الفئة"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={field}
        >
          <option value="">كل الفئات</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c} ({num(data.filter((x) => x.category === c).length)})
            </option>
          ))}
        </select>
        <select
          aria-label="الحالة"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={field}
        >
          <option value="">كل الحالات</option>
          {Object.entries(STATUSES).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label} ({num(data.filter((x) => x.status === k).length)})
            </option>
          ))}
        </select>
      </div>

      {data.length > 0 && (
        <p aria-live="polite" className="text-sm text-muted-foreground mb-3">
          {rows.length === data.length
            ? `العدد: ${num(data.length)}`
            : `النتائج: ${num(rows.length)} من ${num(data.length)}`}
        </p>
      )}

      {isLoading ? (
        <p className="text-muted-foreground text-sm">جاري التحميل…</p>
      ) : isError ? (
        <p className="text-destructive text-sm">تعذّر تحميل القائمة. حدّث الصفحة.</p>
      ) : rows.length === 0 ? (
        <div className="text-center p-12 rounded-2xl bg-card border border-dashed border-border">
          <p className="text-muted-foreground">
            {data.length ? "لا نتائج بهذا البحث." : "لا شخصيات بعد."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-card border border-border/60 overflow-hidden">
          <table className="w-full text-start">
            <thead className="hidden md:table-header-group text-[11px] text-muted-foreground border-b border-border/60">
              <tr>
                <th className="w-12">
                  <span className="sr-only">الرقم</span>
                </th>
                <th className="text-start font-semibold px-4 py-3">الشخصية</th>
                <th className="text-start font-semibold px-4 py-3">زاوية الحلقة</th>
                <th className="text-start font-semibold px-4 py-3">آخر دليل</th>
                <th className="text-start font-semibold px-4 py-3">الحالة</th>
                <th className="w-10">
                  <span className="sr-only">التفاصيل</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => {
                const expanded = open === c.id;
                const toggle = () => setOpen(expanded ? null : c.id);
                const found = expanded ? undefined : hiddenMatch(c, q);
                const statusSelect = (
                  <select
                    aria-label={`حالة ${c.name}`}
                    value={c.status}
                    disabled={change.isPending}
                    onChange={(e) => patch(c.id, { status: e.target.value as CandidateStatus })}
                    className={`text-xs font-bold rounded-full px-3 py-1.5 outline-none focus-visible:ring-2 ring-primary ${STATUSES[c.status].color}`}
                  >
                    {Object.entries(STATUSES).map(([k, s]) => (
                      <option key={k} value={k} className="bg-card text-foreground">
                        {s.label}
                      </option>
                    ))}
                  </select>
                );
                return (
                  <Fragment key={c.id}>
                    <tr
                      onClick={(e) => {
                        // الصف كله يفتح القصة، إلا الأزرار والقوائم وتحديد النص
                        if ((e.target as HTMLElement).closest("button, select")) return;
                        if (!window.getSelection()?.toString()) toggle();
                      }}
                      className={`border-t border-border/40 first:border-t-0 align-top cursor-pointer transition-colors ${
                        expanded ? "bg-background/50" : "hover:bg-background/40"
                      }`}
                    >
                      <td className="ps-4 pt-[1.15rem] w-12 text-lg font-bold tabular-nums text-primary">
                        {num(i + 1)}
                      </td>
                      <td className="px-2 md:px-4 py-4 md:w-60">
                        <button
                          onClick={toggle}
                          aria-expanded={expanded}
                          className="text-start font-display text-xl leading-snug text-foreground hover:text-primary"
                        >
                          {c.name}
                        </button>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                          <span>{c.category}</span>
                          <span className="inline-flex items-center gap-1">
                            {c.priority === 1 && (
                              <Star size={11} className="fill-current text-primary" />
                            )}
                            {priorityLabel[c.priority]}
                          </span>
                          {c.caution && (
                            <span className="inline-flex items-center gap-1" title={c.caution}>
                              <AlertTriangle size={11} className="text-primary" /> انتباه
                            </span>
                          )}
                        </div>
                        <p className="md:hidden text-sm text-foreground/80 leading-relaxed mt-2">
                          {c.angle}
                        </p>
                        {found && (
                          <p className="md:hidden text-xs text-muted-foreground leading-relaxed mt-2">
                            <b>{found.label}:</b> {found.text}
                          </p>
                        )}
                        <div className="md:hidden mt-3">{statusSelect}</div>
                      </td>
                      <td className="hidden md:table-cell px-4 py-4 text-[15px] text-foreground/90 leading-relaxed">
                        {c.angle}
                        {found && (
                          <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                            <b>{found.label}:</b> {found.text}
                          </p>
                        )}
                      </td>
                      <td className="hidden md:table-cell px-4 py-4 text-sm text-muted-foreground whitespace-nowrap">
                        {c.year || "؟"}
                      </td>
                      <td className="hidden md:table-cell px-4 py-4 w-32">{statusSelect}</td>
                      <td className="hidden md:table-cell pe-4 py-4">
                        <button
                          onClick={toggle}
                          aria-label={`تفاصيل ${c.name}`}
                          className="p-1 text-muted-foreground hover:text-primary"
                        >
                          <ChevronDown
                            size={16}
                            className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                          />
                        </button>
                      </td>
                    </tr>
                    {expanded && (
                      <tr>
                        <td colSpan={6} className="bg-background/50 px-4 md:ps-16 pb-6">
                          <div className="border-t border-border/60 pt-5 space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-x-10 gap-y-5">
                              <div className="space-y-5">
                                {c.story && (
                                  <Detail label="القصة">
                                    <span className="text-base leading-loose">{c.story}</span>
                                  </Detail>
                                )}
                                {c.caution && (
                                  <Detail label="انتباه">
                                    <AlertTriangle size={12} className="inline me-1 text-primary" />
                                    {c.caution}
                                  </Detail>
                                )}
                              </div>
                              <div className="space-y-5">
                                <Detail label="التواصل">
                                  <Phone size={12} className="inline me-1 text-primary" />
                                  {c.contact || "لا يوجد بعد"}
                                </Detail>
                                <Detail label="الدليل أنه من إربد">
                                  <MapPin size={12} className="inline me-1 text-primary" />
                                  {c.irbid || "غير مؤكد"}
                                  {c.year && ` (${c.year})`}
                                </Detail>
                                {c.sources.length > 0 && (
                                  <Detail label="المصادر">
                                    <span className="flex flex-wrap gap-x-4 gap-y-1">
                                      {c.sources.map((s, n) => (
                                        <a
                                          key={s}
                                          href={s}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-primary inline-flex items-center gap-1 hover:underline"
                                        >
                                          <ExternalLink size={12} /> مصدر {num(n + 1)}
                                        </a>
                                      ))}
                                    </span>
                                  </Detail>
                                )}
                              </div>
                            </div>
                            <label className="block text-[11px] font-bold text-muted-foreground">
                              ملاحظاتك
                              <textarea
                                key={c.notes}
                                rows={2}
                                defaultValue={c.notes}
                                onBlur={(e) =>
                                  e.target.value.trim() !== c.notes &&
                                  patch(c.id, { notes: e.target.value.trim() })
                                }
                                className={`${field} mt-1 font-normal resize-y`}
                              />
                            </label>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setEditing(c)}
                                className="px-3 py-1.5 rounded-full border border-border text-xs hover:border-primary/60"
                              >
                                <Pencil size={11} className="inline me-1" /> تعديل
                              </button>
                              <button
                                onClick={() => setRemoving(c)}
                                className="px-3 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:border-destructive/60 hover:text-destructive"
                              >
                                <Trash2 size={11} className="inline me-1" /> حذف
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Editor
          value={editing}
          saving={change.isPending}
          onClose={() => setEditing(null)}
          onSave={(c) =>
            change.mutate(
              (list) =>
                list.some((x) => x.id === c.id)
                  ? list.map((x) =>
                      x.id === c.id ? { ...x, ...c, notes: x.notes, status: x.status } : x,
                    )
                  : [...list, c],
              { onSuccess: () => setEditing(null) },
            )
          }
        />
      )}
      {importing && (
        <Importer
          saving={change.isPending}
          onClose={() => setImporting(false)}
          onImport={(added) =>
            change.mutate(
              (list) => {
                const seen = new Set(list.map((c) => c.name));
                return [...list, ...added.filter((c) => !seen.has(c.name) && seen.add(c.name))];
              },
              { onSuccess: () => setImporting(false) },
            )
          }
        />
      )}
      {removing && (
        <Modal title="حذف الشخصية" onClose={() => setRemoving(null)}>
          <p className="text-sm text-muted-foreground mb-6">
            حذف «{removing.name}» نهائياً؟ يمكنك بدل ذلك اختيار «غير مناسب».
          </p>
          <div className="flex justify-end gap-2">
            <button autoFocus onClick={() => setRemoving(null)} className={pill}>
              إلغاء
            </button>
            <button
              disabled={change.isPending}
              onClick={() =>
                change.mutate((list) => list.filter((c) => c.id !== removing.id), {
                  onSuccess: () => setRemoving(null),
                })
              }
              className="px-4 py-2 rounded-full bg-destructive text-destructive-foreground text-sm font-bold"
            >
              تأكيد الحذف
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
