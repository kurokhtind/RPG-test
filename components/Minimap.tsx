import React, { useEffect, useRef } from 'react';
import { FullGameState } from '../types';
import { MAP_DIM } from '../constants';
import { X } from 'lucide-react';

interface Props {
    state: FullGameState;
    expanded?: boolean;
    onToggle?: () => void;
}

export const Minimap: React.FC<Props> = ({ state, expanded = false, onToggle }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Константы
    const VIEW_RADIUS = 10; // Радиус обзора для свернутого режима (радар)
    
    // Настройки размера
    // В развернутом: вся карта 80x80. Клетка 4px (итого 320px).
    // В свернутом: 21x21. Клетка 5px (итого 105px).
    const CELL_SIZE = expanded ? 4 : 5; 
    
    // Если развернуто - берем размер всей карты, иначе - размер окна радара
    const GRID_SIZE = expanded ? MAP_DIM : (VIEW_RADIUS * 2 + 1);
    const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Очистка фона
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        if (!state.map || state.map.length === 0 || !state.playerPos) return;

        const px = state.playerPos.x;
        const py = state.playerPos.y;

        // Определяем границы отрисовки
        // startX/Y - координата на карте, которая соответствует (0,0) на канвасе
        const startX = expanded ? 0 : px - VIEW_RADIUS;
        const startY = expanded ? 0 : py - VIEW_RADIUS;
        
        // Ширина/Высота отрисовки в клетках
        const width = expanded ? MAP_DIM : (VIEW_RADIUS * 2 + 1);
        const height = expanded ? MAP_DIM : (VIEW_RADIUS * 2 + 1);

        // Отрисовка карты
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const mapX = startX + x;
                const mapY = startY + y;
                
                const drawX = x * CELL_SIZE;
                const drawY = y * CELL_SIZE;

                // Проверка границ массива карты
                if (mapX >= 0 && mapX < MAP_DIM && mapY >= 0 && mapY < MAP_DIM) {
                    // Рисуем только посещенные клетки
                    if (state.visited && state.visited[mapY] && state.visited[mapY][mapX]) {
                        if (state.map[mapY][mapX] === 1 || state.map[mapY][mapX] === 3) {
                            ctx.fillStyle = '#333333'; // Пол (Комната или Коридор)
                        } else if (state.map[mapY][mapX] === 2) {
                            ctx.fillStyle = '#8D6E63'; // Дверь (Коричневый)
                        } else {
                            ctx.fillStyle = '#666666'; // Стена
                        }
                        ctx.fillRect(drawX, drawY, CELL_SIZE, CELL_SIZE);
                    }
                }
            }
        }

        // Отрисовка сущностей (порталы, торговцы, NPC)
        if (state.entities) {
            state.entities.forEach(ent => {
                // Проверяем, находится ли сущность в пределах карты и посещена ли клетка
                if (ent.x >= 0 && ent.x < MAP_DIM && ent.y >= 0 && ent.y < MAP_DIM) {
                    if (state.visited[ent.y][ent.x]) {
                        // Вычисляем координаты относительно текущего вида
                        const relX = ent.x - startX;
                        const relY = ent.y - startY;

                        // Если сущность попадает в текущее окно просмотра
                        if (relX >= 0 && relX < width && relY >= 0 && relY < height) {
                            if (ent.type === 'portal') ctx.fillStyle = '#00FFFF';
                            else if (ent.type === 'merchant') ctx.fillStyle = '#FFD700';
                            else if (ent.type === 'npc') ctx.fillStyle = '#00FF00';
                            else return;

                            ctx.fillRect(relX * CELL_SIZE, relY * CELL_SIZE, CELL_SIZE, CELL_SIZE);
                        }
                    }
                }
            });
        }

        // Отрисовка игрока
        const pRelX = px - startX;
        const pRelY = py - startY;
        
        // Рисуем игрока, если он в пределах видимости (в expanded он всегда виден)
        if (pRelX >= 0 && pRelX < width && pRelY >= 0 && pRelY < height) {
            ctx.fillStyle = '#00FF00';
            ctx.fillRect(pRelX * CELL_SIZE, pRelY * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }

    }, [state.playerPos, state.visited, state.map, state.entities, expanded]);

    // Стили контейнера
    const containerClass = expanded 
        ? "fixed inset-0 z-[100] bg-black/95 backdrop-blur flex flex-col items-center justify-center animate-in zoom-in duration-200"
        : "absolute top-14 right-2 bg-black border-2 border-gray-600 shadow-xl z-30 pointer-events-none rounded-lg overflow-hidden opacity-90 transition-all";

    return (
        <div className={containerClass}>
            {expanded && (
                 <div className="absolute top-4 right-4 z-[110]">
                    <button 
                        onClick={onToggle}
                        className="bg-gray-800 p-2 rounded-full border border-gray-600 text-white hover:bg-gray-700 active:scale-95"
                    >
                        <X size={24} />
                    </button>
                 </div>
            )}
            
            {expanded && <div className="text-xl font-bold text-gray-300 mb-4 tracking-widest">КАРТА УРОВНЯ</div>}

            <div className={`relative ${expanded ? 'border-4 border-gray-700 rounded-xl shadow-2xl bg-black' : ''}`}>
                 <canvas 
                    ref={canvasRef} 
                    width={CANVAS_SIZE} 
                    height={CANVAS_SIZE} 
                    className="block"
                    style={expanded ? { maxWidth: '95vw', maxHeight: '70vh', imageRendering: 'pixelated' } : {}} 
                 />
                 {expanded && (
                     <div className="absolute top-2 left-2 flex flex-col gap-2 bg-black/50 p-2 rounded text-[10px] text-gray-300 font-mono pointer-events-none border border-gray-800 backdrop-blur-sm">
                         <div className="flex items-center gap-2"><div className="w-2 h-2 bg-[#00FF00]"></div> Вы</div>
                         <div className="flex items-center gap-2"><div className="w-2 h-2 bg-[#00FFFF]"></div> Портал</div>
                         <div className="flex items-center gap-2"><div className="w-2 h-2 bg-[#FFD700]"></div> Торговец</div>
                         <div className="flex items-center gap-2"><div className="w-2 h-2 bg-[#8D6E63]"></div> Дверь</div>
                         <div className="flex items-center gap-2"><div className="w-2 h-2 bg-[#333333]"></div> Пол</div>
                     </div>
                 )}
            </div>
            
            {!expanded && (
                <div className="absolute bottom-0 right-0 text-[8px] bg-black/60 px-1.5 py-0.5 text-gray-300 font-mono border-tl rounded-tl">
                    RADAR
                </div>
            )}
            
            {expanded && <div className="text-gray-500 text-xs mt-4 font-mono">X: {state.playerPos.x} | Y: {state.playerPos.y} | ЭТАЖ: {state.floor}</div>}
        </div>
    );
};