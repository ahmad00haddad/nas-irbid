// مدة كل فيديو بالثواني وتاريخ رفعه على يوتيوب. تُضاف سطر لكل حلقة جديدة.
export const videoMeta: Record<string, { seconds: number; uploaded: string }> = {
  jBTSEPj5GyI: { seconds: 155, uploaded: "2026-05-13" },
  DoFWU_wXoQs: { seconds: 179, uploaded: "2026-05-20" },
  rmWhFLqr6t8: { seconds: 157, uploaded: "2026-05-13" },
  m9JwqHfYGmw: { seconds: 126, uploaded: "2026-05-02" },
  zgpJlRXTZ4o: { seconds: 120, uploaded: "2026-05-02" },
  "4yKOrO7fLJs": { seconds: 177, uploaded: "2026-05-23" },
  oQEB_p50CXA: { seconds: 122, uploaded: "2026-07-20" },
  KYhOjJrzCkI: { seconds: 198, uploaded: "2026-05-02" },
  z9fOcExmjl4: { seconds: 144, uploaded: "2026-06-02" },
  Mx9ut2vL5R0: { seconds: 173, uploaded: "2026-07-22" },
  S70efx54A6E: { seconds: 104, uploaded: "2026-07-21" },
  CjnE2QtSJa0: { seconds: 340, uploaded: "2026-12-22" },
  V6Wi_kumzJI: { seconds: 311, uploaded: "2026-12-24" },
  "31R8L-u6N9A": { seconds: 333, uploaded: "2026-12-27" },
  "iVoZRw-RZZs": { seconds: 334, uploaded: "2026-12-27" },
};

export const isoDuration = (seconds: number) => `PT${Math.floor(seconds / 60)}M${seconds % 60}S`;

/** Google wants a time and zone on upload dates; a bare date is read as noon in Jordan. */
export const uploadDateTime = (date?: string | null) =>
  date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T12:00:00+03:00` : (date ?? undefined);
