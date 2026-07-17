import React, { useState, useEffect, useRef } from 'react';
import { Keyboard, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ShortcutHelper() {
    const [isOpen, setIsOpen] = useState(false);
    const popoverRef = useRef(null);

    // Toggle popover with shift+? or ? key when not typing
    useEffect(() => {
        const handleKeyDown = (e) => {
            const activeEl = document.activeElement;
            const isInput = activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable;
            if (isInput) return;

            if (e.key === '?') {
                e.preventDefault();
                setIsOpen(prev => !prev);
            }
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (popoverRef.current && !popoverRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const shortcuts = [
        { keys: ['⌘', 'K'], label: 'Open Command Palette' },
        { keys: ['D'], label: 'Navigate to Dashboard' },
        { keys: ['F'], label: 'Start Focus Timer' },
        { keys: ['W'], label: 'Open Monthly Wrapped' },
        { keys: ['P'], label: 'Go to Profile Settings' },
        { keys: ['N'], label: 'Create New Habit card' },
        { keys: ['?'], label: 'Toggle Shortcuts Help' },
    ];

    return (
        <div className="hidden md:block fixed bottom-6 right-6 z-40" ref={popoverRef}>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="absolute bottom-14 right-0 w-64 bg-white/95 dark:bg-[#111]/95 border border-[#002a20]/10 dark:border-white/10 rounded-2xl shadow-2xl p-4 space-y-3 backdrop-blur-md select-none text-[#002a20] dark:text-white"
                    >
                        <div className="flex items-center justify-between border-b border-[#002a20]/5 dark:border-white/5 pb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#002a20]/65 dark:text-gray-400">Keyboard Shortcuts</span>
                            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-[#002a20] dark:hover:text-white cursor-pointer transition-colors">
                                <X size={14} />
                            </button>
                        </div>
                        <div className="space-y-2">
                            {shortcuts.map((s, idx) => (
                                <div key={idx} className="flex items-center justify-between text-xs">
                                    <span className="text-gray-500 dark:text-gray-400 font-medium">{s.label}</span>
                                    <div className="flex items-center gap-1">
                                        {s.keys.map((k, kIdx) => (
                                            <kbd 
                                                key={kIdx} 
                                                className="px-1.5 py-0.5 bg-[#002a20]/5 dark:bg-white/10 border border-[#002a20]/10 dark:border-white/10 rounded font-mono text-[10px] font-bold text-gray-600 dark:text-gray-300 shadow-sm leading-none"
                                            >
                                                {k}
                                            </kbd>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Floating Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 border cursor-pointer hover:scale-105 active:scale-95 shadow-md ${
                    isOpen 
                        ? 'bg-[#002a20] border-[#002a20] text-white dark:bg-white dark:border-white dark:text-black shadow-lg' 
                        : 'bg-white/90 border-[#002a20]/15 text-[#002a20]/50 hover:text-[#002a20] hover:border-[#002a20]/30 dark:bg-neutral-900/90 dark:border-white/15 dark:text-gray-400 dark:hover:text-white dark:hover:border-white/30 backdrop-blur-sm'
                }`}
                title="Keyboard shortcuts (?)"
            >
                <Keyboard size={18} />
            </button>
        </div>
    );
}
