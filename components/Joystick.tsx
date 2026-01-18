import React from 'react';
import { joystickState } from '../utils/gameEvents';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

export const Joystick: React.FC = () => {
  
  const handleStart = (dir: 'up' | 'down' | 'left' | 'right') => (e: React.TouchEvent | React.MouseEvent) => {
    // Prevent context menu or scrolling
    // if(e.cancelable && e.type === 'touchstart') e.preventDefault(); 
    
    joystickState.active = true;
    joystickState.dir = dir;
  };

  const handleEnd = (e: React.TouchEvent | React.MouseEvent) => {
    joystickState.active = false;
    joystickState.dir = null;
  };

  // Common button styles
  // Убраны bg-white/10 и border, чтобы убрать "квадраты".
  // Увеличен размер (w-14 h-14) для удобства нажатия.
  const btnClass = "absolute flex items-center justify-center w-14 h-14 rounded-full active:bg-white/10 active:scale-95 transition-all text-gray-400 hover:text-white touch-none";

  return (
    // Размер 136px (h-[136px]) подобран математически:
    // Нижние кнопки стоят на bottom-28 (112px).
    // Верхние кнопки на bottom-48 (192px) + высота 14 (56px) = верхний край на 248px.
    // Разница 248 - 112 = 136px.
    <div className="absolute bottom-28 left-1/2 -translate-x-1/2 w-[136px] h-[136px] rounded-full border-2 border-white/10 bg-black/40 backdrop-blur-sm z-50 pointer-events-auto touch-none select-none overflow-hidden shadow-2xl">
       
       {/* Background cross lines for visual separation (optional - made very subtle) */}
       <div className="absolute top-1/2 left-0 w-full h-px bg-white/5 -translate-y-1/2 pointer-events-none" />
       <div className="absolute left-1/2 top-0 h-full w-px bg-white/5 -translate-x-1/2 pointer-events-none" />

       {/* UP */}
       <button
         className={`${btnClass} top-1 left-1/2 -translate-x-1/2`}
         onMouseDown={handleStart('up')} onTouchStart={handleStart('up')}
         onMouseUp={handleEnd} onTouchEnd={handleEnd} onMouseLeave={handleEnd}
       >
         <ChevronUp size={32} strokeWidth={3} />
       </button>

       {/* DOWN */}
       <button
         className={`${btnClass} bottom-1 left-1/2 -translate-x-1/2`}
         onMouseDown={handleStart('down')} onTouchStart={handleStart('down')}
         onMouseUp={handleEnd} onTouchEnd={handleEnd} onMouseLeave={handleEnd}
       >
         <ChevronDown size={32} strokeWidth={3} />
       </button>

       {/* LEFT */}
       <button
         className={`${btnClass} left-1 top-1/2 -translate-y-1/2`}
         onMouseDown={handleStart('left')} onTouchStart={handleStart('left')}
         onMouseUp={handleEnd} onTouchEnd={handleEnd} onMouseLeave={handleEnd}
       >
         <ChevronLeft size={32} strokeWidth={3} />
       </button>

       {/* RIGHT */}
       <button
         className={`${btnClass} right-1 top-1/2 -translate-y-1/2`}
         onMouseDown={handleStart('right')} onTouchStart={handleStart('right')}
         onMouseUp={handleEnd} onTouchEnd={handleEnd} onMouseLeave={handleEnd}
       >
         <ChevronRight size={32} strokeWidth={3} />
       </button>

       {/* Center Decorative Dot */}
       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white/10 border border-white/20 pointer-events-none shadow-inner" />
    </div>
  );
};