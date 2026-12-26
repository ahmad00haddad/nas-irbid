/** 733000 → 733 ألف ، 2738300 → 2.7 مليون */
export function formatCount(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, "") + " مليون";
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + " ألف";
  return num.toString();
}
