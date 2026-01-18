import React from 'react';
import { RefreshCw, Download, Play, X, Save, BookOpen } from 'lucide-react';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onRestart: () => void;
    onLoad: () => void;
    onSave: () => void;
    onOpenBestiary: () => void;
}

export const PauseMenu: React.FC<Props> = ({ isOpen, onClose, onRestart, onLoad, onSave, onOpenBestiary }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
            <div className="bg-[#222] border border-gray-600 rounded-2xl p-6 w-64 shadow-2xl relative">
                <button 
                    onClick={onClose}
                    className="absolute top-2 right-2 text-gray-400 hover:text-white"
                >
                    <X size={24} />
                </button>

                <h2 className="text-xl font-bold text-center text-white mb-6 tracking-widest uppercase">Пауза</h2>

                <div className="flex flex-col gap-3">
                    <button 
                        onClick={() => { onClose(); }}
                        className="flex items-center justify-center gap-3 py-3 bg-purple-700 hover:bg-purple-600 text-white rounded-lg font-bold transition-transform active:scale-95"
                    >
                        <Play size={20} fill="currentColor" /> Продолжить
                    </button>

                    <button 
                        onClick={() => { onOpenBestiary(); }}
                        className="flex items-center justify-center gap-3 py-3 bg-[#333] hover:bg-[#444] text-white rounded-lg font-bold border border-gray-600 transition-transform active:scale-95"
                    >
                        <BookOpen size={20} /> Бестиарий
                    </button>

                    <button 
                        onClick={() => { onSave(); onClose(); }}
                        className="flex items-center justify-center gap-3 py-3 bg-[#333] hover:bg-green-900 text-green-100 rounded-lg font-bold border border-green-800 transition-transform active:scale-95"
                    >
                        <Save size={20} /> Сохранить
                    </button>
                    
                    <div className="h-px bg-gray-700 my-1" />

                    <button 
                        onClick={() => { onLoad(); onClose(); }}
                        className="flex items-center justify-center gap-3 py-3 bg-[#333] hover:bg-[#444] text-gray-200 rounded-lg font-bold border border-gray-600 transition-transform active:scale-95"
                    >
                        <Download size={20} /> Загрузить
                    </button>

                    <button 
                        onClick={() => { onRestart(); onClose(); }}
                        className="flex items-center justify-center gap-3 py-3 bg-red-900/50 hover:bg-red-900 text-red-200 rounded-lg font-bold border border-red-800 transition-transform active:scale-95"
                    >
                        <RefreshCw size={20} /> Заново
                    </button>
                </div>
            </div>
        </div>
    );
};