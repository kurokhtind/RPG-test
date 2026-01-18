import React, { useState, useEffect } from 'react';
import { Quest } from '../types';
import { gameActions, gameEvents } from '../utils/gameEvents';
import { X, MessageSquare, Scroll } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  data: { npcName: string, text: string, quest: Quest | null } | null;
}

export const DialogSheet: React.FC<Props> = ({ isOpen, onClose, data }) => {
  if (!isOpen || !data) return null;

  const q = data.quest;

  return (
    <div className={`fixed inset-x-0 bottom-0 bg-[#222] rounded-t-2xl z-40 transition-transform duration-300 flex flex-col border-t border-gray-700 shadow-2xl animate-in slide-in-from-bottom-10`}>
      <div className="p-4 flex items-center justify-between border-b border-gray-700 bg-[#2a2a2a] rounded-t-2xl">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center text-xl border border-gray-500">
                👤
            </div>
            <div>
                <h2 className="text-lg font-bold text-white">{data.npcName}</h2>
                <div className="text-xs text-green-400">Мирный житель</div>
            </div>
        </div>
        <button onClick={onClose}><X className="text-gray-400" /></button>
      </div>

      <div className="p-6 bg-[#1a1a1a] min-h-[200px]">
        {/* Dialogue Bubble */}
        <div className="bg-[#2d2d2d] p-4 rounded-xl border border-gray-600 mb-6 relative">
             <div className="absolute -top-2 left-6 w-4 h-4 bg-[#2d2d2d] border-t border-l border-gray-600 rotate-45"></div>
             <p className="text-gray-200 italic">"{data.text}"</p>
        </div>

        {/* Quest Section */}
        {q && (
            <div className="bg-[#222] border border-yellow-700/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                    <Scroll size={16} className="text-yellow-500" />
                    <span className="font-bold text-yellow-500 uppercase text-xs tracking-wider">Задание</span>
                </div>
                <h3 className="text-white font-bold mb-1">{q.description}</h3>
                <div className="text-xs text-gray-400 mb-3">Награда: <span className="text-yellow-400">{q.rewardGold} золота</span></div>

                {q.completed ? (
                    <div className="p-2 bg-green-900/30 border border-green-700 rounded text-center text-green-400 text-sm font-bold">
                        Задание выполнено
                    </div>
                ) : q.active ? (
                     <div className="p-2 bg-blue-900/30 border border-blue-700 rounded text-center text-blue-400 text-sm font-bold">
                        В процессе ({q.current}/{q.required})
                    </div>
                ) : (
                    <button 
                        onClick={() => {
                            gameActions.acceptQuest();
                            onClose();
                        }}
                        className="w-full py-2 bg-yellow-700 hover:bg-yellow-600 text-white rounded font-bold text-sm transition-colors border border-yellow-500"
                    >
                        Принять задание
                    </button>
                )}
                
                {q.active && !q.completed && q.current >= q.required && (
                     <button 
                        onClick={() => {
                            gameActions.completeQuest();
                            onClose();
                        }}
                        className="w-full py-2 mt-2 bg-green-700 hover:bg-green-600 text-white rounded font-bold text-sm transition-colors border border-green-500"
                    >
                        Забрать награду
                    </button>
                )}
            </div>
        )}
      </div>
    </div>
  );
};