import React from 'react';
import { FullGameState } from '../types';
import { Skull, RefreshCw } from 'lucide-react';

interface Props {
    state: FullGameState;
    onRestart: () => void;
}

export const DeathScreen: React.FC<Props> = ({ state, onRestart }) => {
    return (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-6 animate-in fade-in duration-1000 backdrop-blur-sm">
            <div className="mb-6 animate-bounce">
                <Skull size={80} className="text-red-600 drop-shadow-[0_0_15px_rgba(220,38,38,0.5)]" />
            </div>
            
            <h1 className="text-5xl font-bold text-red-600 mb-2 tracking-widest uppercase" style={{textShadow: '0 0 10px #990000'}}>Вы погибли</h1>
            <p className="text-gray-400 mb-8 italic">Ваше путешествие в подземелье закончилось...</p>

            <div className="bg-[#1a1a1a] border border-red-900/50 rounded-xl p-6 w-full max-w-sm mb-8 shadow-2xl">
                <h3 className="text-center text-gray-500 uppercase tracking-widest text-xs mb-4 border-b border-gray-800 pb-2">Финальная статистика</h3>
                <div className="grid grid-cols-2 gap-6 text-center">
                    <div>
                        <div className="text-3xl font-bold text-white">{state.level}</div>
                        <div className="text-xs text-gray-500 uppercase">Уровень</div>
                    </div>
                    <div>
                        <div className="text-3xl font-bold text-purple-400">{state.floor}</div>
                        <div className="text-xs text-gray-500 uppercase">Этаж</div>
                    </div>
                    <div>
                        <div className="text-3xl font-bold text-yellow-400">{state.gold}</div>
                        <div className="text-xs text-gray-500 uppercase">Золото</div>
                    </div>
                    <div>
                        <div className="text-3xl font-bold text-green-400">{state.exp}</div>
                        <div className="text-xs text-gray-500 uppercase">Опыт</div>
                    </div>
                </div>
            </div>

            <button 
                onClick={onRestart}
                className="flex items-center gap-3 bg-red-800 hover:bg-red-700 text-white font-bold py-4 px-10 rounded-full shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-all active:scale-95 border border-red-500 hover:border-red-400"
            >
                <RefreshCw size={24} className="animate-spin-slow" /> 
                <span className="tracking-wider">НАЧАТЬ ЗАНОВО</span>
            </button>
            <style>{`
                .animate-spin-slow { animation: spin 3s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
};