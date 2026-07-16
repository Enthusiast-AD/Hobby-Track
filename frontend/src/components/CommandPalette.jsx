import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Search, 
    Calendar, 
    LayoutDashboard, 
    Timer, 
    Sparkles, 
    User, 
    Plus, 
    Sun, 
    Moon, 
    LogOut, 
    Check, 
    CornerDownLeft 
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-hot-toast';

export default function CommandPalette({ user, onLogout }) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [habits, setHabits] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    
    const { theme, setTheme, toggleTheme, isDark } = useTheme();
    const navigate = useNavigate();
    const inputRef = useRef(null);
    const listRef = useRef(null);

    // Fetch habits on open
    const fetchHabits = async () => {
        const token = localStorage.getItem('token');
        if (!token) return;
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/habits?archived=false`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const result = await response.json();
                setHabits(result.data || []);
            }
        } catch (error) {
            console.error("Error loading habits for command palette:", error);
        }
    };

    // Toggle Command Palette
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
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

    useEffect(() => {
        if (isOpen) {
            setSearch('');
            setSelectedIndex(0);
            fetchHabits();
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    // Scroll selected item into view
    useEffect(() => {
        const activeEl = listRef.current?.querySelector('[data-active="true"]');
        if (activeEl) {
            activeEl.scrollIntoView({ block: 'nearest' });
        }
    }, [selectedIndex]);

    if (!user) return null;

    // Define navigation and actions
    const navItems = [
        { id: 'dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, action: () => navigate('/dashboard') },
        { id: 'focus', label: 'Start Focus Mode', icon: Timer, action: () => navigate('/focus') },
        { id: 'wrapped', label: 'View Monthly Wrapped', icon: Sparkles, action: () => navigate('/wrapped') },
        { id: 'profile', label: 'Open Profile Settings', icon: User, action: () => navigate('/profile') },
    ];

    const actionItems = [
        { id: 'new-habit', label: 'Create New Habit', icon: Plus, action: () => {
            navigate('/dashboard');
            // Allow dashboard to pick up modal trigger
            window.dispatchEvent(new CustomEvent('open-create-habit'));
        }},
        { id: 'toggle-theme', label: `Switch to ${isDark ? 'Light' : 'Dark'} Mode`, icon: isDark ? Sun : Moon, action: () => toggleTheme() },
        { id: 'logout', label: 'Log Out Session', icon: LogOut, action: () => {
            onLogout();
            navigate('/login');
        }},
    ];

    // Filtered lists
    const query = search.toLowerCase().trim();

    const filteredNav = navItems.filter(item => item.label.toLowerCase().includes(query));
    const filteredActions = actionItems.filter(item => item.label.toLowerCase().includes(query));
    const filteredHabits = habits.filter(habit => habit.title.toLowerCase().includes(query));

    const checkInHabit = async (habit) => {
        if (habit.completedToday) {
            toast.success("Already checked in today! 🌟");
            return;
        }

        const token = localStorage.getItem('token');
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/log`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId: user._id,
                    habitId: habit._id,
                    mood: 'neutral',
                    note: 'Quick check-in via Command Menu',
                    localDate: new Date().toLocaleDateString('en-CA')
                })
            });

            if (response.ok) {
                toast.success(`Checked in: ${habit.title}! 🔥`);
                setIsOpen(false);
                // Dispatch event so dashboard or lists refresh
                window.dispatchEvent(new CustomEvent('habit-checked-in', { detail: habit._id }));
            } else {
                toast.error("Failed to check in");
            }
        } catch (error) {
            console.error("Check-in error:", error);
            toast.error("Connection failed");
        }
    };

    // Combine all list items
    const combinedItems = [
        ...filteredNav.map(item => ({ ...item, type: 'nav' })),
        ...filteredActions.map(item => ({ ...item, type: 'action' })),
        ...filteredHabits.map(habit => ({
            id: habit._id,
            label: `Check In: ${habit.title}`,
            subtitle: habit.completedToday ? 'Already done today' : `Streak: ${habit.currentStreak}d`,
            icon: Calendar,
            completed: habit.completedToday,
            type: 'habit',
            action: () => checkInHabit(habit)
        }))
    ];

    // Keyboard handlers
    const handleListKeyDown = (e) => {
        if (!isOpen || combinedItems.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev + 1) % combinedItems.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev - 1 + combinedItems.length) % combinedItems.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            combinedItems[selectedIndex].action();
            setIsOpen(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
                    {/* Backdrop */}
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsOpen(false)}
                        className="absolute inset-0 bg-[#002a20]/25 dark:bg-black/85 backdrop-blur-[6px]"
                    />

                    {/* Palette Panel */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.97, y: -8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: -8 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="relative w-full max-w-xl bg-white/95 dark:bg-[#111]/95 border border-[#002a20]/10 dark:border-white/10 rounded-2xl shadow-2xl shadow-black/20 overflow-hidden flex flex-col max-h-[50vh]"
                        onKeyDown={handleListKeyDown}
                    >
                        {/* Search Input */}
                        <div className="flex items-center gap-4 px-6 border-b border-[#002a20]/5 dark:border-white/5 h-[72px]">
                            <Search className="text-[#002a20]/45 dark:text-neutral-400 shrink-0 animate-pulse" size={22} />
                            <input
                                ref={inputRef}
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setSelectedIndex(0);
                                }}
                                placeholder="Type a command or search habits..."
                                className="w-full bg-transparent focus:outline-none text-[#002a20] dark:text-slate-100 placeholder-neutral-400 dark:placeholder-neutral-600 font-medium text-lg"
                            />
                            <div className="flex items-center gap-1 bg-[#002a20]/5 dark:bg-white/10 px-2.5 py-1 rounded-md text-[11px] text-gray-500 dark:text-gray-400 font-mono tracking-wider shadow-sm border border-black/[0.03] dark:border-white/[0.03]">
                                ESC
                            </div>
                        </div>

                        {/* List Area */}
                        <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                            {combinedItems.length === 0 ? (
                                <div className="py-8 text-center text-sm text-gray-400 dark:text-gray-500">
                                    No matches found. Try searching for something else!
                                </div>
                            ) : (
                                <>
                                    {combinedItems.map((item, index) => {
                                        const Icon = item.icon;
                                        const isActive = index === selectedIndex;
                                        return (
                                            <button
                                                key={item.id}
                                                data-active={isActive}
                                                onClick={() => {
                                                    item.action();
                                                    setIsOpen(false);
                                                }}
                                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-150 text-left outline-none ${
                                                    isActive 
                                                        ? 'bg-[#002a20] text-white dark:bg-white dark:text-black shadow-md' 
                                                        : 'hover:bg-[#002a20]/5 dark:hover:bg-white/5 text-[#002a20]/80 dark:text-gray-300'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className={`p-1.5 rounded-lg ${isActive ? 'bg-white/10 text-white dark:bg-black/10 dark:text-black' : 'bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400'}`}>
                                                        <Icon size={16} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold truncate leading-none">{item.label}</p>
                                                        {item.subtitle && (
                                                            <p className={`text-[10px] mt-0.5 ${isActive ? 'text-white/60 dark:text-black/60' : 'text-gray-400'}`}>{item.subtitle}</p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    {item.type === 'habit' && item.completed && (
                                                        <Check size={14} className={isActive ? 'text-white dark:text-black' : 'text-green-500'} />
                                                    )}
                                                    {isActive && (
                                                        <span className="flex items-center gap-0.5 text-[9px] font-bold opacity-60 uppercase tracking-wider">
                                                            Enter <CornerDownLeft size={10} />
                                                        </span>
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </>
                            )}
                        </div>

                        {/* Footer Hints */}
                        <div className="px-4 py-2 bg-gray-50 dark:bg-[#0c0c0c] border-t border-[#002a20]/5 dark:border-white/5 flex items-center gap-4 text-[10px] text-gray-400 dark:text-gray-500 font-medium">
                            <div className="flex items-center gap-1">
                                <span className="px-1 py-0.5 bg-white dark:bg-neutral-800 border dark:border-neutral-700 rounded shadow-sm">↑↓</span> Move
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="px-1 py-0.5 bg-white dark:bg-neutral-800 border dark:border-neutral-700 rounded shadow-sm">Enter</span> Select
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="px-1.5 py-0.5 bg-white dark:bg-neutral-800 border dark:border-neutral-700 rounded shadow-sm">⌘ K</span> Open / Close
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
