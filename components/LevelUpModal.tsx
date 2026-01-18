import React, { useEffect, useState } from 'react';
import { gameEvents, gameActions } from '../utils/gameEvents';
import { Heart, Zap, Shield } from 'lucide-react';

export const LevelUpModal: React.FC = () => {
    const [level, setLevel] = useState<number | null>(null);

    useEffect(() => {
        const handleLvl = (lvl: number) => setLevel(lvl);
        gameEvents.on('LEVEL_UP', handleLvl);
        return () => gameEvents.off('LEVEL_UP', handleLvl);
    }, []);

    if (!level) return null;

    const select = (type: 'hp'|'atk'|'def') => {
        gameActions.levelUpBonus(type);
        setLevel(null);
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4">
            <div className="bg-[#222] border-2 border-yellow-500 rounded-2xl p-6 w-full max-w-sm text-center shadow-[0_0_30px_rgba(255,215,0,0.3)] animate-in zoom-in duration-300">
                <div className="text-6xl mb-4 animate-bounce">⭐</div>
                <h2 className="text-2xl font-bold text-yellow-400 mb-2">УРОВЕНЬ ПОВЫШЕН!</h2>
                <p className="text-white mb-6">Теперь вы {level} уровня. Выберите бонус:</p>
                
                <div className="flex flex-col gap-3">
                    <button onClick={() => select('hp')} className="flex items-center justify-center gap-3 p-3 bg-[#333] hover:bg-green-900 border border-green-600 rounded-lg text-green-400 font-bold transition-colors">
                        <Heart size={20} fill="currentColor" /> +25 Max HP
                    </button>
                    <button onClick={() => select('atk')} className="flex items-center justify-center gap-3 p-3 bg-[#333] hover:bg-red-900 border border-red-600 rounded-lg text-red-400 font-bold transition-colors">
                        <Zap size={20} fill="currentColor" /> +3 Атака
                    </button>
                    <button onClick={() => select('def')} className="flex items-center justify-center gap-3 p-3 bg-[#333] hover:bg-blue-900 border border-blue-600 rounded-lg text-blue-400 font-bold transition-colors">
                        <Shield size={20} fill="currentColor" /> +2 Защита
                    </button>
                </div>
            </div>
        </div>
    );
};