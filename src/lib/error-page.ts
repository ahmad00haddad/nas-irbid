import { WORDMARK } from "@/lib/brand-paths";

/** صفحة احتياطية بلا أي ملف خارجي: تظهر إذا تعطّل الخادم نفسه. */
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>تعذّر فتح الصفحة · ناس إربد</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <style>
      body { font: 17px/1.8 system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif; background: #f1e0b8; color: #2a0e10; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; box-sizing: border-box; }
      main { max-width: 28rem; text-align: center; }
      svg { height: 4.5rem; color: #90101a; }
      h1 { font-size: 1.6rem; margin: 1.5rem 0 0.25rem; }
      p { margin: 0 0 1.75rem; }
      .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.7rem 1.75rem; border-radius: 99px; font: inherit; font-weight: 700; cursor: pointer; text-decoration: none; border: 2px solid #90101a; }
      button { background: #90101a; color: #faeed1; }
      a { color: #2a0e10; }
    </style>
  </head>
  <body>
    <main>
      <svg viewBox="${WORDMARK.viewBox}" fill="currentColor" role="img" aria-label="ناس إربد"><path transform="${WORDMARK.shift}" d="${WORDMARK.d}"/></svg>
      <h1>تعذّر فتح الصفحة</h1>
      <p>في خلل مؤقت من عندنا. جرّب مرة ثانية، أو ارجع للرئيسية.</p>
      <div class="actions">
        <button onclick="location.reload()">إعادة المحاولة</button>
        <a href="/">الرئيسية</a>
      </div>
    </main>
  </body>
</html>`;
}
