import React from 'react';
import { FullGameState, Skill } from '../types';
import { gameActions } from '../utils/gameEvents';

interface Props {
    state: FullGameState;
}

export const SkillBar: React.FC<Props> = ({ state }) => {
    return (
        <div className="absolute bottom-24 right-4 z-50 flex gap-3 pointer-events-auto">
            {state.skills.map((skill) => {
                const onCooldown = skill.cooldown > 0;
                const noMana = state.mp < skill.mpCost;
                const disabled = onCooldown || noMana;

                return (
                    <div key={skill.id} className="relative flex flex-col items-center">
                        <button
                            onClick={() => !disabled && gameActions.useSkill(skill.id)}
                            className={`w-12 h-12 rounded-full border-2 flex items-center justify-center text-xl transition-all active:scale-95 shadow-lg relative overflow-hidden
                                ${disabled 
                                    ? 'bg-gray-800 border-gray-600 grayscale opacity-80' 
                                    : 'bg-gray-800/90 border-blue-400 hover:border-blue-300 hover:shadow-blue-500/30'
                                }`}
                        >
                            {/* Icon */}
                            <span className="z-10">{skill.icon}</span>
                            
                            {/* Cooldown Overlay */}
                            {onCooldown && (
                                <div className="absolute inset-0 bg-black/60 z-20 flex items-center justify-center">
                                    <span className="text-white font-bold text-sm font-mono">{skill.cooldown}</span>
                                </div>
                            )}

                            {/* Mana Cost Badge */}
                            <div className="absolute -bottom-1 -right-1 bg-blue-900/90 text-[9px] text-blue-200 px-1 rounded-full border border-blue-500 z-30 font-mono">
                                {skill.mpCost}
                            </div>
                        </button>
                    </div>
                );
            })}
        </div>
    );
};