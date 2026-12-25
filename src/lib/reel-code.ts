/** رمز الريل من رابطه: instagram.com/reel/DhQN6aUh73E/ → DhQN6aUh73E */
export function reelCode(link: string | undefined | null): string | null {
  return (
    link?.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([A-Za-z0-9_-]{5,20})/)?.[1] ?? null
  );
}
