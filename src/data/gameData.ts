export type BuddyId = 'bee' | 'bunny' | 'fox' | 'owl';

export interface BuddyDef {
  id: BuddyId;
  name: string;
  captainName: string;
  emoji: string;
  baseCost: number;
  costMult: number;
  starsPerAction: number;
  intervalSec: number;
}

export const BUDDIES: BuddyDef[] = [
  {
    id: 'bee',
    name: '小蜜蜂',
    captainName: '蜜蜂王',
    emoji: '🐝',
    baseCost: 8,
    costMult: 1.4,
    starsPerAction: 1,
    intervalSec: 3.2,
  },
  {
    id: 'bunny',
    name: '小兔子',
    captainName: '兔队长',
    emoji: '🐰',
    baseCost: 25,
    costMult: 1.45,
    starsPerAction: 2,
    intervalSec: 2.8,
  },
  {
    id: 'fox',
    name: '小狐狸',
    captainName: '狐狸王',
    emoji: '🦊',
    baseCost: 75,
    costMult: 1.5,
    starsPerAction: 5,
    intervalSec: 4.0,
  },
  {
    id: 'owl',
    name: '猫头鹰',
    captainName: '夜空长老',
    emoji: '🦉',
    baseCost: 180,
    costMult: 1.55,
    starsPerAction: 10,
    intervalSec: 4.5,
  },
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
  return Math.floor(4 * Math.pow(1.16, treeLevel - 1));
}

export function getBuddyCost(buddy: BuddyDef, totalBought: number): number {
  return Math.floor(buddy.baseCost * Math.pow(buddy.costMult, totalBought));
}

export function getMagicUpgradeCost(magicLevel: number): number {
  return Math.floor(20 * Math.pow(1.9, magicLevel));
}

export function formatStars(value: number): string {
  const rounded = Math.floor(value);
  if (rounded < 10000) {
    return rounded.toLocaleString('zh-CN');
  }
  const wan = rounded / 10000;
  return `${wan.toFixed(1).replace(/\.0$/, '')}万`;
}
