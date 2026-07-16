import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    CheckCircle2,
    Target,
    BarChart2,
    Users,
    Zap,
    Shield,
    Globe,
    ChevronDown,
    ChevronUp,
    Menu,
    X,
    GitCommit,
    GitBranch,
    Timer,
    Sparkles,
    Flame,
    Trophy,
    Terminal,
    Search,
    Sun,
    Moon,
    Monitor
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

const LandingPage = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeFaq, setActiveFaq] = useState(null);
    const [scrolled, setScrolled] = useState(false);
    const { theme, setTheme, isDark } = useTheme();

    // Mock interactive habits simulator states
    const [mockHabits, setMockHabits] = useState([
        { id: 1, title: 'Write 100 lines of code', completed: false, category: 'Work', count: 0, color: 'text-emerald-500 bg-emerald-500/10' },
        { id: 2, title: 'Gym workout session', completed: false, category: 'Health', count: 0, color: 'text-orange-500 bg-orange-500/10' },
        { id: 3, title: 'Read 10 pages of book', completed: false, category: 'Mind', count: 0, color: 'text-blue-500 bg-blue-500/10' },
    ]);
    const mockDailyCount = mockHabits.length;
    const mockCompletedCount = mockHabits.filter(h => h.completed).length;
    const mockCompletionRate = mockDailyCount > 0 ? Math.round((mockCompletedCount / mockDailyCount) * 100) : 0;

    // Interactive Drawing Sandbox Grid (Level: 0 to 4)
    const [sandboxGrid, setSandboxGrid] = useState(() => 
        Array.from({ length: 84 }, (_, idx) => ({
            id: idx,
            count: Math.max(0, Math.floor(Math.sin(idx * 0.4) * 2 + 1))
        }))
    );

    // Focus Timer mockup ticking state
    const [focusSeconds, setFocusSeconds] = useState(1500); // 25 mins
    const [focusRunning, setFocusRunning] = useState(false);

    // Command palette simulator states
    const [cmdOpen, setCmdOpen] = useState(false);
    const [cmdSearch, setCmdSearch] = useState('');
    const [cmdSelectedIndex, setCmdSelectedIndex] = useState(0);
    const cmdInputRef = useRef(null);

    // Ticking focus timer effect
    useEffect(() => {
        let interval = null;
        if (focusRunning) {
            interval = setInterval(() => {
                setFocusSeconds(prev => (prev > 0 ? prev - 1 : 1500));
            }, 1000);
        } else {
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [focusRunning]);

    // Format timer
    const formatTime = (sec) => {
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = (sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    // Toggle FAQ
    const toggleFaq = (index) => {
        setActiveFaq(activeFaq === index ? null : index);
    };

    // Scroll effect
    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Mock commands items
    const mockCmdItems = [
        { label: 'Check In: Code habit', icon: CheckCircle2 },
        { label: 'Start Focus Mode', icon: Timer },
        { label: 'Toggle Dark / Light Theme', icon: Sun },
        { label: 'View Monthly Wrapped', icon: Sparkles },
        { label: 'Go to Dashboard', icon: Target },
    ].filter(item => item.label.toLowerCase().includes(cmdSearch.toLowerCase()));

    // Reset index when search text or modal changes
    useEffect(() => {
        setCmdSelectedIndex(0);
    }, [cmdSearch, cmdOpen]);

    // Handle command execute
    const handleCommandAction = (label) => {
        if (label === 'Toggle Dark / Light Theme') {
            setTheme(isDark ? 'light' : 'dark');
            confetti({
                particleCount: 40,
                spread: 50,
                origin: { y: 0.6 }
            });
        } else if (label === 'Start Focus Mode') {
            setFocusRunning(true);
            const focusSection = document.getElementById('demo');
            if (focusSection) {
                focusSection.scrollIntoView({ behavior: 'smooth' });
            }
        } else if (label === 'Check In: Code habit') {
            setMockHabits(prev => prev.map(h => h.id === 1 ? { ...h, completed: true } : h));
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.75 }
            });
        } else if (label === 'View Monthly Wrapped') {
            confetti({
                particleCount: 80,
                spread: 80,
                origin: { y: 0.6 }
            });
        }
        setCmdOpen(false);
    };

    // Keyboard handlers
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setCmdOpen(prev => !prev);
                return;
            }
            if (e.key === 'Escape') {
                setCmdOpen(false);
                return;
            }

            if (cmdOpen) {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setCmdSelectedIndex(prev => (prev + 1) % mockCmdItems.length);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setCmdSelectedIndex(prev => (prev - 1 + mockCmdItems.length) % mockCmdItems.length);
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (mockCmdItems[cmdSelectedIndex]) {
                        handleCommandAction(mockCmdItems[cmdSelectedIndex].label);
                    }
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [cmdOpen, cmdSelectedIndex, mockCmdItems]);

    useEffect(() => {
        if (cmdOpen) {
            setTimeout(() => cmdInputRef.current?.focus(), 120);
        }
    }, [cmdOpen]);

    // Handle mock checkin click
    const handleMockCheckin = (id) => {
        setMockHabits(prev => prev.map(h => {
            if (h.id === id) {
                const nextCompleted = !h.completed;
                if (nextCompleted) {
                    confetti({
                        particleCount: 50,
                        spread: 60,
                        origin: { y: 0.75 }
                    });
                }
                return { ...h, completed: nextCompleted };
            }
            return h;
        }));
    };

    // Sandbox cell click level cycle
    const handleCellClick = (id) => {
        setSandboxGrid(prev => prev.map(c => {
            if (c.id === id) {
                const nextCount = (c.count + 1) % 5;
                if (nextCount > 0) {
                    confetti({
                        particleCount: 8,
                        spread: 30,
                        ticks: 50,
                        colors: ['#10b981', '#34d399', '#6ee7b7']
                    });
                }
                return { ...c, count: nextCount };
            }
            return c;
        }));
    };

    // Sandbox colors
    const cellColors = {
        0: 'bg-neutral-200 dark:bg-white/[0.04] border border-black/[0.02] dark:border-white/[0.01]',
        1: 'bg-emerald-100 dark:bg-emerald-950/20 border border-emerald-500/10',
        2: 'bg-emerald-300 dark:bg-emerald-800/40 border border-emerald-500/20',
        3: 'bg-emerald-500 dark:bg-emerald-600/75 border border-emerald-400/40',
        4: 'bg-emerald-700 dark:bg-emerald-400 border border-emerald-300',
    };

    return (
        <div className={`font-sans overflow-x-hidden transition-colors duration-500 ${isDark ? 'bg-[#030303] text-neutral-200' : 'bg-[#fafafc] text-slate-800'}`}>

            {/* Navigation */}
            <nav className={`fixed top-0 w-full z-50 backdrop-blur-xl border-b transition-all duration-500 ${scrolled ? (isDark ? 'bg-black/75 border-white/10 shadow-lg shadow-black/30' : 'bg-white/75 border-black/5 shadow-sm') : (isDark ? 'bg-transparent border-transparent' : 'bg-transparent border-transparent')}`}>
                <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
                    <Link to="/" className="flex items-center gap-3 group">
                        <motion.div 
                            whileHover={{ rotate: 12, scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 bg-emerald-500`}
                        >
                            <img src="favicon.svg" alt="" className="w-5 h-5 invert dark:invert-0" />
                        </motion.div>
                        <span className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Commit</span>
                    </Link>

                    <div className="hidden md:flex items-center gap-8 font-semibold text-xs uppercase tracking-wider text-neutral-450 dark:text-gray-400">
                        <a href="#features" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors">Features</a>
                        <a href="#demo" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors">Interactive Demo</a>
                        <a href="#solutions" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors">Profiles</a>
                        <a href="#faq" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors">FAQ</a>
                    </div>

                    <div className="hidden md:flex items-center gap-4">
                        <Link
                            to="/login"
                            className={`px-4.5 py-2 text-xs uppercase font-bold tracking-wider transition-all duration-300 hover:text-emerald-500 ${isDark ? 'text-gray-300' : 'text-slate-700'}`}
                        >
                            Log in
                        </Link>
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Link
                                to="/signup"
                                className={`px-5 py-2.5 text-xs uppercase tracking-wider font-bold rounded-xl transition-all duration-300 shadow-md flex items-center ${isDark ? 'bg-white text-black hover:bg-neutral-100 shadow-white/5' : 'bg-emerald-950 text-white hover:bg-emerald-900 shadow-emerald-900/10'}`}
                            >
                                Get Started
                            </Link>
                        </motion.div>
                    </div>

                    <button className="md:hidden p-2 rounded-lg hover:bg-white/10 transition-colors" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                        {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                {/* Mobile Menu */}
                {mobileMenuOpen && (
                    <div className={`md:hidden absolute top-20 left-0 w-full border-b p-6 flex flex-col gap-4 backdrop-blur-2xl ${isDark ? 'bg-black/95 border-white/10' : 'bg-white/95 border-black/5 shadow-lg'}`}>
                        <a href="#features" className="text-sm font-semibold uppercase tracking-wider p-2 rounded-lg opacity-85 hover:opacity-100 transition-all" onClick={() => setMobileMenuOpen(false)}>Features</a>
                        <a href="#demo" className="text-sm font-semibold uppercase tracking-wider p-2 rounded-lg opacity-85 hover:opacity-100 transition-all" onClick={() => setMobileMenuOpen(false)}>Interactive Demo</a>
                        <a href="#solutions" className="text-sm font-semibold uppercase tracking-wider p-2 rounded-lg opacity-85 hover:opacity-100 transition-all" onClick={() => setMobileMenuOpen(false)}>Profiles</a>
                        <a href="#faq" className="text-sm font-semibold uppercase tracking-wider p-2 rounded-lg opacity-85 hover:opacity-100 transition-all" onClick={() => setMobileMenuOpen(false)}>FAQ</a>
                        <div className={`border-t my-2 pt-4 flex flex-col gap-3 ${isDark ? 'border-white/10' : 'border-black/5'}`}>
                            <Link to="/login" className={`text-center py-3 border rounded-xl font-bold uppercase tracking-wider text-xs ${isDark ? 'border-white/20 text-white' : 'border-black/20 text-slate-800'}`}>Log in</Link>
                            <Link to="/signup" className={`text-center py-3 rounded-xl font-bold uppercase tracking-wider text-xs ${isDark ? 'bg-white text-black' : 'bg-emerald-950 text-white'}`}>Get Started</Link>
                        </div>
                    </div>
                )}
            </nav>

            {/* Hero Section */}
            <section className="pt-36 pb-20 px-6 min-h-[92vh] flex items-center relative overflow-hidden">
                {/* Glowing ambient background orbs */}
                <div className={`absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full filter blur-[120px] opacity-[0.06] dark:opacity-[0.08] pointer-events-none transition-colors duration-1000 ${isDark ? 'bg-emerald-400' : 'bg-emerald-500'}`} />
                <div className={`absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full filter blur-[100px] opacity-[0.04] dark:opacity-[0.05] pointer-events-none transition-colors duration-1000 ${isDark ? 'bg-purple-400' : 'bg-purple-500'}`} />

                <div className="max-w-7xl mx-auto grid md:grid-cols-12 gap-12 lg:gap-16 items-center w-full relative z-10">
                    
                    {/* Left Column Text details */}
                    <div className="md:col-span-6 space-y-8">
                        <motion.div 
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${isDark ? 'border-white/10 bg-white/[0.02] text-emerald-400' : 'border-black/5 bg-black/[0.02] text-emerald-600'}`}
                        >
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            The Git Commit log for your life
                        </motion.div>
                        
                        <motion.h1 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className={`text-4xl md:text-6xl lg:text-[70px] font-black leading-[1.05] tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}
                        >
                            Commit to your <br />
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 dark:from-emerald-300 dark:to-emerald-400">consistency.</span>
                        </motion.h1>
                        
                        <motion.p 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                            className={`text-lg max-w-lg leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}
                        >
                            Engineering a data-driven way to build daily habits. Push check-ins to your lifetime dashboard, earn streaks, and review your stories.
                        </motion.p>
                        
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.3 }}
                            className="flex flex-col sm:flex-row gap-4 pt-2"
                        >
                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                <Link to="/signup" className={`group px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider transition-all duration-300 hover:shadow-xl flex items-center justify-center gap-2 active:scale-[0.98] ${isDark ? 'bg-white text-black shadow-white/5 hover:bg-neutral-100' : 'bg-emerald-950 text-white shadow-emerald-950/10 hover:bg-emerald-900'}`}>
                                    Create Account <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                                </Link>
                            </motion.div>
                            <motion.a 
                                href="#demo"
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className={`px-8 py-4 bg-transparent border rounded-2xl font-bold text-sm uppercase tracking-wider transition-all duration-300 flex items-center justify-center ${isDark ? 'border-white/10 hover:bg-white/5 text-white' : 'border-black/10 hover:bg-black/5 text-slate-800'}`}
                            >
                                Play Sandbox Demo
                            </motion.a>
                        </motion.div>

                        {/* Tip key trigger */}
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.5, delay: 0.4 }}
                            className="flex items-center gap-2 text-xs text-neutral-450 dark:text-neutral-500"
                        >
                            <span className={`px-1.5 py-0.5 rounded font-mono border text-[10px] ${isDark ? 'border-white/10 bg-white/5' : 'border-black/10 bg-black/5'}`}>⌘ + K</span>
                            <span>Press to open command list. Navigate with ↑↓ keys.</span>
                        </motion.div>
                    </div>

                    {/* Right Column Interactive Habits Simulator */}
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="md:col-span-6 flex justify-center items-center relative min-h-[460px]"
                    >
                        <div className={`relative w-full max-w-[420px] rounded-[32px] border p-6 shadow-2xl transition-all duration-500 ${isDark ? 'bg-[#09090b]/80 border-white/[0.06] shadow-black/50' : 'bg-white border-black/[0.05] shadow-slate-200'}`}>
                            
                            {/* Simulator header */}
                            <div className="flex items-center justify-between border-b pb-4 mb-5 border-black/[0.04] dark:border-white/[0.04]">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                                        <CheckCircle2 size={16} className="text-emerald-500" />
                                    </div>
                                    <div>
                                        <h4 className={`font-bold text-sm leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Consistency Engine</h4>
                                        <p className="text-[10px] text-gray-400 mt-0.5">Click rows to check off and log checks</p>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-500">Live Simulator</span>
                                </div>
                            </div>

                            {/* Habits checklist */}
                            <div className="space-y-3 mb-6">
                                {mockHabits.map((habit) => (
                                    <motion.div 
                                        key={habit.id}
                                        onClick={() => handleMockCheckin(habit.id)}
                                        whileHover={{ scale: 1.015 }}
                                        whileTap={{ scale: 0.985 }}
                                        className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer select-none transition-all duration-350 ${
                                            habit.completed 
                                                ? 'bg-emerald-500/10 border-emerald-500/30' 
                                                : (isDark ? 'bg-[#111115]/50 border-white/[0.04] hover:bg-[#111115]/80 hover:border-white/10' : 'bg-neutral-50 border-black/[0.03] hover:bg-neutral-100 hover:border-black/5')
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <motion.div 
                                                animate={{ scale: habit.completed ? [1, 1.2, 1] : 1 }}
                                                className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                                                    habit.completed 
                                                        ? 'bg-emerald-50 border-emerald-500 text-emerald-600 dark:bg-emerald-500 dark:text-white' 
                                                        : (isDark ? 'border-white/20' : 'border-black/20')
                                                }`}
                                            >
                                                {habit.completed && <CheckCircle2 size={12} className="stroke-[3]" />}
                                            </motion.div>
                                            <span className={`text-xs font-semibold truncate ${habit.completed ? (isDark ? 'text-emerald-400' : 'text-emerald-700') : (isDark ? 'text-gray-300' : 'text-slate-800')}`}>
                                                {habit.title}
                                            </span>
                                        </div>
                                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${habit.color}`}>
                                            {habit.category}
                                        </span>
                                    </motion.div>
                                ))}
                            </div>

                            {/* Radial/Bar progress preview */}
                            <div className={`rounded-2xl p-4 flex items-center gap-4 transition-colors ${isDark ? 'bg-[#111115]/50' : 'bg-neutral-50'}`}>
                                <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                                    <svg className="-rotate-90 w-full h-full" viewBox="0 0 60 60">
                                        <circle cx="30" cy="30" r="24" stroke="rgba(16, 185, 129, 0.05)" strokeWidth="5" fill="none" className="dark:stroke-white/[0.05]" />
                                        <circle 
                                            cx="30" 
                                            cy="30" 
                                            r="24" 
                                            stroke="#10b981" 
                                            strokeWidth="5" 
                                            fill="none" 
                                            strokeLinecap="round" 
                                            strokeDasharray={2 * Math.PI * 24} 
                                            strokeDashoffset={2 * Math.PI * 24 - (mockCompletionRate / 100) * (2 * Math.PI * 24)}
                                            className="transition-all duration-700 ease-out"
                                        />
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-[10px] font-bold">
                                        <motion.span key={mockCompletedCount} initial={{ scale: 0.7 }} animate={{ scale: 1 }}>
                                            {mockCompletedCount}
                                        </motion.span>
                                        <span className="text-[7px] text-neutral-400 dark:text-neutral-500 leading-none">/ 3</span>
                                    </div>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-gray-500">Progress metrics</span>
                                        <span className="text-[10px] font-bold text-emerald-500">{mockCompletionRate}%</span>
                                    </div>
                                    <p className={`text-[11px] font-semibold leading-tight ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>
                                        {mockCompletedCount === 3 ? 'Grid block updated! ⚡' : mockCompletedCount > 0 ? 'Check-ins logged!' : 'No entries checked today'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Floating elements */}
                        <motion.div 
                            animate={{ y: [0, -6, 0] }}
                            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                            className={`absolute top-0 -left-6 bg-white dark:bg-[#09090b] rounded-2xl shadow-xl border p-4 transform rotate-[-4deg] hidden sm:block ${isDark ? 'border-white/[0.06] text-white' : 'border-black/[0.05] text-slate-800'}`}
                        >
                            <div className="flex items-center gap-2">
                                <span className="text-orange-500">🔥</span>
                                <span className="text-xs font-bold font-mono">Current streak: 12d</span>
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            </section>

            {/* Interactive Drawing Sandbox Section */}
            <section className={`py-24 border-t border-b ${isDark ? 'bg-[#060608] border-white/5' : 'bg-white border-black/5'}`} id="demo">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="max-w-3xl mx-auto text-center mb-12">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-500 px-3 py-1 bg-emerald-500/10 rounded-full">Interactive Sandbox</span>
                        <h2 className={`text-3xl md:text-5xl font-black mt-4 tracking-tight leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            Draw your own consistency.
                        </h2>
                        <p className={`text-base mt-3 max-w-xl mx-auto ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                            Experience the tactile satisfaction of a completed grid. Click cells below to cycle contribution intensities (0 to 4) and draw your streak map!
                        </p>
                    </div>

                    <div className="flex flex-col items-center">
                        {/* Grid sandbox wrapper */}
                        <div className={`p-6 rounded-[28px] border max-w-full overflow-x-auto hide-scrollbar select-none ${isDark ? 'bg-[#09090b] border-white/[0.05]' : 'bg-neutral-50 border-black/[0.05]'}`}>
                            <div className="flex gap-[5px] min-w-max">
                                {Array.from({ length: 12 }).map((_, colIdx) => (
                                    <div key={colIdx} className="flex flex-col gap-[5px]">
                                        {Array.from({ length: 7 }).map((_, rowIdx) => {
                                            const cellId = colIdx * 7 + rowIdx;
                                            const cell = sandboxGrid.find(c => c.id === cellId) || { count: 0 };
                                            return (
                                                <motion.button
                                                    key={rowIdx}
                                                    onClick={() => handleCellClick(cellId)}
                                                    whileHover={{ scale: 1.15 }}
                                                    whileTap={{ scale: 0.85 }}
                                                    className={`w-[18px] h-[18px] rounded-md transition-colors duration-150 ${cellColors[cell.count]} cursor-pointer`}
                                                    title={`Cell ${cellId + 1}: Level ${cell.count}`}
                                                />
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                            
                            {/* Legend labels */}
                            <div className="flex justify-between items-center mt-6 pt-4 border-t border-black/[0.03] dark:border-white/[0.03] text-xs text-neutral-400 font-semibold select-none">
                                <span>12 Weeks (Click cells to check in!)</span>
                                <div className="flex items-center gap-1.5">
                                    <span>Less</span>
                                    <div className="flex gap-1">
                                        {[0, 1, 2, 3, 4].map(lvl => (
                                            <div key={lvl} className={`w-3.5 h-3.5 rounded-sm ${cellColors[lvl]}`} />
                                        ))}
                                    </div>
                                    <span>More</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Bento Features Section */}
            <section className="py-24 px-6 relative" id="features">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-500">Built for execution</span>
                        <h2 className={`text-4xl md:text-5xl font-black mt-4 tracking-tight leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            Packed with modern developer workflows.
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        
                        {/* Box 1: Focus Mode */}
                        <motion.div 
                            whileHover={{ y: -4 }}
                            transition={{ duration: 0.2 }}
                            className={`md:col-span-8 rounded-[32px] border p-8 md:p-10 relative overflow-hidden flex flex-col justify-between min-h-[360px] group transition-all duration-300 ${
                                isDark ? 'bg-[#09090b] border-white/[0.05] hover:border-emerald-500/30 shadow-2xl shadow-black/20' : 'bg-white border-black/[0.05] hover:border-emerald-500/20 shadow-sm'
                            }`}
                        >
                            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/[0.02] blur-[100px] rounded-full pointer-events-none" />
                            <div className="max-w-md relative z-10">
                                <div className="h-10 w-10 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-6">
                                    <Timer size={18} className="text-emerald-500" />
                                </div>
                                <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Distraction-free Focus Mode</h3>
                                <p className={`text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    Activate your session with a clean radial countdown progress ring. Choose from cozy ambient audio streams (Lo-fi beats, rain forest, quiet cafe) to lock in your focus.
                                </p>
                            </div>
                            
                            {/* Live Timer Widget Simulation */}
                            <div className="mt-8 relative z-10 flex flex-wrap items-center gap-6">
                                <div className={`px-6 py-4 rounded-2xl border flex items-center gap-4 ${isDark ? 'bg-[#111115]/50 border-white/[0.04]' : 'bg-neutral-50 border-black/[0.04]'}`}>
                                    <div className="text-2xl font-bold font-mono tracking-tight text-emerald-500">
                                        {formatTime(focusSeconds)}
                                    </div>
                                    <motion.button 
                                        onClick={() => setFocusRunning(!focusRunning)}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.97 }}
                                        className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                            focusRunning 
                                                ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' 
                                                : 'bg-emerald-500 text-white hover:bg-emerald-600'
                                        }`}
                                    >
                                        {focusRunning ? 'Pause' : 'Start'}
                                    </motion.button>
                                </div>
                                <span className="text-xs text-neutral-450 dark:text-neutral-500">← Click start to test the live countdown timer!</span>
                            </div>
                        </motion.div>

                        {/* Box 2: Command Palette Preview */}
                        <motion.div 
                            whileHover={{ y: -4 }}
                            transition={{ duration: 0.2 }}
                            className={`md:col-span-4 rounded-[32px] border p-8 md:p-10 relative overflow-hidden flex flex-col justify-between min-h-[360px] group transition-all duration-300 ${
                                isDark ? 'bg-[#09090b] border-white/[0.05] hover:border-emerald-500/30 shadow-2xl shadow-black/20' : 'bg-white border-black/[0.05] hover:border-emerald-500/20 shadow-sm'
                            }`}
                        >
                            <div>
                                <div className="h-10 w-10 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6">
                                    <Search size={18} className="text-blue-500" />
                                </div>
                                <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Command Palette</h3>
                                <p className={`text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    Hit <span className="font-mono bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 px-1 py-0.5 rounded text-xs">⌘K</span> to trigger actions instantly. Search habits and log checks via shortcuts.
                                </p>
                            </div>
                            
                            <motion.button 
                                onClick={() => setCmdOpen(true)}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className={`w-full py-3.5 rounded-2xl border text-xs font-bold uppercase tracking-wider text-center mt-6 transition-all cursor-pointer ${
                                    isDark ? 'bg-white/5 border-white/[0.06] text-white hover:bg-white/10' : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                                }`}
                            >
                                Try Command Palette
                            </motion.button>
                        </motion.div>

                        {/* Box 3: Monthly Wrapped */}
                        <motion.div 
                            whileHover={{ y: -4 }}
                            transition={{ duration: 0.2 }}
                            className={`md:col-span-4 rounded-[32px] border p-8 md:p-10 relative overflow-hidden flex flex-col justify-between min-h-[360px] group transition-all duration-300 ${
                                isDark ? 'bg-[#09090b] border-white/[0.05] hover:border-emerald-500/30 shadow-2xl shadow-black/20' : 'bg-white border-black/[0.05] hover:border-emerald-500/20 shadow-sm'
                            }`}
                        >
                            <div>
                                <div className="h-10 w-10 bg-purple-500/10 rounded-xl flex items-center justify-center mb-6">
                                    <Sparkles size={18} className="text-purple-500" />
                                </div>
                                <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Monthly Wrapped</h3>
                                <p className={`text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    Unlock a dynamic summary of your milestones at the end of each month. Review MVP habits, power hours, and share public links with friends.
                                </p>
                            </div>
                            <div className="flex gap-2.5 mt-6">
                                <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-ping" />
                                <span className="text-xs text-purple-400 font-bold uppercase tracking-wider">Auto-generates every month</span>
                            </div>
                        </motion.div>

                        {/* Box 4: Public Profiles & Milestones */}
                        <motion.div 
                            whileHover={{ y: -4 }}
                            transition={{ duration: 0.2 }}
                            className={`md:col-span-8 rounded-[32px] border p-8 md:p-10 relative overflow-hidden flex flex-col justify-between min-h-[360px] group transition-all duration-300 ${
                                isDark ? 'bg-[#09090b] border-white/[0.05] hover:border-emerald-500/30 shadow-2xl shadow-black/20' : 'bg-white border-black/[0.05] hover:border-emerald-500/20 shadow-sm'
                            }`}
                        >
                            <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/[0.01] blur-[100px] rounded-full pointer-events-none" />
                            <div className="max-w-md relative z-10">
                                <div className="h-10 w-10 bg-yellow-500/10 rounded-xl flex items-center justify-center mb-6">
                                    <Trophy size={18} className="text-yellow-500 animate-pulse" />
                                </div>
                                <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Milestones & Shareable Handles</h3>
                                <p className={`text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    Claim your personal custom handle (e.g. `/u/ansh`) and share your public consistency grid. Unlock milestone trophies like "Early Bird", "MVP Habit", and "Streak Master" to celebrate discipline.
                                </p>
                            </div>
                            
                            <div className="flex flex-wrap gap-2.5 mt-8 relative z-10">
                                <span className="px-3 py-1 bg-yellow-500/10 text-yellow-500 rounded-full text-[10px] font-bold uppercase tracking-wider border border-yellow-500/10">🏆 MVP Habit</span>
                                <span className="px-3 py-1 bg-purple-500/10 text-purple-500 rounded-full text-[10px] font-bold uppercase tracking-wider border border-purple-500/10">✨ Early Bird</span>
                                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-500/10">🔥 Streak Master</span>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Profile Plans Section */}
            <section className={`py-24 overflow-hidden relative ${isDark ? 'bg-[#060608]' : 'bg-white'}`} id="solutions">
                <div className="max-w-7xl mx-auto px-6 relative z-10">
                    <div className="max-w-3xl mb-16 relative">
                        <p className="text-emerald-500 font-bold tracking-wide uppercase text-xs mb-3">Claim your space</p>
                        <h2 className={`text-4xl md:text-5xl font-black mb-6 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            Tailored for personal accountability.
                        </h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8">
                        {/* Card 1: Free tracking */}
                        <motion.div 
                            whileHover={{ y: -4 }}
                            transition={{ duration: 0.2 }}
                            className={`rounded-[2.5rem] p-8 md:p-12 border ${
                                isDark ? 'bg-[#09090b] border-white/[0.05] hover:border-emerald-500/20 shadow-2xl shadow-black/30' : 'bg-[#fffcf7] border-black/[0.05] hover:border-emerald-500/20 shadow-sm'
                            }`}
                        >
                            <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-8">
                                <Users size={28} className="text-emerald-500" />
                            </div>
                            <h3 className={`text-2xl font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Private Personal Space</h3>
                            <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-6">Free Forever</p>

                            <p className={`text-base mb-8 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                Manage habits privately. Visualize checks using contribution maps, enter distraction-free focus modes, and log daily milestones completely private by default.
                            </p>

                            <div className="grid grid-cols-2 gap-4 text-xs font-semibold mb-8 text-neutral-450">
                                {['Global Shortcuts', 'Daily Analytics', 'Ambient Focus', 'Theme Sync'].map(f => (
                                    <div key={f} className="flex items-center gap-2">
                                        <div className="w-1 h-1 rounded-full bg-emerald-500" /> {f}
                                    </div>
                                ))}
                            </div>

                            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                                <Link to="/signup" className={`w-full py-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${
                                    isDark ? 'bg-white text-black hover:bg-neutral-100' : 'bg-emerald-950 text-white hover:bg-emerald-900'
                                }`}>
                                    Start Habit Logs <ArrowRight size={14} />
                                </Link>
                            </motion.div>
                        </motion.div>

                        {/* Card 2: Public profiles */}
                        <motion.div 
                            whileHover={{ y: -4 }}
                            transition={{ duration: 0.2 }}
                            className={`rounded-[2.5rem] p-8 md:p-12 border ${
                                isDark ? 'bg-[#09090b] border-white/[0.05] hover:border-orange-500/20 shadow-2xl shadow-black/30' : 'bg-[#fffbf6] border-black/[0.05] hover:border-orange-500/20 shadow-sm'
                            }`}
                        >
                            <div className="w-16 h-16 bg-orange-500/10 rounded-2xl flex items-center justify-center mb-8">
                                <Globe size={28} className="text-orange-500" />
                            </div>
                            <h3 className={`text-2xl font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Public Accountability</h3>
                            <p className="text-[10px] font-bold text-orange-500 uppercase tracking-widest mb-6">Social Proof</p>

                            <p className={`text-base mb-8 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                Showcase consistency to the world. Share your public profile link as a testament to your discipline, complete with milestone trophies and streak scores.
                            </p>

                            <div className="grid grid-cols-2 gap-4 text-xs font-semibold mb-8 text-neutral-450">
                                {['Shareable Handle', 'Confetti triggers', 'Milestone Badges', 'Wrapped Links'].map(f => (
                                    <div key={f} className="flex items-center gap-2">
                                        <div className="w-1 h-1 rounded-full bg-orange-500" /> {f}
                                    </div>
                                ))}
                            </div>

                            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                                <Link to="/signup" className={`w-full py-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${
                                    isDark ? 'border border-orange-500/20 text-orange-400 hover:bg-orange-500/10' : 'border border-orange-500/30 text-orange-700 hover:bg-orange-500/5'
                                }`}>
                                    Claim Username Handle <ArrowRight size={14} />
                                </Link>
                            </motion.div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* FAQ Accordion Section */}
            <section className="py-24 relative" id="faq">
                <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-12 lg:gap-16">
                    <div className="md:col-span-4 space-y-6">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-500">FAQ</span>
                        <h2 className={`text-4xl font-black leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Common <br />questions</h2>
                        <p className={`text-sm ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                            Find quick answers to frequently asked questions about logging habits and claim your account.
                        </p>
                        <div className="pt-4">
                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                <Link to="/signup" className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center w-fit ${
                                    isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-emerald-950 text-white hover:bg-emerald-900'
                                }`}>Get Started Now</Link>
                            </motion.div>
                        </div>
                    </div>

                    <div className="md:col-span-8 space-y-3">
                        {[
                            { q: "What does Commit do?", a: "Commit helps you log habits and visualize consistency using contribution graphs, similar to GitHub charts. It tracks streaks, active days, focus mode sessions, and generates monthly wrapped stories." },
                            { q: "Is Commit free?", a: "Yes. Core tracking features, dashboard, focus mode, and monthly wrapped summaries are completely free for individuals. Self-improvement shouldn't have a paywall." },
                            { q: "How does the monthly wrapped work?", a: "At the end of each month, the app compiles metrics like MVP habits, consistency scores, and active logs. If watched, the prompt hides from the dashboard, but remains rewatchable from your Profile menu." },
                            { q: "Can I share my stats?", a: "Yes. You can copy a public share link to your monthly wrapped, or share your public profile page displaying milestone achievements and contribution grids." },
                            { q: "Do I need to be a developer?", a: "Not at all. While the aesthetic is inspired by developer git commit workflows, the UI is simple, clean, and welcoming for everyone." }
                        ].map((item, i) => (
                            <div
                                key={i}
                                className={`rounded-2xl border transition-all duration-300 ${
                                    activeFaq === i 
                                        ? (isDark ? 'bg-[#09090b] border-emerald-500/20' : 'bg-[#fffcf8] border-black/10') 
                                        : (isDark ? 'bg-[#09090b]/40 border-white/[0.04] hover:border-white/10' : 'bg-white border-black/[0.03] hover:border-black/10')
                                }`}
                            >
                                <button
                                    onClick={() => toggleFaq(i)}
                                    className="w-full text-left p-6 flex justify-between items-center group cursor-pointer"
                                >
                                    <span className={`font-bold text-base transition-colors duration-250 ${isDark ? 'text-gray-200 group-hover:text-emerald-400' : 'text-slate-800 group-hover:text-emerald-700'}`}>{item.q}</span>
                                    <span className={activeFaq === i ? 'text-emerald-500' : 'text-gray-400'}>
                                        {activeFaq === i ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </span>
                                </button>
                                <AnimatePresence initial={false}>
                                    {activeFaq === i && (
                                        <motion.div 
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.25 }}
                                            className="overflow-hidden"
                                        >
                                            <div className={`px-6 pb-6 text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                                {item.a}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer CTA */}
            <section className="py-28 text-center relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-80 h-80 rounded-full filter blur-[120px] opacity-[0.03] pointer-events-none ${isDark ? 'bg-emerald-400' : 'bg-emerald-500'}`} />
                <div className={`absolute bottom-0 right-0 w-80 h-80 rounded-full filter blur-[120px] opacity-[0.03] pointer-events-none ${isDark ? 'bg-purple-400' : 'bg-purple-500'}`} />

                <div className="max-w-4xl mx-auto px-6 space-y-8 relative z-10">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-500">Start today</span>
                    <h2 className={`text-4xl md:text-7xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Grow your streak.
                    </h2>
                    <p className={`text-base max-w-xl mx-auto leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                        Join habit builders discovering how effortless consistency can be with the right tools. Begin logging commits today.
                    </p>
                    <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Link to="/signup" className={`px-8 py-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-xl flex items-center justify-center ${
                                isDark ? 'bg-white text-black hover:bg-neutral-100 shadow-white/5' : 'bg-emerald-950 text-white hover:bg-emerald-900 shadow-emerald-900/10'
                            }`}>
                                Claim Your Graph Handle
                            </Link>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Main Footer */}
            <footer className={`relative py-16 border-t ${isDark ? 'bg-[#030303] border-white/5 text-neutral-400' : 'bg-white border-black/5 text-slate-500'}`}>
                
                {/* Theme Selector */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
                    <div className={`flex items-center gap-1 p-1 rounded-full shadow-2xl border ${isDark ? 'bg-[#09090b] border-white/10' : 'bg-white border-black/5'}`}>
                        <button
                            onClick={() => setTheme('light')}
                            className={`p-2 rounded-full transition-all cursor-pointer ${theme === 'light' ? (isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-500/10 text-emerald-700 shadow-sm') : 'text-gray-400 hover:text-gray-650'}`}
                            title="Light mode"
                        >
                            <Sun size={14} strokeWidth={2.5} />
                        </button>
                        <button
                            onClick={() => setTheme('dark')}
                            className={`p-2 rounded-full transition-all cursor-pointer ${theme === 'dark' ? (isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-500/10 text-emerald-700 shadow-sm') : 'text-gray-400 hover:text-gray-650'}`}
                            title="Dark mode"
                        >
                            <Moon size={14} strokeWidth={2.5} />
                        </button>
                        <button
                            onClick={() => setTheme('system')}
                            className={`p-2 rounded-full transition-all cursor-pointer ${theme === 'system' ? (isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-500/10 text-emerald-700 shadow-sm') : 'text-gray-400 hover:text-gray-650'}`}
                            title="System preference"
                        >
                            <Monitor size={14} strokeWidth={2.5} />
                        </button>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-5 gap-12">
                    <div className="col-span-2 space-y-6">
                        <Link to="/" className="flex items-center gap-3 group">
                            <div className="w-8 h-8 bg-emerald-500 rounded-xl flex items-center justify-center">
                                <img src="favicon.svg" alt="Commit" className="w-5 h-5 invert dark:invert-0" />
                            </div>
                            <span className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Commit</span>
                        </Link>
                        <p className="text-xs max-w-sm leading-relaxed text-neutral-455 dark:text-neutral-500 font-semibold select-none">
                            Engineering beautiful, data-driven frameworks for personal growth. Simplify habits, build streaks, and visualize discipline.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <h4 className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-white' : 'text-slate-900'}`}>Product</h4>
                        <ul className="space-y-2 text-xs">
                            {['Features', 'Focus Mode', 'Wrapped Stats', 'Shortcuts'].map(item => (
                                <li key={item}><Link to="#" className="hover:text-emerald-500 transition-colors inline-block">{item}</Link></li>
                            ))}
                        </ul>
                    </div>

                    <div className="space-y-4">
                        <h4 className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-white' : 'text-slate-900'}`}>Resources</h4>
                        <ul className="space-y-2 text-xs">
                            {['Documentation', 'Handles Directory', 'Community', 'Security'].map(item => (
                                <li key={item}><Link to="#" className="hover:text-emerald-500 transition-colors inline-block">{item}</Link></li>
                            ))}
                        </ul>
                    </div>

                    <div className="space-y-4">
                        <h4 className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-white' : 'text-slate-900'}`}>Company</h4>
                        <ul className="space-y-2 text-xs">
                            {['About', 'Privacy Policy', 'Terms of Service', 'Contact Support'].map(item => (
                                <li key={item}><Link to="#" className="hover:text-emerald-500 transition-colors inline-block">{item}</Link></li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-6 mt-16 pt-8 border-t border-black/[0.04] dark:border-white/[0.04] flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] text-neutral-400 dark:text-neutral-500 font-semibold select-none">
                    <p>&copy; 2026 Commit. All rights reserved.</p>
                    <div className="flex gap-6">
                        <Link to="#" className="hover:text-emerald-500 transition-colors">Privacy</Link>
                        <Link to="#" className="hover:text-emerald-500 transition-colors">Terms</Link>
                        <Link to="#" className="hover:text-emerald-500 transition-colors">Cookies</Link>
                    </div>
                </div>
            </footer>

            {/* CMD+K Preview Modal Overlay */}
            <AnimatePresence>
                {cmdOpen && (
                    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[18vh] px-4">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-neutral-900/10 dark:bg-black/80 backdrop-blur-sm transition-opacity duration-200"
                            onClick={() => setCmdOpen(false)}
                        />
                        <motion.div 
                            initial={{ opacity: 0, y: -16, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -12, scale: 0.98 }}
                            transition={{ type: "spring", duration: 0.3 }}
                            className={`relative w-full max-w-lg border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[45vh] ${
                                isDark ? 'bg-[#09090b] border-white/10 text-white' : 'bg-white border-black/5 text-slate-800'
                            }`}
                        >
                            <div className="flex items-center gap-3 px-5 border-b border-black/[0.04] dark:border-white/[0.04] h-[68px]">
                                <Search className="text-neutral-400 shrink-0" size={20} />
                                <input
                                    ref={cmdInputRef}
                                    type="text"
                                    value={cmdSearch}
                                    onChange={(e) => setCmdSearch(e.target.value)}
                                    placeholder="Type to search mock commands..."
                                    className="w-full bg-transparent focus:outline-none placeholder-neutral-500 text-sm font-semibold border-none ring-0"
                                />
                                <div className="bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider text-gray-400">
                                    ESC
                                </div>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
                                {mockCmdItems.length === 0 ? (
                                    <div className="py-8 text-center text-xs text-neutral-450 dark:text-neutral-500 font-semibold">
                                        No mock commands found for "{cmdSearch}"
                                    </div>
                                ) : (
                                    mockCmdItems.map((item, idx) => {
                                        const Icon = item.icon;
                                        const isSelected = idx === cmdSelectedIndex;
                                        return (
                                            <div 
                                                key={idx}
                                                onClick={() => handleCommandAction(item.label)}
                                                onMouseEnter={() => setCmdSelectedIndex(idx)}
                                                className={`p-3 rounded-xl flex items-center justify-between transition-all select-none text-xs font-semibold cursor-pointer ${
                                                    isSelected 
                                                        ? (isDark ? 'bg-white/5 text-white border border-white/5' : 'bg-neutral-100 text-slate-900 border border-black/5') 
                                                        : 'text-neutral-400 border border-transparent'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <Icon size={14} className={isSelected ? "text-emerald-500" : "text-neutral-450"} />
                                                    <span>{item.label}</span>
                                                </div>
                                                {isSelected && (
                                                    <span className="text-[10px] text-gray-400 font-mono tracking-wider">ENTER ↵</span>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                            
                            <div className="p-3.5 border-t border-black/[0.04] dark:border-white/[0.04] flex gap-4 text-[10px] text-neutral-450 font-bold uppercase tracking-wider bg-black/[0.01] dark:bg-white/[0.01] select-none">
                                <span>↑↓ Navigate</span>
                                <span>Enter Select</span>
                                <span>Esc Close</span>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </div>
    );
};

export default LandingPage;
