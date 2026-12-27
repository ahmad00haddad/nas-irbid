const SITE = "https://nas-irbid.com";
export const REMINDER_FROM = "ناس إربد <episodes@nas-irbid.com>";
export const REMINDER_REPLY_TO = "hello@nas-irbid.com";

export type ReminderEpisode = { title: string; slug: string; description: string | null; cover: string | null };
type Mail = { subject: string; html: string; text: string };

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// الرمز بعد # لا يصل إلى أي خادم ولا إلى سجلات الزيارات
export const confirmUrl = (token: string) => `${SITE}/reminder#c=${token}`;
export const unsubscribeUrl = (token: string) => `${SITE}/reminder#u=${token}`;
/** إلغاء بكبسة من داخل Gmail وغيره (RFC 8058) */
export const oneClickUrl = (token: string) => `${SITE}/api/email?u=${token}`;

const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#86121c;color:#fbf1da;text-decoration:none;font-weight:bold;font-size:17px;padding:13px 30px;border-radius:999px">${esc(label)}</a>`;

const page = (body: string, foot: string) => `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#efe0b8">
<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="background:#efe0b8"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f8ecd0;border-radius:18px;font-family:Tahoma,Arial,sans-serif;color:#33130f;text-align:right">
<tr><td style="padding:26px 28px 0;font-size:22px;font-weight:bold;color:#86121c">ناس إربد</td></tr>
<tr><td style="padding:18px 28px 30px;font-size:16px;line-height:1.9">${body}</td></tr>
</table>
<p style="max-width:520px;margin:16px auto 0;font-family:Tahoma,Arial,sans-serif;font-size:12px;line-height:1.8;color:#6b4038">${foot}</p>
</td></tr></table></body></html>`;

export function confirmMail(token: string): Mail {
  const url = confirmUrl(token);
  return {
    subject: "أكّد اشتراكك في ناس إربد",
    html: page(
      `<p style="margin:0 0 14px">مرحباً،</p><p style="margin:0 0 22px">طلبت أن نذكّرك كلما نزلت حلقة جديدة. بقيت كبسة واحدة.</p>${button(url, "أكّد اشتراكي")}`,
      "إن لم تطلب ذلك، تجاهل الرسالة ولن يصلك شيء.",
    ),
    text: `مرحباً،\n\nطلبت أن نذكّرك كلما نزلت حلقة جديدة. أكّد اشتراكك من هنا:\n${url}\n\nإن لم تطلب ذلك، تجاهل الرسالة ولن يصلك شيء.\n\nناس إربد`,
  };
}

export function episodeMail(ep: ReminderEpisode, token: string): Mail {
  const url = `${SITE}/episodes/${encodeURIComponent(ep.slug)}`;
  const off = unsubscribeUrl(token);
  const title = ep.title.trim();
  const cover = ep.cover?.startsWith("https://")
    ? `<a href="${esc(url)}"><img src="${esc(ep.cover)}" alt="${esc(title)}" width="464" style="display:block;width:100%;height:auto;border-radius:14px;margin:0 0 18px"></a>`
    : "";
  return {
    subject: `نزلت حلقة ${title}`,
    html: page(
      `<p style="margin:0 0 14px">مرحباً،</p><p style="margin:0 0 18px">طلبت أن نذكّرك، والحلقة نزلت.</p>${cover}<p style="margin:0 0 6px;font-size:23px;font-weight:bold;color:#86121c">${esc(title)}</p>${ep.description ? `<p style="margin:0 0 22px">${esc(ep.description)}</p>` : ""}${button(url, "شاهد الحلقة")}`,
      `وصلتك هذه الرسالة لأنك طلبت التذكير بالحلقات الجديدة. <a href="${esc(off)}" style="color:#86121c">إلغاء التذكير</a>`,
    ),
    text: `مرحباً،\n\nطلبت أن نذكّرك، والحلقة نزلت.\n\n${title}\n${ep.description ?? ""}\n\nشاهد الحلقة: ${url}\n\nناس إربد\nلإلغاء التذكير: ${off}`,
  };
}
