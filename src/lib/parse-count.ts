/** يقرأ الرقم كما يظهر على إنستغرام: 113K ، 2.7M ، 9,856 ، ١١٣٠. يعيد null إذا لم يكن رقماً. */
export function parseCount(raw: string): number | null {
  const text = raw
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/[,٬\s]/g, "");
  const m = text.match(/^(\d+(?:\.\d+)?)([km])?$/i);
  if (!m || (!m[2] && m[1].includes("."))) return null;
  const unit = { k: 1_000, m: 1_000_000 }[m[2]?.toLowerCase() ?? ""] ?? 1;
  return Math.round(Number(m[1]) * unit);
}
