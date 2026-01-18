import React, { useState, useEffect } from 'react';
import { FullGameState, Item } from '../types';
import { gameActions, gameEvents } from '../utils/gameEvents';
import { X, Coins } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  state: FullGameState;
}

export const ShopSheet: React.FC<Props> = ({ isOpen, onClose, state }) => {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [shopItems, setShopItems] = useState<Item[]>([]);

  useEffect(() => {
      const handleShop = (items: Item[]) => {
          setShopItems(items);
      };
      gameEvents.on('OPEN_SHOP', handleShop);
      return () => gameEvents.off('OPEN_SHOP', handleShop);
  }, []);

  if (!isOpen) return null;

  const playerItems = [...state.inventory.items, ...state.inventory.consumables];

  return (
    <div className={`fixed inset-x-0 bottom-0 bg-[#222] rounded-t-2xl z-40 transition-transform duration-300 max-h-[80vh] flex flex-col border-t border-gray-700 shadow-2xl ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="p-4 flex items-center justify-between border-b border-gray-700">
        <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white">Торговец</h2>
            <div className="flex items-center gap-1 bg-yellow-900/40 px-2 py-1 rounded text-yellow-400 text-sm border border-yellow-700/50">
                <Coins size={14} /> {state.gold}
            </div>
        </div>
        <button onClick={onClose}><X className="text-gray-400" /></button>
      </div>

      <div className="flex p-2 gap-2 bg-[#1a1a1a]">
        <button 
            className={`flex-1 py-2 rounded-lg text-xs font-medium ${tab==='buy' ? 'bg-yellow-700 text-white' : 'text-gray-400'}`}
            onClick={() => setTab('buy')}
        >
            Купить
        </button>
        <button 
            className={`flex-1 py-2 rounded-lg text-xs font-medium ${tab==='sell' ? 'bg-yellow-700 text-white' : 'text-gray-400'}`}
            onClick={() => setTab('sell')}
        >
            Продать
        </button>
      </div>

      <div className="overflow-y-auto p-4 flex-1 h-[60vh]">
        <div className="grid grid-cols-1 gap-3">
            {tab === 'buy' && shopItems.length === 0 && <div className="text-center text-gray-500">Товар закончился</div>}
            {tab === 'sell' && playerItems.length === 0 && <div className="text-center text-gray-500">Ваша сумка пуста</div>}
            
            {(tab === 'buy' ? shopItems : playerItems).map((item, idx) => {
                const price = tab === 'buy' ? item.cost : Math.floor(item.cost / 2);
                return (
                    <div key={idx} className={`flex items-center p-3 rounded-lg border bg-[#2d2d2d] ${item.rarity === 'rare' ? 'border-cyan-500/50 bg-cyan-900/10' : item.rarity === 'epic' ? 'border-purple-500/50 bg-purple-900/10' : 'border-gray-700'}`}>
                    <div className="text-3xl mr-3 w-10 text-center">{item.icon}</div>
                    <div className="flex-1">
                        <div className={`font-bold ${item.rarity === 'rare' ? 'text-cyan-400' : item.rarity === 'epic' ? 'text-purple-400' : 'text-white'}`}>
                        {item.name}
                        </div>
                        <div className="text-xs text-gray-400">
                        {item.atk && <span className="mr-2">⚔️ {item.atk}</span>}
                        {item.def && <span className="mr-2">🛡️ {item.def}</span>}
                        {item.heal && <span className="mr-2">❤️ +{item.heal}</span>}
                        </div>
                    </div>
                    <button 
                        className={`px-3 py-1 border rounded text-xs font-bold text-white min-w-[70px] ${
                            tab === 'buy' 
                            ? (state.gold >= price ? 'bg-green-700 border-green-500 active:bg-green-600' : 'bg-gray-700 border-gray-600 opacity-50 cursor-not-allowed')
                            : 'bg-red-900 border-red-700 active:bg-red-800'
                        }`}
                        onClick={() => {
                            if (tab === 'buy') gameActions.buyItem(item);
                            else gameActions.sellItem(item);
                        }}
                    >
                        {price} G
                    </button>
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};