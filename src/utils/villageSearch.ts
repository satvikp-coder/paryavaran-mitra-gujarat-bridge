import type { VillageRecord } from '../types/app';

const fold = (text: string) => text.normalize('NFC').toLocaleLowerCase().replace(/[\s\-.()]/g, '');

/** Matches any of the English, Gujarati or Hindi names; names starting with the query come first. */
export function filterVillages(villages: VillageRecord[], query: string, limit = Infinity): VillageRecord[] {
  const q = fold(query);
  if (!q) return villages.slice(0, limit);
  const starts: VillageRecord[] = [];
  const contains: VillageRecord[] = [];
  for (const village of villages) {
    const names = [village.name.en, village.name.gu, village.name.hi].map(fold);
    if (names.some((n) => n.startsWith(q))) starts.push(village);
    else if (names.some((n) => n.includes(q))) contains.push(village);
  }
  return [...starts, ...contains].slice(0, limit);
}
