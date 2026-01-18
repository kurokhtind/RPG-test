import React from 'react';
import { ENEMY_TYPES, GAME_VERSION } from '../constants';
import { Play, Shield, Skull, Scroll } from 'lucide-react';

interface Props {
    onStart: () => void;
}

export const StartScreen: React.FC<Props> = ({ onStart }) => {
    return (
        <div className="fixed inset-0 z-[100] bg-black text-white overflow-y-auto">
            {/* Hero Section */}
            <div className="relative p-8 flex flex-col items-center justify-center bg-gradient-to-b from-purple-900/50 to-black border-b border-purple-500/30">
                <div className="w-24 h-24 bg-black rounded-full flex items-center justify-center border-4 border-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.5)] mb-4 animate-pulse">
                    <span className="text-4xl">🧙‍♂️</span>
                </div>
                <h1 className="text-3xl font-bold text-center bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400 mb-2">
                    ETERNAL SHARDS
                </h1>
                <div className="text-xs font-mono text-gray-500 mb-6 bg-gray-900 px-2 py-1 rounded">
                    RPG Edition v{GAME_VERSION}
                </div>
                <p className="text-center text-gray-300 text-sm max-w-md mb-6 leading-relaxed">
                    Исследуйте бесконечные подземелья, сражайтесь с монстрами, торгуйте с купцами и выполняйте задания жителей. 
                    Ваша цель — выжить как можно дольше и стать легендой.
                </p>
                <button 
                    onClick={onStart}
                    className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-all active:scale-95 border-2 border-purple-400 animate-in zoom-in duration-300"
                >
                    <Play size={20} fill="currentColor" /> НАЧАТЬ ИГРУ
                </button>
            </div>

            <div className="p-6 max-w-2xl mx-auto space-y-8 pb-20">
                
                {/* Changelog */}
                <div className="bg-[#1a1a1a] rounded-xl border border-gray-700 p-5">
                    <h3 className="text-lg font-bold text-yellow-400 mb-4 flex items-center gap-2">
                        <Scroll size={20} />
                        Список изменений (v{GAME_VERSION})
                    </h3>
                    <ul className="space-y-2 text-sm text-gray-300 list-disc list-inside">
                        <li><span className="text-white font-bold">UI 2.0:</span> Оптимизирован размер и положение кнопок управления.</li>
                        <li><span className="text-purple-400">Джойстик:</span> Убран лишний визуальный шум (квадраты), выровнено положение относительно боковых кнопок.</li>
                        <li>Добавлен <span className="text-white font-bold">Стартовый экран</span> с бестиарием.</li>
                        <li><span className="text-green-400">Инвентарь обновлен:</span> Единый раздел для вещей и расходников.</li>
                        <li>Добавлены <span className="text-blue-400">NPC и Квесты</span>. Ищите жителей в подземелье!</li>
                        <li>Новая механика магии: Огненный шар теперь проверяет стены.</li>
                        <li><span className="text-red-400">Скелет-лучник:</span> Стреляет снарядами, от которых можно увернуться.</li>
                    </ul>
                </div>

                {/* Enemy Guide */}
                <div>
                    <h3 className="text-lg font-bold text-red-400 mb-4 flex items-center gap-2">
                        <Skull size={20} />
                        Бестиарий
                    </h3>
                    <div className="grid grid-cols-1 gap-3">
                        {ENEMY_TYPES.map(e => (
                            <div key={e.id} className="bg-[#1a1a1a] border border-gray-800 p-3 rounded-lg flex items-center gap-4">
                                <div className="text-3xl bg-black/50 w-12 h-12 flex items-center justify-center rounded-lg border border-gray-700">
                                    {e.icon}
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-center">
                                        <div className="font-bold text-white">{e.name}</div>
                                        <div className="text-xs px-2 py-0.5 rounded bg-gray-800 text-gray-400">
                                            HP: {e.baseHp} | ATK: {e.baseAtk}
                                        </div>
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        {e.isRanged ? '🏹 Дальний бой (уклоняйтесь!)' : '⚔️ Ближний бой'}
                                        {e.tank && ' | 🛡️ Танк'}
                                        {e.fast && ' | ⚡ Быстрый'}
                                        {e.casts && ' | 🔮 Маг'}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="text-center text-xs text-gray-600 mt-8">
                    Eternal Shards: RPG Edition © 2024
                </div>
            </div>
        </div>
    );
};