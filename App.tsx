
import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { App as CapacitorApp } from '@capacitor/app'; // Import Capacitor App
import { MainScene } from './game/MainScene';
import { Joystick } from './components/Joystick';
import { Minimap } from './components/Minimap';
import { InventorySheet } from './components/InventorySheet';
import { ShopSheet } from './components/ShopSheet';
import { DialogSheet } from './components/DialogSheet';
import { QuestSheet } from './components/QuestSheet';
import { EncyclopediaSheet } from './components/EncyclopediaSheet';
import { PauseMenu } from './components/PauseMenu';
import { GameLog } from './components/GameLog';
import { LevelUpModal } from './components/LevelUpModal';
import { StartScreen } from './components/StartScreen';
import { DeathScreen } from './components/DeathScreen';
import { gameEvents, gameActions } from './utils/gameEvents';
import { FullGameState, Item, Quest, Skill } from './types';
import { Backpack, X, Hand, Scroll, Pause, Hourglass, Lock, Map, Eye, EyeOff } from 'lucide-react';

const App: React.FC = () => {
    const gameRef = useRef<HTMLDivElement>(null);
    const [phaserGame, setPhaserGame] = useState<Phaser.Game | null>(null);
    const [gameState, setGameState] = useState<FullGameState | null>(null);
    const [gameStarted, setGameStarted] = useState(false);
    
    // UI States
    const [isInventoryOpen, setInventoryOpen] = useState(false);
    const [isShopOpen, setShopOpen] = useState(false);
    const [isQuestOpen, setQuestOpen] = useState(false);
    const [isPauseOpen, setPauseOpen] = useState(false);
    const [isEncyclopediaOpen, setEncyclopediaOpen] = useState(false);
    const [isMapExpanded, setMapExpanded] = useState(false); 
    const [dialogData, setDialogData] = useState<{npcName: string, text: string, quest: Quest | null} | null>(null);
    const [interaction, setInteraction] = useState<{type: 'portal'|'merchant'|'npc'|null, label: string} | null>(null);
    const [toast, setToast] = useState<{msg: string, type: string} | null>(null);
    const [activeTooltip, setActiveTooltip] = useState<{title: string, desc: string} | null>(null);
    const [gameOverData, setGameOverData] = useState<FullGameState | null>(null);

    // Long press logic refs
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isLongPress = useRef(false);

    // Initialize Game & Listeners
    useEffect(() => {
        // Handle Android Hardware Back Button
        const setupBackButton = async () => {
            CapacitorApp.addListener('backButton', ({ canGoBack }) => {
                if (isInventoryOpen) setInventoryOpen(false);
                else if (isShopOpen) setShopOpen(false);
                else if (isQuestOpen) setQuestOpen(false);
                else if (isEncyclopediaOpen) setEncyclopediaOpen(false);
                else if (isMapExpanded) setMapExpanded(false);
                else if (dialogData) setDialogData(null);
                else if (!isPauseOpen && gameStarted) setPauseOpen(true);
                else if (isPauseOpen) setPauseOpen(false);
                else if (!gameStarted) CapacitorApp.exitApp();
            });
        };
        setupBackButton();

        return () => {
            CapacitorApp.removeAllListeners();
        };
    }, [isInventoryOpen, isShopOpen, isQuestOpen, isEncyclopediaOpen, isMapExpanded, dialogData, isPauseOpen, gameStarted]);

    useEffect(() => {
        if (!gameRef.current || phaserGame) return;

        // Ensure container has dimensions before initializing
        const { clientWidth, clientHeight } = gameRef.current;
        if (clientWidth === 0 || clientHeight === 0) {
            console.warn("Waiting for container dimensions...");
            return;
        }

        // 1. Setup Event Listeners
        const updateState = (s: FullGameState) => {
            setGameState(prev => ({...s}));
        };
        const showToast = (t: {msg: string, type: string}) => {
            setToast(t);
            setTimeout(() => setToast(null), 2500);
        };
        const openShop = (items: Item[]) => {
            setShopOpen(true);
            setInventoryOpen(false);
        };
        const openDialog = (data: any) => {
            setDialogData(data);
        };
        const handleInteraction = (data: {type: 'portal'|'merchant'|'npc'|null, label: string}) => {
            setInteraction(data.type ? data : null);
        };
        const handleGameOver = (state: FullGameState) => {
            setGameOverData(state);
        };

        gameEvents.on('STATE_UPDATE', updateState);
        gameEvents.on('TOAST', showToast);
        gameEvents.on('OPEN_SHOP', openShop);
        gameEvents.on('OPEN_DIALOG', openDialog);
        gameEvents.on('INTERACTION_AVAILABLE', handleInteraction);
        gameEvents.on('GAME_OVER', handleGameOver);

        // 2. Start Phaser Game
        const config: Phaser.Types.Core.GameConfig = {
            type: Phaser.AUTO,
            parent: gameRef.current,
            width: clientWidth, // Explicitly set initial width
            height: clientHeight, // Explicitly set initial height
            backgroundColor: '#000000',
            scene: [MainScene],
            render: {
                pixelArt: true,
                antialias: false,
                roundPixels: true,
            },
            physics: { default: 'arcade', arcade: { debug: false } },
            scale: {
                mode: Phaser.Scale.RESIZE,
                autoCenter: Phaser.Scale.CENTER_BOTH
            }
        };

        const game = new Phaser.Game(config);
        setPhaserGame(game);

        return () => {
            gameEvents.off('STATE_UPDATE', updateState);
            gameEvents.off('TOAST', showToast);
            gameEvents.off('OPEN_SHOP', openShop);
            gameEvents.off('OPEN_DIALOG', openDialog);
            gameEvents.off('INTERACTION_AVAILABLE', handleInteraction);
            gameEvents.off('GAME_OVER', handleGameOver);
            game.destroy(true);
            setPhaserGame(null);
        };
    }, []);

    const handleSkillPressStart = (skill: Skill) => {
        isLongPress.current = false;
        timerRef.current = setTimeout(() => {
            isLongPress.current = true;
            const levelReq = skill.levelReq || 1;
            const isLocked = (gameState?.level || 1) < levelReq;
            
            setActiveTooltip({ 
                title: skill.name + (isLocked ? ' (Закрыто)' : ''), 
                desc: `${skill.description}\n\n` +
                      (isLocked ? `⚠️ Требуется уровень ${levelReq}\n` : '') +
                      `Мана: ${skill.mpCost} MP\nПерезарядка: ${skill.cooldownMax} ход.` 
            });
        }, 500); 
    };

    const handleSkillPressEnd = (skillId: string, disabled: boolean) => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        if (!isLongPress.current && !disabled) {
            gameActions.useSkill(skillId);
        }
    };

    const getStatItems = (s: FullGameState) => [
        { 
            icon: '⭐', val: s.level, color: 'text-orange-400', 
            title: 'Уровень Героя', desc: 'Показатель общего развития. Повышается при накоплении опыта, давая бонусы к характеристикам.' 
        },
        { 
            icon: '❤️', val: `${s.hp}/${s.maxHp}`, color: 'text-red-400', 
            title: 'Здоровье (HP)', desc: 'Ваша жизненная сила. Если упадет до 0, игра закончится. Восстанавливается зельями или повышением уровня.' 
        },
        { 
            icon: '💧', val: `${s.mp}/${s.maxMp}`, color: 'text-blue-400', 
            title: 'Мана (MP)', desc: 'Магическая энергия. Тратится на заклинания. Восстанавливается эликсирами.' 
        },
        { 
            icon: '🔮', val: `${s.exp}/${s.nextLevelExp}`, color: 'text-green-400', label: 'XP',
            title: 'Опыт (XP)', desc: 'Получайте опыт за убийство монстров. Накопите нужное количество для следующего уровня.' 
        },
        { 
            icon: '⚔️', val: s.atk, color: 'text-gray-300', 
            title: 'Атака', desc: 'Базовый урон, который вы наносите врагам. Зависит от силы героя и оружия.' 
        },
        { 
            icon: '🛡️', val: s.def, color: 'text-gray-300', 
            title: 'Защита', desc: 'Снижает получаемый от врагов урон. Зависит от брони и шлема.' 
        },
        { 
            icon: '💰', val: s.gold, color: 'text-yellow-400', 
            title: 'Золото', desc: 'Валюта, находимая в сундуках и выбиваемая из монстров.' 
        },
        { 
            icon: '👣', val: s.floor, color: 'text-purple-300', 
            title: 'Этаж Подземелья', desc: 'Глубина вашего спуска. Чем глубже, тем сильнее враги и ценнее награды.' 
        }
    ];

    const isOverlayOpen = isInventoryOpen || isShopOpen || isQuestOpen || isPauseOpen || isMapExpanded || isEncyclopediaOpen || !!dialogData || !!gameOverData;

    return (
        <div className="relative w-full h-screen overflow-hidden bg-black font-sans text-white select-none">
            {/* FORCE NON-ZERO DIMENSIONS FOR PHASER CONTAINER */}
            <div ref={gameRef} className="absolute inset-0 z-0 w-full h-full min-w-[320px] min-h-[320px]" />

            {!gameStarted && (
                <StartScreen onStart={() => setGameStarted(true)} />
            )}

            {gameOverData && (
                <DeathScreen state={gameOverData} onRestart={() => {
                    setGameOverData(null);
                    gameActions.restart();
                }} />
            )}

            {gameStarted && !gameState && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black text-white">
                    <div className="relative w-16 h-16 mb-4">
                        <div className="absolute inset-0 border-4 border-purple-500/30 rounded-full animate-ping"></div>
                        <div className="absolute inset-2 border-4 border-purple-500 rounded-full animate-spin border-t-transparent"></div>
                    </div>
                    <div className="text-xl font-bold tracking-widest text-purple-400 animate-pulse">
                        ETERNAL SHARDS
                    </div>
                    <div className="text-xs text-gray-500 mt-2">Загрузка мира...</div>
                </div>
            )}

            {gameStarted && gameState && (
                <>
                    {/* Top Status Bar (Interactive) */}
                    <div className="absolute top-0 left-0 w-full h-10 bg-gray-900/95 border-b border-gray-700 z-40 flex items-center px-2 overflow-x-auto whitespace-nowrap gap-4 text-xs font-mono shadow-lg no-scrollbar">
                        {getStatItems(gameState).map((stat, idx) => (
                            <button 
                                key={idx}
                                onClick={() => setActiveTooltip({ title: stat.title, desc: stat.desc })}
                                className={`flex items-center ${stat.color} hover:bg-white/10 px-1.5 py-0.5 rounded transition-colors active:scale-95`}
                            >
                                <span className="mr-1.5 text-sm">{stat.icon}</span> 
                                {stat.label && <span className="mr-1 text-[10px] opacity-70">{stat.label}</span>}
                                {stat.val}
                            </button>
                        ))}
                    </div>

                    <Minimap 
                        state={gameState} 
                        expanded={isMapExpanded} 
                        onToggle={() => setMapExpanded(!isMapExpanded)} 
                    />

                    <GameLog />

                    {activeTooltip && (
                        <div 
                            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
                            onClick={() => setActiveTooltip(null)}
                        >
                            <div className="bg-[#1a1a1a] border border-gray-600 p-6 rounded-xl max-w-xs w-full shadow-2xl relative mx-4 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                                <button onClick={() => setActiveTooltip(null)} className="absolute top-2 right-2 text-gray-400 hover:text-white">
                                    <X size={20} />
                                </button>
                                <h3 className="text-lg font-bold text-purple-400 mb-2">{activeTooltip.title}</h3>
                                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">{activeTooltip.desc}</p>
                                <div className="mt-4 text-center text-xs text-gray-500">(Нажмите чтобы закрыть)</div>
                            </div>
                        </div>
                    )}

                    {/* Toasts (Informational) - Moved to top-60 (240px) */}
                    {toast && (
                        <div className={`fixed top-60 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full border text-sm z-50 animate-in fade-in zoom-in duration-200 shadow-xl ${
                            toast.type === 'epic' ? 'bg-purple-900/90 border-purple-400 text-purple-100' :
                            toast.type === 'rare' ? 'bg-cyan-900/90 border-cyan-400 text-cyan-100' :
                            'bg-gray-800/90 border-gray-500 text-white'
                        }`}>
                            {toast.msg}
                        </div>
                    )}

                    {/* Stealth Indicator - Moved to top-72 (288px) for ~10px gap below toast */}
                    {gameState.isHidden && (
                        <div className="absolute top-72 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-blue-900/80 border border-blue-500 text-blue-100 px-3 py-1 rounded-full text-xs font-bold animate-pulse z-30">
                            <EyeOff size={14} /> Вы скрыты
                        </div>
                    )}
                    
                    {!isOverlayOpen && (
                        <>
                            <Joystick />

                            {interaction && (
                                <button 
                                    className="absolute bottom-80 left-1/2 -translate-x-1/2 bg-green-700 hover:bg-green-600 text-white px-6 py-2 rounded-full font-bold shadow-lg border-2 border-green-400 animate-in zoom-in duration-200 z-50 flex items-center gap-2 active:scale-95"
                                    onClick={() => gameActions.interact()}
                                >
                                    <Hand size={20} />
                                    {interaction.label}
                                </button>
                            )}
                        </>
                    )}
                    
                    {/* Controls */}
                    <button 
                        onClick={() => setInventoryOpen(true)}
                        className="absolute bottom-48 left-2 w-14 h-14 bg-gray-800/90 border-2 border-gray-600 hover:border-purple-500 rounded-full flex items-center justify-center z-30 pointer-events-auto active:scale-95 transition-all shadow-lg"
                    >
                        <Backpack size={26} className="text-purple-400" />
                    </button>

                    <button 
                        onClick={() => setQuestOpen(true)}
                        className="absolute bottom-28 left-2 w-14 h-14 bg-gray-800/90 border-2 border-gray-600 hover:border-yellow-500 rounded-full flex items-center justify-center z-30 pointer-events-auto active:scale-95 transition-all shadow-lg"
                    >
                        <Scroll size={26} className="text-yellow-400" />
                    </button>

                    <button 
                        onClick={() => setPauseOpen(true)}
                        className="absolute bottom-48 right-2 w-14 h-14 bg-gray-800/90 border-2 border-gray-600 hover:border-red-500 rounded-full flex items-center justify-center z-30 pointer-events-auto active:scale-95 transition-all shadow-lg"
                    >
                        <Pause size={26} className="text-red-400" />
                    </button>

                     <button 
                        onClick={() => setMapExpanded(true)}
                        className="absolute bottom-28 right-20 w-14 h-14 bg-gray-800/90 border-2 border-gray-600 hover:border-emerald-500 rounded-full flex items-center justify-center z-30 pointer-events-auto active:scale-95 transition-all shadow-lg"
                    >
                        <Map size={26} className="text-emerald-400" />
                    </button>

                     <button 
                        onClick={() => gameActions.wait()}
                        className="absolute bottom-28 right-2 w-14 h-14 bg-gray-800/90 border-2 border-gray-600 hover:border-blue-500 rounded-full flex items-center justify-center z-30 pointer-events-auto active:scale-95 transition-all shadow-lg"
                    >
                        <Hourglass size={26} className="text-blue-400" />
                    </button>


                    {/* Skill Bar */}
                    <div className="absolute bottom-0 inset-x-0 h-[80px] bg-gray-900/95 border-t border-gray-700 flex justify-center items-center z-20 gap-5 pointer-events-none">
                        {gameState.skills.map((skill) => {
                            const levelReq = skill.levelReq || 1;
                            const isLocked = gameState.level < levelReq;
                            const onCooldown = skill.cooldown > 0;
                            const noMana = gameState.mp < skill.mpCost;
                            const disabled = onCooldown || noMana || isLocked;
                            
                            return (
                                <div key={skill.id} className="relative flex flex-col items-center pointer-events-auto group">
                                    <button
                                        onMouseDown={() => handleSkillPressStart(skill)}
                                        onMouseUp={() => handleSkillPressEnd(skill.id, disabled)}
                                        onMouseLeave={() => {
                                            if (timerRef.current) clearTimeout(timerRef.current);
                                        }}
                                        onTouchStart={() => handleSkillPressStart(skill)}
                                        onTouchEnd={() => handleSkillPressEnd(skill.id, disabled)}
                                        className={`w-14 h-14 rounded-full border-2 flex items-center justify-center text-2xl transition-all active:scale-95 shadow-lg relative backdrop-blur-md
                                            ${disabled 
                                                ? 'bg-gray-900/90 border-gray-700 grayscale' 
                                                : 'bg-gray-800/80 border-purple-500/50 hover:border-purple-400 hover:bg-purple-900/30'
                                            } ${isLocked ? 'opacity-50' : 'opacity-100'}`}
                                    >
                                        <span className="z-10">{skill.icon}</span>
                                        
                                        {isLocked && (
                                            <div className="absolute inset-0 bg-black/50 z-20 flex items-center justify-center rounded-full">
                                                <Lock size={16} className="text-gray-400" />
                                            </div>
                                        )}

                                        {!isLocked && onCooldown && (
                                            <div className="absolute inset-0 bg-black/70 z-20 flex items-center justify-center rounded-full">
                                                <span className="text-white font-bold text-lg font-mono">{skill.cooldown}</span>
                                            </div>
                                        )}
                                        
                                        <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border text-[10px] flex items-center justify-center z-30 font-mono shadow-md ${
                                            isLocked 
                                            ? 'bg-gray-800 border-gray-600 text-gray-400' 
                                            : 'bg-blue-950 border-blue-500 text-blue-200'
                                        }`}>
                                            {isLocked ? levelReq : skill.mpCost}
                                        </div>
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    <InventorySheet 
                        isOpen={isInventoryOpen} 
                        onClose={() => setInventoryOpen(false)} 
                        state={gameState} 
                    />
                    <ShopSheet 
                        isOpen={isShopOpen} 
                        onClose={() => setShopOpen(false)} 
                        state={gameState} 
                    />
                    <DialogSheet 
                        isOpen={!!dialogData} 
                        onClose={() => setDialogData(null)} 
                        data={dialogData}
                    />
                    <QuestSheet 
                        isOpen={isQuestOpen} 
                        onClose={() => setQuestOpen(false)} 
                        state={gameState} 
                    />
                    <EncyclopediaSheet
                        isOpen={isEncyclopediaOpen}
                        onClose={() => setEncyclopediaOpen(false)}
                        state={gameState}
                    />
                    <PauseMenu 
                        isOpen={isPauseOpen} 
                        onClose={() => setPauseOpen(false)}
                        onRestart={() => gameActions.restart()}
                        onLoad={() => gameActions.load()}
                        onSave={() => gameActions.save()}
                        onOpenBestiary={() => { setPauseOpen(false); setEncyclopediaOpen(true); }}
                    />
                    <LevelUpModal />
                </>
            )}
        </div>
    );
};

export default App;
