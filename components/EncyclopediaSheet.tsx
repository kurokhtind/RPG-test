import React from 'react';
import { FullGameState } from '../types';
import { ENEMY_TYPES } from '../constants';
import { X, Skull, Lock } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  state: FullGameState;
}

export const EncyclopediaSheet: React.FC<Props> = ({ isOpen, onClose, state }) => {
  if (!isOpen) return null;

  return (
    <div className={`fixed inset-x-0 bottom-0 bg-[#222] rounded-t-2xl z-40 transition-transform duration-300 max-h-[85vh] flex flex-col border-t border-gray-700 shadow-2xl ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="p-4 flex items-center justify-between border-b border-gray-700 bg-[#2a2a2a] rounded-t-2xl">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Skull className="text-red-500" />
            Бестиарий
        </h2>
        <button onClick={onClose}><X className="text-gray-400" /></button>
      </div>

      <div className="overflow-y-auto p-4 flex-1 h-[60vh] bg-[#1a1a1a]">
        <div className="grid grid-cols-1 gap-4">
            {ENEMY_TYPES.map(e => {
                const kills = state.bestiary[e.id] || 0;
                const isDiscovered = kills > 0;
                const isFullyKnown = kills >= 5;

                return (
                    <div key={e.id} className={`bg-[#2d2d2d] border ${isDiscovered ? 'border-gray-600' : 'border-gray-800'} rounded-xl p-4 flex gap-4`}>
                        <div className={`w-16 h-16 rounded-lg flex items-center justify-center text-4xl bg-black border border-gray-700 ${!isDiscovered && 'grayscale opacity-50'}`}>
                            {isDiscovered ? e.icon : '?'}
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                                <h3 className={`font-bold ${isDiscovered ? 'text-white' : 'text-gray-600'}`}>
                                    {isDiscovered ? e.name : 'Неизвестно'}
                                </h3>
                                <div className="text-xs bg-black/40 px-2 py-1 rounded text-gray-400">
                                    Убито: <span className="text-white">{kills}</span>
                                </div>
                            </div>
                            
                            {isDiscovered ? (
                                <>
                                    <div className="text-xs text-gray-400 mb-2 italic">
                                        {e.description}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        {isFullyKnown ? (
                                            <>
                                                <div className="bg-red-900/20 text-red-300 px-2 py-1 rounded">HP: {e.baseHp}</div>
                                                <div className="bg-orange-900/20 text-orange-300 px-2 py-1 rounded">ATK: {e.baseAtk}</div>
                                                <div className="bg-blue-900/20 text-blue-300 px-2 py-1 rounded col-span-2">
                                                    Особенности: {e.isRanged ? 'Дальний бой' : 'Ближний бой'}
                                                    {e.fast && ', Быстрый'}
                                                    {e.tank && ', Танк'}
                                                </div>
                                            </>
                                        ) : (
                                            <div className="col-span-2 flex items-center gap-2 text-gray-600 bg-gray-900/50 p-2 rounded">
                                                <Lock size={12} />
                                                Убейте еще {5 - kills}, чтобы узнать характеристики
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="text-sm text-gray-600 italic mt-2">
                                    Встретьте этого монстра в подземелье, чтобы сделать запись.
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};