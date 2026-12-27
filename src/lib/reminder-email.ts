const SITE = "https://nas-irbid.com";
export const REMINDER_FROM = "ناس إربد <episodes@nas-irbid.com>";
export const REMINDER_REPLY_TO = "hello@nas-irbid.com";

export type ReminderEpisode = { title: string; slug: string; description: string | null; cover: string | null };
type Mail = { subject: string; html: string; text: string };

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// الرمز بعد # لا يصل إلى أي خادم ولا إلى سجلات الزيارات
export const unsubscribeUrl = (token: string) => `${SITE}/reminder#u=${token}`;
/** إلغاء بكبسة من داخل Gmail وغيره (RFC 8058) */
export const oneClickUrl = (token: string) => `${SITE}/api/email?u=${token}`;

const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#86121c;color:#fbf1da;text-decoration:none;font-weight:bold;font-size:17px;padding:13px 30px;border-radius:999px">${esc(label)}</a>`;

/** صور الهوية بخلفية ملوّنة لا شفافة، حتى لا تختفي في الوضع الداكن */
const IMG = `${SITE}/email`;

const page = (body: string, foot: string) => `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#efe0b8">
<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="background:#efe0b8"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f8ecd0;font-family:Tahoma,Arial,sans-serif;color:#33130f;text-align:right">
<tr><td style="padding:26px 28px 4px"><a href="${SITE}" style="font-size:24px;font-weight:bold;color:#86121c;text-decoration:none"><img src="${IMG}/wordmark.png" alt="ناس إربد" width="148" height="43" style="display:block;border:0"></a></td></tr>
<tr><td style="padding:16px 28px 34px;font-size:16px;line-height:1.9">${body}</td></tr>
<tr><td align="center" style="background:#0B3C2B;padding:22px 28px 24px;font-size:12px;line-height:1.9;color:#e9dcb9;text-align:center">
<img src="${IMG}/noon-row.png" alt="" width="342" style="display:block;width:100%;max-width:342px;height:auto;border:0;margin:0 auto 14px">${foot}</td></tr>
</table></td></tr></table></body></html>`;

const unsubscribeLink = (token: string) =>
  `<a href="${esc(unsubscribeUrl(token))}" style="color:#D7B16A">إلغاء التذكير</a>`;

export function welcomeMail(latest: ReminderEpisode | null, token: string): Mail {
  const url = latest ? `${SITE}/episodes/${encodeURIComponent(latest.slug)}` : `${SITE}/episodes`;
  const title = latest?.title.trim();
  return {
    subject: "تمّ اشتراكك في ناس إربد",
    html: page(
      `<p style="margin:0 0 14px">مرحباً،</p><p style="margin:0 0 22px">تمّ اشتراكك. تصلك رسالة واحدة كلما نزلت حلقة جديدة.${title ? `<br>وحتى ذلك الوقت، هذه آخر حلقاتنا: <strong>${esc(title)}</strong>.` : ""}</p>${button(url, title ? "شاهد آخر حلقة" : "شاهد الحلقات")}`,
      `إن لم تشترك بنفسك أو غيّرت رأيك: ${unsubscribeLink(token)}`,
    ),
    text: `مرحباً،\n\nتمّ اشتراكك. تصلك رسالة واحدة كلما نزلت حلقة جديدة.\n\n${title ? `آخر حلقاتنا، ${title}` : "شاهد الحلقات"}: ${url}\n\nناس إربد\nإن لم تشترك بنفسك أو غيّرت رأيك، ألغِ التذكير: ${unsubscribeUrl(token)}`,
  };
}

export function episodeMail(ep: ReminderEpisode, token: string): Mail {
  const url = `${SITE}/episodes/${encodeURIComponent(ep.slug)}`;
  const off = unsubscribeUrl(token);
  const title = ep.title.trim();
  const cover = ep.cover?.startsWith("https://")
    ? `<a href="${esc(url)}"><img src="${esc(ep.cover)}" alt="${esc(title)}" width="464" style="display:block;width:100%;height:auto;border:0;margin:0 0 20px"></a>`
    : "";
  return {
    subject: `نزلت حلقة ${title}`,
    html: page(
      `<p style="margin:0 0 14px">مرحباً،</p><p style="margin:0 0 18px">طلبت أن نذكّرك، والحلقة نزلت.</p>${cover}<p style="margin:0;font-size:13px;font-weight:bold;color:#8a6420">حلقة جديدة</p><p style="margin:0 0 6px;font-family:Amiri,'Times New Roman',serif;font-size:30px;line-height:1.5;font-weight:bold;color:#86121c">${esc(title)}</p>${ep.description ? `<p style="margin:0 0 22px">${esc(ep.description)}</p>` : ""}${button(url, "شاهد الحلقة")}`,
      `وصلتك هذه الرسالة لأنك طلبت التذكير بالحلقات الجديدة. ${unsubscribeLink(token)}`,
    ),
    text: `مرحباً،\n\nطلبت أن نذكّرك، والحلقة نزلت.\n\n${title}\n${ep.description ?? ""}\n\nشاهد الحلقة: ${url}\n\nناس إربد\nلإلغاء التذكير: ${off}`,
  };
}
