import { FullGameState, Item, LogMessage, Quest } from '../types';

type Listener<T> = (data: T) => void;

class GameEventBus {
  private listeners: Record<string, Listener<any>[]> = {};

  on(event: 'STATE_UPDATE', fn: Listener<FullGameState>): void;
  on(event: 'LOG', fn: Listener<LogMessage>): void;
  on(event: 'TOAST', fn: Listener<{msg: string, type?: string}>): void;
  on(event: 'LEVEL_UP', fn: Listener<number>): void;
  on(event: 'OPEN_SHOP', fn: Listener<Item[]>): void;
  on(event: 'OPEN_DIALOG', fn: Listener<{npcName: string, text: string, quest: Quest | null}>): void;
  on(event: 'INTERACTION_AVAILABLE', fn: Listener<{type: 'portal'|'merchant'|'npc'|null, label: string}>): void; 
  on(event: 'GAME_OVER', fn: Listener<FullGameState>): void; // New
  on(event: string, fn: Listener<any>) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(fn);
  }

  off(event: string, fn: Listener<any>) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(l => l !== fn);
  }

  emit(event: string, data?: any) {
    if (!this.listeners[event]) return;
    this.listeners[event].forEach(fn => fn(data));
  }
}

export const gameEvents = new GameEventBus();

export const joystickState = {
  active: false,
  x: 0,
  y: 0,
  dir: null as 'up' | 'down' | 'left' | 'right' | null
};

export const gameActions = {
  equip: (item: Item) => {},
  unequip: (slot: string) => {},
  use: (item: Item) => {},
  wait: () => {},
  save: () => {},
  load: () => {},
  levelUpBonus: (type: 'hp' | 'atk' | 'def') => {},
  castSpell: () => {},
  useSkill: (skillId: string) => {}, // New
  buyItem: (item: Item) => {},
  sellItem: (item: Item) => {},
  interact: () => {},
  acceptQuest: () => {},
  completeQuest: () => {},
  restart: () => {}
};