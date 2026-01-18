import React, { useEffect, useRef, useState } from 'react';
import { LogMessage } from '../types';
import { gameEvents } from '../utils/gameEvents';

export const GameLog: React.FC = () => {
    const [logs, setLogs] = useState<LogMessage[]>([]);
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleLog = (msg: LogMessage) => {
            setLogs(prev => [...prev.slice(-7), msg]); // Keep last 8
        };
        gameEvents.on('LOG', handleLog);
        return () => gameEvents.off('LOG', handleLog);
    }, []);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    const getColor = (type: string) => {
        switch(type) {
            case 'dmg': return 'text-red-400';
            case 'heal': return 'text-green-400';
            case 'gold': return 'text-yellow-400';
            case 'level': return 'text-orange-400 font-bold';
            case 'epic': return 'text-purple-400';
            default: return 'text-gray-300';
        }
    };

    return (
        <div className="absolute top-12 left-0 w-72 max-h-48 pointer-events-none z-30 flex flex-col justify-start p-2 font-mono text-[11px] leading-tight text-shadow overflow-hidden">
            {logs.map((l) => (
                <div key={l.id} className={`${getColor(l.type)} mb-1 opacity-90 animate-in fade-in slide-in-from-left-2`}>
                    {'> '}{l.text}
                </div>
            ))}
            <div ref={bottomRef} />
        </div>
    );
};