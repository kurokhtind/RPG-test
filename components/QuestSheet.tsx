import React from 'react';
import { FullGameState } from '../types';
import { X, Scroll, CheckCircle, Circle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  state: FullGameState;
}

export const QuestSheet: React.FC<Props> = ({ isOpen, onClose, state }) => {
  if (!isOpen) return null;

  const activeQuests = state.quests.filter(q => q.active && !q.completed);
  const completedQuests = state.quests.filter(q => q.completed);

  return (
    <div className={`fixed inset-x-0 bottom-0 bg-[#222] rounded-t-2xl z-40 transition-transform duration-300 max-h-[80vh] flex flex-col border-t border-gray-700 shadow-2xl ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="p-4 flex items-center justify-between border-b border-gray-700 bg-[#2a2a2a] rounded-t-2xl">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Scroll className="text-yellow-500" />
            Дневник заданий
        </h2>
        <button onClick={onClose}><X className="text-gray-400" /></button>
      </div>

      <div className="overflow-y-auto p-4 flex-1 h-[60vh] bg-[#1a1a1a]">
        
        {activeQuests.length === 0 && completedQuests.length === 0 && (
            <div className="text-center text-gray-500 py-10">
                Нет активных заданий
            </div>
        )}

        {activeQuests.length > 0 && (
            <div className="mb-6">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Активные</h3>
                <div className="space-y-3">
                    {activeQuests.map(q => (
                        <div key={q.id} className="bg-[#2d2d2d] border border-gray-600 rounded-lg p-3">
                            <div className="flex justify-between items-start mb-1">
                                <span className="font-bold text-white">{q.npcName}</span>
                                <span className="text-xs text-blue-400 bg-blue-900/30 px-2 py-0.5 rounded border border-blue-800">
                                    {q.current}/{q.required}
                                </span>
                            </div>
                            <p className="text-sm text-gray-300 mb-2">{q.description}</p>
                            <div className="text-xs text-yellow-500">Награда: {q.rewardGold} G</div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {completedQuests.length > 0 && (
            <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Завершенные</h3>
                <div className="space-y-2 opacity-60">
                    {completedQuests.map(q => (
                        <div key={q.id} className="bg-[#222] border border-gray-700 rounded-lg p-3 flex items-center gap-3">
                            <CheckCircle size={16} className="text-green-500" />
                            <div>
                                <div className="font-bold text-gray-400 line-through text-sm">{q.description}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>
    </div>
  );
};