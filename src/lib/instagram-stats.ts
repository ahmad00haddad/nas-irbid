// يقرأ أرقام الريلز من واجهة Meta الرسمية (Instagram API with Facebook Login).
// حلقات البرنامج منشورة بالتعاون من حساب آخر، لذلك تأتي من collaborative_media وليس من media.
const GRAPH = "https://graph.facebook.com/v27.0";
const FIELDS = "permalink,total_views_count,total_like_count,shares_count";
const MAX_PAGES = 10;

export type ReelStats = { code: string; views?: number; likes?: number; shares?: number };

type Media = {
  permalink?: string;
  total_views_count?: number;
  total_like_count?: number;
  shares_count?: number;
};
type Page<T> = { data?: T[]; paging?: { next?: string; cursors?: { after?: string } } };
type Account = { instagram_business_account?: { id: string; username?: string } };

export function reelCode(link: string | undefined | null): string | null {
  return (
    link?.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([A-Za-z0-9_-]{5,20})/)?.[1] ?? null
  );
}

async function graph<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${GRAPH}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json().catch(() => null)) as {
    error?: { message?: string; code?: number };
  } | null;
  if (!res.ok || !body || body.error) {
    throw new Error(
      `Meta ${body?.error?.code ?? res.status}: ${body?.error?.message ?? "no response"}`,
    );
  }
  return body as T;
}

export async function fetchReelStats(
  token: string,
  username: string,
  codes: string[],
): Promise<ReelStats[]> {
  const missing = new Set(codes);
  const found: ReelStats[] = [];
  if (!missing.size) return found;

  const pages = await graph<Page<Account>>(
    "me/accounts?fields=instagram_business_account{id,username}&limit=100",
    token,
  );
  const account = pages.data
    ?.map((p) => p.instagram_business_account)
    .find((a) => a?.username?.toLowerCase() === username.toLowerCase());
  if (!account) throw new Error(`No Facebook Page linked to @${username} for this token`);

  for (const edge of ["collaborative_media", "media"]) {
    let after = "";
    for (let i = 0; i < MAX_PAGES && missing.size; i++) {
      const page = await graph<Page<Media>>(
        `${account.id}/${edge}?fields=${FIELDS}&limit=50${after && `&after=${encodeURIComponent(after)}`}`,
        token,
      );
      for (const m of page.data ?? []) {
        const code = reelCode(m.permalink);
        if (!code || !missing.delete(code)) continue;
        found.push({
          code,
          views: m.total_views_count,
          likes: m.total_like_count,
          shares: m.shares_count,
        });
      }
      after = page.paging?.next ? (page.paging.cursors?.after ?? "") : "";
      if (!after) break;
    }
  }
  return found;
}
