
import { EnemyType, Item, Skill } from './types';

export const GAME_VERSION = 'beta 0.7';

export const TILE_SIZE = 48;
export const MAP_DIM = 80;

export const PALETTE = {
  primary: '#BB86FC',
  gold: '#FFD700',
  error: '#CF6679',
  success: '#4CAF50',
  rare: '#00BFFF',
  epic: '#9C27B0'
};

export const NPC_ICONS = ['👨‍🦳', '👩‍🦰', '🙎‍♂️', '🙎‍♀️'];
export const DECORATION_ICONS = ['🧺', '⚱️', '🪑', '🪾'];

export const TRAPS = [
    { id: 'spikes', name: 'Шипы', icon: '⚙️', dmg: 15, color: '#FF0000', msg: 'Вы наступили на шипы!', description: 'Скрытые шипы, наносящие урон невнимательным путникам.' },
    { id: 'web', name: 'Паутина', icon: '🕸️', effect: 'root', color: '#DDDDDD', msg: 'Вы запутались в паутине!', description: 'Липкая паутина, в которой легко запутаться.' }
];

export const INTERACTABLES = [
    { id: 'barrel', icon: '🛢️', type: 'barrel', hp: 1, color: '#8D6E63' },
    { id: 'bush', icon: '🌳', type: 'bush', color: '#2E7D32' }
];

export const STARTING_SKILLS: Skill[] = [
    { 
        id: 'fireball', name: 'Огненный шар', icon: '🔥', description: 'Наносит 150% урона ближайшему врагу.', 
        mpCost: 8, cooldownMax: 2, cooldown: 0, effect: 'dmg', levelReq: 1 
    },
    { 
        id: 'heal', name: 'Исцеление', icon: '✨', description: 'Восстанавливает 30 HP.', 
        mpCost: 15, cooldownMax: 5, cooldown: 0, effect: 'heal', levelReq: 2 
    },
    { 
        id: 'freeze', name: 'Ледяной шип', icon: '❄️', description: 'Урон и заморозка врага на 3 хода.', 
        mpCost: 12, cooldownMax: 4, cooldown: 0, effect: 'freeze', levelReq: 4 
    },
    { 
        id: 'thunder', name: 'Гром', icon: '⚡', description: 'Бьет случайного врага в любой точке карты.', 
        mpCost: 20, cooldownMax: 8, cooldown: 0, effect: 'global_dmg', levelReq: 6 
    }
];

export const ITEMS = {
  weapons: [
      { id: 'w1', name: 'Ржавый меч', type: 'weapon', slot: 'weapon', rarity: 'common', icon: '🗡️', atk: 3, cost: 50, levelReq: 1 },
      { id: 'w2', name: 'Стальной меч', type: 'weapon', slot: 'weapon', rarity: 'rare', icon: '⚔️', atk: 8, cost: 200, levelReq: 3 },
      { id: 'w3', name: 'Посох мага', type: 'weapon', slot: 'weapon', rarity: 'rare', icon: '🔮', atk: 5, mp: 20, cost: 250, levelReq: 3 },
      { id: 'w4', name: 'Эпический клинок', type: 'weapon', slot: 'weapon', rarity: 'epic', icon: '🗡️🔥', atk: 15, hp: 30, cost: 500, levelReq: 5 }
  ] as Item[],
  armors: [
      { id: 'a1', name: 'Кожаная броня', type: 'armor', slot: 'armor', rarity: 'common', icon: '🛡️', def: 2, cost: 40, levelReq: 1 },
      { id: 'a2', name: 'Кольчуга', type: 'armor', slot: 'armor', rarity: 'rare', icon: '⛓️', def: 5, hp: 20, cost: 180, levelReq: 3 },
      { id: 'a3', name: 'Пластинчатый доспех', type: 'armor', slot: 'armor', rarity: 'epic', icon: '🛡️✨', def: 10, hp: 50, cost: 400, levelReq: 5 }
  ] as Item[],
  helmets: [
      { id: 'h1', name: 'Кожаный шлем', type: 'helmet', slot: 'helmet', rarity: 'common', icon: '⛑️', def: 1, hp: 10, cost: 30, levelReq: 1 },
      { id: 'h2', name: 'Стальной шлем', type: 'helmet', slot: 'helmet', rarity: 'rare', icon: '👑', def: 3, hp: 25, cost: 120, levelReq: 3 }
  ] as Item[],
  relics: [
      { id: 'r1', name: 'Кольцо Жизни', type: 'relic', slot: 'relic', rarity: 'rare', icon: '💍', hp: 30, cost: 300, levelReq: 2, description: '+30 к макс. здоровью' },
      { id: 'r2', name: 'Амулет Вампира', type: 'relic', slot: 'relic', rarity: 'epic', icon: '🩸', cost: 600, levelReq: 5, effect: 'vampirism', effectValue: 5, description: 'Восстанавливает 5 HP за удар' },
      { id: 'r3', name: 'Монета Удачи', type: 'relic', slot: 'relic', rarity: 'rare', icon: '🪙', cost: 400, levelReq: 3, effect: 'gold_bonus', effectValue: 20, description: '+20% золота с врагов' },
      { id: 'r4', name: 'Плащ Теней', type: 'relic', slot: 'relic', rarity: 'epic', icon: '🌑', cost: 700, levelReq: 6, effect: 'dodge', effectValue: 15, description: '15% шанс уклониться от атаки' }
  ] as Item[],
  consumables: [
      { id: 'p1', name: 'Малое зелье', type: 'consumable', rarity: 'common', icon: '🧪', heal: 30, cost: 25 },
      { id: 'p2', name: 'Большое зелье', type: 'consumable', rarity: 'rare', icon: '🧪💎', heal: 60, cost: 60 },
      { id: 'p3', name: 'Эликсир маны', type: 'consumable', rarity: 'rare', icon: '💧', mp: 40, cost: 50 },
      { id: 's1', name: 'Свиток телепортации', type: 'consumable', rarity: 'common', icon: '📜', effect: 'teleport', cost: 100 },
      { id: 'key', name: 'Золотой ключ', type: 'consumable', rarity: 'epic', icon: '🔑', cost: 500, description: 'Открывает запертые двери' }
  ] as Item[]
};

export const ENEMY_TYPES: EnemyType[] = [
  { id: 'goblin',  name: 'Гоблин',       icon: '👺', baseHp: 22, baseAtk: 4, exp: 8, color: '#f06292', minFloor: 1, isRanged:false, fast:true, lootMod:0.0, description: 'Мелкий и быстрый воришка. Любит нападать толпой.' },
  { id: 'skeleton',name: 'Скелет', icon: '💀', baseHp: 28, baseAtk: 6, exp: 12, color: '#bdbdbd', minFloor: 1, isRanged:true, fast:false, lootMod:0.05, projectile: '⚪', description: 'Останки древних воинов. Стреляет костями издалека.' },
  { id: 'slime',   name: 'Слизень',      icon: '🟢', baseHp: 16, baseAtk: 3, exp: 6, color: '#7cb342', minFloor: 1, isRanged:false, fast:true, lootMod:0.0, description: 'Липкая субстанция. Слабый, но надоедливый.' },
  { id: 'mage',    name: 'Лич',  icon: '🧙', baseHp: 20, baseAtk: 8, exp: 18, color: '#42a5f5', minFloor: 2, isRanged:true, fast:false, casts:true, lootMod:0.1, projectile: '🟣', description: 'Темный маг. Владеет мощными заклинаниями.' },
  { id: 'brute',   name: 'Голем',        icon: '🗿', baseHp: 60, baseAtk: 12, exp: 30, color: '#8d6e63', minFloor: 3, isRanged:false, fast:false, tank:true, lootMod:0.15, description: 'Живая скала. Очень много здоровья и сильные удары.' }
];

export const NPC_DATA = [
    { name: 'Староста Бьорн', lines: ['Эти подземелья опасны.', 'Принеси мне голову монстра!'], questTarget: 'goblin', questCount: 3, questReward: 100 },
    { name: 'Охотница Эйла', lines: ['Скелеты заполонили нижние уровни.', 'Помоги мне их проредить.'], questTarget: 'skeleton', questCount: 3, questReward: 150 },
    { name: 'Маг Ксардас', lines: ['Магия здесь нестабильна.', 'Слизни мешают моим ритуалам.'], questTarget: 'slime', questCount: 5, questReward: 200 },
];