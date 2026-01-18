import React, { useState } from 'react';
import { FullGameState, Item } from '../types';
import { gameActions } from '../utils/gameEvents';
import { X, Sword, Shield, HardHat, User, Backpack, Gem } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  state: FullGameState;
}

export const InventorySheet: React.FC<Props> = ({ isOpen, onClose, state }) => {
  const [tab, setTab] = useState<'bag' | 'equipment'>('bag');

  if (!isOpen) return null;

  const getList = () => {
      if (tab === 'bag') return [...state.inventory.items, ...state.inventory.consumables];
      return [];
  };

  const list = getList();

  // Helper to show comparison stats
  const StatDiff = ({ val, type, item }: { val: number, type: 'atk'|'def'|'hp'|'mp', item: Item }) => {
      if (!item.slot) return null;
      // Find currently equipped item in this slot
      const equipped = state.equipment[item.slot];
      if (!equipped) return <span className="text-green-500 text-[10px] ml-1">(+{val})</span>;
      
      const currentVal = equipped[type] || 0;
      const diff = val - currentVal;
      
      if (diff > 0) return <span className="text-green-500 text-[10px] ml-1">(+{diff})</span>;
      if (diff < 0) return <span className="text-red-500 text-[10px] ml-1">({diff})</span>;
      return <span className="text-gray-500 text-[10px] ml-1">(=)</span>;
  };

  return (
    <div className={`fixed inset-x-0 bottom-0 bg-[#222] rounded-t-2xl z-40 transition-transform duration-300 max-h-[80vh] flex flex-col border-t border-gray-700 shadow-2xl ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="p-4 flex items-center justify-between border-b border-gray-700">
        <h2 className="text-xl font-bold text-white">Инвентарь</h2>
        <button onClick={onClose}><X className="text-gray-400" /></button>
      </div>

      <div className="flex p-2 gap-2 bg-[#1a1a1a]">
        <button 
            className={`flex-1 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 ${tab==='bag' ? 'bg-purple-600 text-white' : 'text-gray-400'}`}
            onClick={() => setTab('bag')}
        >
            <Backpack size={14} /> Рюкзак
        </button>
        <button 
            className={`flex-1 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 ${tab==='equipment' ? 'bg-purple-600 text-white' : 'text-gray-400'}`}
            onClick={() => setTab('equipment')}
        >
            <Shield size={14} /> Экипировка
        </button>
      </div>

      <div className="overflow-y-auto p-4 flex-1 h-[60vh]">
        {tab === 'equipment' ? (
             <div className="grid grid-cols-2 gap-4">
                 <EquipmentSlot id="weapon" label="Оружие" icon={<Sword size={24}/>} item={state.equipment.weapon} />
                 <EquipmentSlot id="armor" label="Броня" icon={<Shield size={24}/>} item={state.equipment.armor} />
                 <EquipmentSlot id="helmet" label="Шлем" icon={<HardHat size={24}/>} item={state.equipment.helmet} />
                 <EquipmentSlot id="relic" label="Реликвия" icon={<Gem size={24}/>} item={state.equipment.relic} />
                 
                 <div className="col-span-2 flex flex-col items-center justify-center p-4 bg-[#2a2a2a] rounded-xl border border-gray-700 mt-2">
                    <User size={32} className="text-gray-500 mb-2" />
                    <div className="text-sm text-gray-400">Характеристики героя</div>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1 mt-2 text-xs">
                        <div className="text-red-400">Атака: {state.atk}</div>
                        <div className="text-blue-400">Защита: {state.def}</div>
                        <div className="text-green-400">HP: {state.hp}/{state.maxHp}</div>
                        <div className="text-cyan-400">MP: {state.mp}/{state.maxMp}</div>
                    </div>
                 </div>
             </div>
        ) : (
            <div className="grid grid-cols-1 gap-3">
            {list.length === 0 && <div className="text-center text-gray-500 py-8">Пусто</div>}
            {list.map((item, idx) => (
                <div key={idx} className={`flex items-center p-3 rounded-lg border bg-[#2d2d2d] ${item.rarity === 'rare' ? 'border-cyan-500/50 bg-cyan-900/10' : item.rarity === 'epic' ? 'border-purple-500/50 bg-purple-900/10' : 'border-gray-700'}`}>
                <div className="text-3xl mr-3 w-10 text-center">{item.icon}</div>
                <div className="flex-1">
                    <div className={`font-bold ${item.rarity === 'rare' ? 'text-cyan-400' : item.rarity === 'epic' ? 'text-purple-400' : 'text-white'}`}>
                    {item.name}
                    </div>
                    <div className="text-xs text-gray-400">
                    {item.atk && <span className="mr-2">⚔️ {item.atk} <StatDiff val={item.atk} type='atk' item={item}/></span>}
                    {item.def && <span className="mr-2">🛡️ {item.def} <StatDiff val={item.def} type='def' item={item}/></span>}
                    {item.heal && <span className="mr-2">❤️ +{item.heal}</span>}
                    {item.mp && <span className="mr-2">💧 +{item.mp}</span>}
                    {item.hp && <span className="mr-2">❤️ +{item.hp} <StatDiff val={item.hp} type='hp' item={item}/></span>}
                    {item.effect === 'teleport' && <span className="mr-2">🌀 Телепорт</span>}
                    {item.description && <div className="text-[10px] text-gray-500 italic mt-0.5">{item.description}</div>}
                    </div>
                    {item.levelReq && item.levelReq > state.level && (
                        <div className="text-[10px] text-red-400">Требуется уровень {item.levelReq}</div>
                    )}
                </div>
                <button 
                    className="px-3 py-1 bg-[#333] border border-gray-600 rounded-lg text-xs font-bold text-white active:bg-purple-600"
                    onClick={() => {
                        if (item.type === 'consumable') gameActions.use(item);
                        else gameActions.equip(item);
                    }}
                >
                    {item.type === 'consumable' ? 'Юз' : 'Надеть'}
                </button>
                </div>
            ))}
            </div>
        )}
      </div>
    </div>
  );
};

const EquipmentSlot = ({ id, label, icon, item }: any) => (
    <div 
        className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed min-h-[100px] cursor-pointer active:scale-95 transition-transform ${item ? 'border-purple-500 bg-[#2a2a2a]' : 'border-gray-600 bg-[#222]'}`}
        onClick={() => item && gameActions.unequip(id)}
    >
        <div className="text-gray-400 mb-2">{icon}</div>
        <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">{label}</div>
        {item ? (
            <div className="text-center w-full">
                <div className="text-xl mb-1">{item.icon}</div>
                <div className="text-xs font-bold text-white leading-tight mb-1">{item.name}</div>
                <div className="text-[10px] text-gray-400 flex flex-wrap justify-center gap-1">
                    {item.atk && <span>⚔️{item.atk}</span>}
                    {item.def && <span>🛡️{item.def}</span>}
                    {item.hp && <span>❤️{item.hp}</span>}
                    {item.mp && <span>💧{item.mp}</span>}
                </div>
            </div>
        ) : (
            <div className="text-[10px] text-gray-600">Пусто</div>
        )}
    </div>
);