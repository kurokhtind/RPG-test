import React from 'react';
import { FullGameState } from '../types';
import { gameActions } from '../utils/gameEvents';
import { X, Zap, Clock } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  state: FullGameState;
}

export const MagicSheet: React.FC<Props> = ({ isOpen, onClose, state }) => {
  if (!isOpen) return null;

  return (
    <div className={`fixed inset-x-0 bottom-0 bg-[#222] rounded-t-2xl z-40 transition-transform duration-300 max-h-[80vh] flex flex-col border-t border-gray-700 shadow-2xl ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="p-4 flex items-center justify-between border-b border-gray-700 bg-[#2a2a2a] rounded-t-2xl">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Zap className="text-purple-400" fill="currentColor" />
            Книга заклинаний
        </h2>
        <button onClick={onClose}><X className="text-gray-400" /></button>
      </div>

      <div className="overflow-y-auto p-4 flex-1 h-[50vh] bg-[#1a1a1a]">
        <div className="grid grid-cols-1 gap-3">
            {state.skills.map((skill) => {
                const onCooldown = skill.cooldown > 0;
                const noMana = state.mp < skill.mpCost;
                const disabled = onCooldown || noMana;

                return (
                    <div key={skill.id} className={`flex items-center p-3 rounded-lg border bg-[#2d2d2d] ${disabled ? 'border-gray-700 opacity-60' : 'border-purple-500/50 bg-purple-900/10'}`}>
                        <div className="text-3xl mr-4 w-12 h-12 flex items-center justify-center bg-black/40 rounded-full border border-gray-600">
                            {skill.icon}
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <div className="font-bold text-white text-sm">{skill.name}</div>
                                {onCooldown ? (
                                    <div className="flex items-center text-xs text-red-400 font-mono gap-1">
                                        <Clock size={12} /> {skill.cooldown} х.
                                    </div>
                                ) : (
                                    <span className="text-xs text-blue-300 font-mono flex items-center gap-1 border border-blue-900/50 bg-blue-900/20 px-1.5 py-0.5 rounded">
                                        💧 {skill.mpCost}
                                    </span>
                                )}
                            </div>
                            <div className="text-xs text-gray-400 mt-1 leading-tight">{skill.description}</div>
                        </div>
                        <button
                            onClick={() => {
                                if (!disabled) {
                                    gameActions.useSkill(skill.id);
                                    onClose();
                                }
                            }}
                            disabled={disabled}
                            className={`ml-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${
                                disabled 
                                ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                                : 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg border-b-2 border-purple-800 active:border-b-0 active:translate-y-0.5'
                            }`}
                        >
                            CAST
                        </button>
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};