export type BuddyId = 'bee' | 'bunny' | 'fox' | 'owl';

export interface BuddyDef {
  id: BuddyId;
  baseCost: number;
  costMult: number;
}

export const BUDDIES: BuddyDef[] = [
  { id: 'bee', baseCost: 12, costMult: 1.45 },
  { id: 'bunny', baseCost: 35, costMult: 1.5 },
  { id: 'fox', baseCost: 90, costMult: 1.55 },
  { id: 'owl', baseCost: 200, costMult: 1.6 },
];

// Cosmic Eras: 0 Meadow (1-24), 1 Sky Clouds (25-49), 2 Earth Orbit (50-74), 3 Solar System (75-99), 4 Galaxy (100+)
export function getCosmicEra(treeLevel: number): 0 | 1 | 2 | 3 | 4 {
  if (treeLevel >= 100) return 4;
  if (treeLevel >= 75) return 3;
  if (treeLevel >= 50) return 2;
  if (treeLevel >= 25) return 1;
  return 0;
}

export const ERA_ICONS = ['🌱', '☁️', '🌍', '🪐', '🌌'] as const;

export function getTreeUpgradeCost(treeLevel: number): number {
  return Math.floor(8 * Math.pow(1.18, treeLevel - 1));
}

export function getBuddyCost(buddy: BuddyDef, count: number): number {
  return Math.floor(buddy.baseCost * Math.pow(buddy.costMult, count));
}

export function getMagicUpgradeCost(magicLevel: number): number {
  return Math.floor(25 * Math.pow(1.85, magicLevel));
}

export function formatStars(value: number): string {
  const rounded = Math.floor(value);
  if (rounded < 10000) {
    return rounded.toLocaleString('zh-CN');
  }
  const wan = rounded / 10000;
  return `${wan.toFixed(1).replace(/\.0$/, '')}万`;
}
