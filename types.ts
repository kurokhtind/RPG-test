
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ItemType = 'weapon' | 'armor' | 'helmet' | 'relic' | 'consumable';
export type SlotType = 'weapon' | 'armor' | 'helmet' | 'relic';

export interface Item {
  id: string;
  uid?: number; // Unique ID for inventory tracking
  name: string;
  type: ItemType;
  slot?: SlotType;
  rarity: Rarity;
  icon: string;
  levelReq?: number;
  cost: number;
  description?: string;
  // Stats
  atk?: number;
  def?: number;
  hp?: number;
  mp?: number;
  heal?: number;
  effect?: string; // 'vampirism', 'dodge', 'gold_bonus', etc.
  effectValue?: number;
}

export interface Skill {
    id: string;
    name: string;
    icon: string;
    description: string;
    mpCost: number;
    cooldownMax: number; // In turns
    cooldown: number; // Current turns left
    damage?: number;
    effect?: 'heal' | 'dmg' | 'freeze' | 'global_dmg' | 'burn';
    levelReq?: number;
}

export interface EquipmentState {
  weapon: Item | null;
  armor: Item | null;
  helmet: Item | null;
  relic: Item | null;
}

export interface InventoryState {
  items: Item[];
  consumables: Item[];
}

export interface Quest {
    id: string;
    npcName: string;
    description: string;
    targetEnemyId: string;
    current: number;
    required: number;
    rewardGold: number;
    completed: boolean;
    active: boolean;
}

export interface GameStats {
  level: number;
  exp: number;
  nextLevelExp: number;
  gold: number;
  floor: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
}

export interface FullGameState extends GameStats {
  equipment: EquipmentState;
  inventory: InventoryState;
  skills: Skill[];
  quests: Quest[];
  bonuses: { hp: number; atk: number; def: number };
  // Encyclopedia Stats
  bestiary: Record<string, number>; // enemyId -> killCount
  // Minimap data
  playerPos: { x: number, y: number };
  map: number[][]; // 0: wall, 1: room floor, 2: door, 3: corridor floor
  visited: boolean[][];
  entities: { type: string, x: number, y: number }[]; // Objects for minimap
  isHidden: boolean; // Stealth status
}

export interface LogMessage {
  id: number;
  text: string;
  type: 'info' | 'dmg' | 'heal' | 'gold' | 'xp' | 'level' | 'rare' | 'quest' | 'epic';
}

export interface EnemyType {
    id: string;
    name: string;
    icon: string;
    baseHp: number;
    baseAtk: number;
    exp: number;
    color: string;
    minFloor: number;
    isRanged: boolean;
    fast: boolean;
    casts?: boolean;
    tank?: boolean;
    lootMod: number;
    projectile?: string; // Icon for projectile
    description?: string;
}