import { supabase } from "@/integrations/supabase/client";

/**
 * مرشّحو الحلقات: صف واحد خاص في site_settings. سياسة القراءة العامة تسمح بمفاتيح محددة فقط،
 * وهذا المفتاح ليس منها، فلا يراه إلا المسؤول والمحرر. لا تضع أي اسم أو رقم في الكود.
 */
const KEY = "guest_candidates";

export const CATEGORIES = [
  "ذوو إعاقة",
  "جنسيات وأطياف",
  "كفاح ونجاح",
  "عطاء وتأثير",
  "تراث وحِرف",
  "فن وإبداع",
  "كبار السن",
] as const;

export const STATUSES = {
  idea: { label: "فكرة", color: "text-muted-foreground bg-foreground/5" },
  chosen: { label: "مختار", color: "text-forest bg-forest/15" },
  contacted: { label: "تم التواصل", color: "text-blue-800 bg-blue-800/10" },
  filmed: { label: "تم التصوير", color: "text-foreground bg-foreground/10" },
  rejected: { label: "غير مناسب", color: "text-muted-foreground bg-background/60" },
} as const;
export type CandidateStatus = keyof typeof STATUSES;

export type Candidate = {
  id: string;
  name: string;
  category: string;
  story: string;
  angle: string;
  /** المكان والدليل على ارتباطه بإربد */
  irbid: string;
  /** سنة آخر دليل */
  year: string;
  contact: string;
  sources: string[];
  /** ما يجب تأكيده أو الانتباه له */
  caution: string;
  priority: number;
  status: CandidateStatus;
  notes: string;
};

export const emptyCandidate = (): Candidate => ({
  id: crypto.randomUUID(),
  name: "",
  category: CATEGORIES[2],
  story: "",
  angle: "",
  irbid: "",
  year: "",
  contact: "",
  sources: [],
  caution: "",
  priority: 2,
  status: "idea",
  notes: "",
});

const text = (v: unknown) =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";

/** يقبل بيانات ناقصة (من اللصق مثلاً) ويرفض ما ليس له اسم. */
export function toCandidate(raw: unknown): Candidate | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = text(r.name);
  if (!name) return null;
  const status = text(r.status);
  const priority = Number(r.priority);
  return {
    id: text(r.id) || crypto.randomUUID(),
    name,
    category: text(r.category) || CATEGORIES[2],
    story: text(r.story),
    angle: text(r.angle),
    irbid: text(r.irbid),
    year: text(r.year),
    contact: text(r.contact),
    sources: Array.isArray(r.sources)
      ? r.sources.map(text).filter((s) => /^https?:\/\//.test(s))
      : [],
    caution: text(r.caution),
    priority: priority === 1 || priority === 3 ? priority : 2,
    status: Object.hasOwn(STATUSES, status) ? (status as CandidateStatus) : "idea",
    notes: text(r.notes),
  };
}

/** يوحّد أشكال الحروف حتى يجد البحث «أم» عند كتابة «ام»، و«حلاقه» عند كتابة «حلاقة». */
const searchable = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/[ىئ]/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

const searchWords = (query: string) =>
  searchable(query)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.replace(/^ال(?=.{3})/, ""));

/** كل كلمات البحث يجب أن تظهر في أي حقل من حقول الشخصية، بأي ترتيب ومع «ال» أو بدونها. */
export function matchesSearch(c: Candidate, query: string): boolean {
  const haystack = searchable(
    [
      c.name,
      c.category,
      c.story,
      c.angle,
      c.irbid,
      c.year,
      c.contact,
      c.caution,
      c.notes,
      STATUSES[c.status].label,
    ].join(" "),
  );
  return searchWords(query).every((word) => haystack.includes(word));
}

/** يوضّح سبب ظهور النتيجة عندما تكون الكلمة في تفصيل لا يظهر في الصف نفسه. */
export function hiddenMatch(
  c: Candidate,
  query: string,
): { label: string; text: string } | undefined {
  const visible = searchable(
    [c.name, c.category, c.angle, c.year, STATUSES[c.status].label].join(" "),
  );
  const missing = searchWords(query).filter((word) => !visible.includes(word));
  if (!missing.length) return undefined;
  return [
    { label: "القصة", text: c.story },
    { label: "التواصل", text: c.contact },
    { label: "المكان", text: c.irbid },
    { label: "انتباه", text: c.caution },
    { label: "ملاحظاتك", text: c.notes },
  ].find(({ text: t }) => missing.some((word) => searchable(t).includes(word)));
}

export function parseCandidates(json: string): Candidate[] {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed)) throw new Error("القائمة ليست بالشكل الصحيح");
  return parsed.map(toCandidate).filter((c): c is Candidate => c !== null);
}

export async function loadCandidates(): Promise<Candidate[]> {
  const { data, error } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", KEY)
    .maybeSingle();
  if (error) throw error;
  return data?.value ? parseCandidates(data.value) : [];
}

/** يقرأ آخر نسخة ثم يعدّلها، حتى لا يمسح تعديلٌ من جهاز ما كُتب من جهاز آخر. */
export async function changeCandidates(
  change: (list: Candidate[]) => Candidate[],
): Promise<Candidate[]> {
  const next = change(await loadCandidates());
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: KEY, value: JSON.stringify(next) }, { onConflict: "key" });
  if (error) throw error;
  return next;
}
