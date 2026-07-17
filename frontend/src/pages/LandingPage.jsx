import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    CheckCircle2,
    Target,
    ChevronDown,
    ChevronUp,
    Menu,
    X,
    Timer,
    Sparkles,
    Trophy,
    Search,
    Sun,
    Moon,
    Monitor
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import confetti from 'canvas-confetti';

// ── Scroll-reveal wrapper ──
const Reveal = ({ children, className = '', delay = 0 }) => {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: '-60px' });
    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 28 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay, ease: [0.25, 0.1, 0.25, 1] }}
            className={className}
        >
            {children}
        </motion.div>
    );
};

const LandingPage = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeFaq, setActiveFaq] = useState(null);
    const [scrolled, setScrolled] = useState(false);
    const { theme, setTheme, isDark } = useTheme();

    // ── Smooth scroll handler ──
    const scrollTo = useCallback((e, id) => {
        e.preventDefault();
        const el = document.getElementById(id);
        if (!el) return;
        const navHeight = 64;
        const y = el.getBoundingClientRect().top + window.scrollY - navHeight;
        window.scrollTo({ top: y, behavior: 'smooth' });
        setMobileMenuOpen(false);
    }, []);


    // Mock interactive habits for hero
    const [mockHabits, setMockHabits] = useState([
        { id: 1, title: 'Write 100 lines of code', completed: false, tag: 'work' },
        { id: 2, title: 'Gym workout', completed: false, tag: 'health' },
        { id: 3, title: 'Read 10 pages', completed: false, tag: 'mind' },
    ]);
    const mockCompletedCount = mockHabits.filter(h => h.completed).length;

    // Focus Timer
    const [focusSeconds, setFocusSeconds] = useState(1500);
    const [focusRunning, setFocusRunning] = useState(false);

    // Command palette
    const [cmdOpen, setCmdOpen] = useState(false);
    const [cmdSearch, setCmdSearch] = useState('');
    const [cmdSelectedIndex, setCmdSelectedIndex] = useState(0);
    const cmdInputRef = useRef(null);

    // Focus timer tick
    useEffect(() => {
        let interval = null;
        if (focusRunning) {
            interval = setInterval(() => {
                setFocusSeconds(prev => (prev > 0 ? prev - 1 : 1500));
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [focusRunning]);

    const formatTime = (sec) => {
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = (sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const toggleFaq = (index) => setActiveFaq(activeFaq === index ? null : index);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Command palette items
    const mockCmdItems = [
        { label: 'Check In: Code habit', icon: CheckCircle2 },
        { label: 'Start Focus Mode', icon: Timer },
        { label: 'Toggle Theme', icon: Sun },
        { label: 'View Monthly Wrapped', icon: Sparkles },
        { label: 'Go to Dashboard', icon: Target },
    ].filter(item => item.label.toLowerCase().includes(cmdSearch.toLowerCase()));

    useEffect(() => setCmdSelectedIndex(0), [cmdSearch, cmdOpen]);

    const handleCommandAction = (label) => {
        if (label === 'Toggle Theme') setTheme(isDark ? 'light' : 'dark');
        else if (label === 'Start Focus Mode') {
            setFocusRunning(true);
            const el = document.getElementById('features');
            if (el) {
                const y = el.getBoundingClientRect().top + window.scrollY - 64;
                window.scrollTo({ top: y, behavior: 'smooth' });
            }
        } else if (label === 'Check In: Code habit') {
            setMockHabits(prev => prev.map(h => h.id === 1 ? { ...h, completed: true } : h));
        }
        setCmdOpen(false);
    };

    // ⌘K keyboard handler
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setCmdOpen(prev => !prev);
                return;
            }
            if (e.key === 'Escape') { setCmdOpen(false); return; }
            if (cmdOpen) {
                if (e.key === 'ArrowDown') { e.preventDefault(); setCmdSelectedIndex(prev => (prev + 1) % mockCmdItems.length); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdSelectedIndex(prev => (prev - 1 + mockCmdItems.length) % mockCmdItems.length); }
                else if (e.key === 'Enter') { e.preventDefault(); if (mockCmdItems[cmdSelectedIndex]) handleCommandAction(mockCmdItems[cmdSelectedIndex].label); }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [cmdOpen, cmdSelectedIndex, mockCmdItems]);

    useEffect(() => { if (cmdOpen) setTimeout(() => cmdInputRef.current?.focus(), 120); }, [cmdOpen]);

    // Habit check-in — confetti only when all 3 done
    const handleMockCheckin = (id) => {
        setMockHabits(prev => {
            const next = prev.map(h => h.id === id ? { ...h, completed: !h.completed } : h);
            if (next.every(h => h.completed)) {
                confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, colors: ['#10b981', '#34d399', '#6ee7b7', '#fbbf24', '#f59e0b'] });
            }
            return next;
        });
    };

    const tagColors = {
        work: isDark ? 'text-emerald-400' : 'text-emerald-600',
        health: isDark ? 'text-orange-400' : 'text-orange-600',
        mind: isDark ? 'text-blue-400' : 'text-blue-600',
    };

    // Contribution graph colors for the "how it works" preview
    const graphColors = [
        'bg-neutral-200 dark:bg-white/[0.04]',
        'bg-emerald-200 dark:bg-emerald-900/30',
        'bg-emerald-300 dark:bg-emerald-700/50',
        'bg-emerald-500 dark:bg-emerald-500/70',
        'bg-emerald-700 dark:bg-emerald-400',
    ];
    // Pre-built graph pattern that looks like real usage data
    const graphPattern = [
        0, 1, 0, 2, 3, 1, 0, 0, 2, 1, 3, 4, 2, 0, 1, 3, 2, 4, 4, 3, 1, 0, 2, 3, 4, 3, 2, 1,
        1, 2, 0, 3, 4, 3, 0, 2, 3, 1, 4, 4, 2, 1, 0, 1, 2, 3, 3, 1, 0, 1, 2, 3, 4, 4, 3, 2,
        0, 1, 0, 2, 3, 2, 0, 1, 3, 2, 4, 4, 3, 1, 0, 2, 1, 3, 4, 2, 0, 2, 3, 2, 4, 4, 3, 1,
        0, 1, 2, 3, 3, 2, 0,
    ];

    return (
        <div className={`overflow-x-hidden transition-colors duration-500 ${isDark ? 'bg-[#0a0a0b] text-neutral-200' : 'bg-[#fafaf9] text-slate-800'}`} style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}>

            {/* ─── Navigation ─── */}
            <nav className={`fixed top-0 w-full z-50 backdrop-blur-xl border-b transition-all duration-500 ${scrolled ? (isDark ? 'bg-[#0a0a0b]/80 border-white/8 shadow-lg shadow-black/20' : 'bg-[#fafaf9]/80 border-black/5 shadow-sm') : 'bg-transparent border-transparent'}`}>
                <div className="max-w-6xl mx-auto px-6 h-16 flex justify-between items-center">
                    <Link to="/" className="flex items-center gap-2.5 group">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-500">
                            <img src="favicon.svg" alt="" className="w-4.5 h-4.5 invert dark:invert-0" />
                        </div>
                        <span className={`text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Commit</span>
                    </Link>

                    <div className="hidden md:flex items-center gap-7 text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
                        <a href="#how-it-works" onClick={(e) => scrollTo(e, 'how-it-works')} className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors duration-200">How it works</a>
                        <a href="#features" onClick={(e) => scrollTo(e, 'features')} className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors duration-200">Features</a>
                        <a href="#faq" onClick={(e) => scrollTo(e, 'faq')} className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors duration-200">FAQ</a>
                    </div>

                    <div className="hidden md:flex items-center gap-3">
                        <Link to="/login" className={`px-4 py-2 text-[13px] font-medium transition-colors duration-200 hover:text-emerald-600 dark:hover:text-emerald-400 ${isDark ? 'text-neutral-300' : 'text-slate-600'}`}>
                            Log in
                        </Link>
                        <Link to="/signup" className={`px-4 py-2 text-[13px] font-semibold rounded-lg transition-all duration-200 ${isDark ? 'bg-white text-black hover:bg-neutral-100' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                            Get started
                        </Link>
                    </div>

                    <button className="md:hidden p-2 rounded-lg hover:bg-white/10 transition-colors" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                        {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                {/* Mobile Menu */}
                <AnimatePresence>
                    {mobileMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                            className={`md:hidden border-b overflow-hidden backdrop-blur-2xl ${isDark ? 'bg-[#0a0a0b]/95 border-white/8' : 'bg-[#fafaf9]/95 border-black/5'}`}
                        >
                            <div className="px-6 py-4 flex flex-col gap-3">
                                <a href="#how-it-works" onClick={(e) => scrollTo(e, 'how-it-works')} className="text-sm font-medium py-2 opacity-80 hover:opacity-100 transition-all">How it works</a>
                                <a href="#features" onClick={(e) => scrollTo(e, 'features')} className="text-sm font-medium py-2 opacity-80 hover:opacity-100 transition-all">Features</a>
                                <a href="#faq" onClick={(e) => scrollTo(e, 'faq')} className="text-sm font-medium py-2 opacity-80 hover:opacity-100 transition-all">FAQ</a>
                                <div className={`border-t mt-2 pt-4 flex flex-col gap-3 ${isDark ? 'border-white/8' : 'border-black/5'}`}>
                                    <Link to="/login" className={`text-center py-2.5 border rounded-lg font-medium text-sm ${isDark ? 'border-white/15 text-white' : 'border-black/15 text-slate-800'}`}>Log in</Link>
                                    <Link to="/signup" className={`text-center py-2.5 rounded-lg font-semibold text-sm ${isDark ? 'bg-white text-black' : 'bg-slate-900 text-white'}`}>Get started</Link>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </nav>

            {/* ─── Hero ─── */}
            <section className="pt-28 pb-16 md:pt-36 md:pb-24 px-6 min-h-[90vh] flex items-center relative">
                <div className="max-w-6xl mx-auto grid md:grid-cols-12 gap-12 lg:gap-20 items-center w-full relative z-10">
                    {/* Left: Copy */}
                    <div className="md:col-span-6 lg:col-span-5 space-y-6">
                        <motion.h1
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            className={`text-4xl md:text-5xl lg:text-[56px] font-extrabold leading-[1.1] tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}
                        >
                            Track habits like{' '}
                            <span className="text-emerald-500">you track code.</span>
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className={`text-base md:text-lg leading-relaxed max-w-md ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}
                        >
                            A contribution graph for your real life. Check in daily, watch your streaks grow, and get a monthly wrapped of your consistency.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                            className="flex flex-col sm:flex-row gap-3 pt-2"
                        >
                            <Link to="/signup" className={`group px-6 py-3 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${isDark ? 'bg-white text-black hover:bg-neutral-100' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                                Start tracking <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                            </Link>
                            <a href="#how-it-works" onClick={(e) => scrollTo(e, 'how-it-works')} className={`px-6 py-3 rounded-lg font-medium text-sm transition-all duration-200 flex items-center justify-center border ${isDark ? 'border-white/10 hover:bg-white/5 text-neutral-300' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}`}>
                                See how it works
                            </a>
                        </motion.div>

                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.5, delay: 0.35 }}
                            className={`text-xs pt-1 ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}
                        >
                            Press <kbd className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${isDark ? 'bg-white/5 border border-white/10' : 'bg-slate-100 border border-slate-200'}`}>⌘K</kbd> anywhere to open commands
                        </motion.p>
                    </div>

                    {/* Right: Interactive Habit Simulator */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                        className="md:col-span-6 lg:col-span-7 flex justify-center"
                    >
                        <div className={`w-full max-w-[400px] rounded-2xl border p-5 transition-all duration-300 ${isDark ? 'bg-[#111113] border-white/[0.06]' : 'bg-white border-slate-200 shadow-sm shadow-slate-100'}`}>
                            <div className={`flex items-center justify-between pb-4 mb-4 border-b ${isDark ? 'border-white/[0.05]' : 'border-slate-100'}`}>
                                <div>
                                    <h4 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>Today's habits</h4>
                                    <p className={`text-xs mt-0.5 ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                                        {mockCompletedCount === 3 ? 'All done! 🎉' : `${mockCompletedCount} of 3 checked in`}
                                    </p>
                                </div>
                                <div className={`text-xs font-medium px-2 py-1 rounded-md ${isDark ? 'bg-white/5 text-neutral-400' : 'bg-slate-50 text-slate-500'}`}>
                                    {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}    
                                </div>
                            </div>
                            <div className="space-y-2">
                                {mockHabits.map((habit) => (
                                    <motion.button
                                        key={habit.id}
                                        onClick={() => handleMockCheckin(habit.id)}
                                        whileTap={{ scale: 0.98 }}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl text-left cursor-pointer select-none transition-all duration-200 ${habit.completed
                                                ? (isDark ? 'bg-emerald-500/8 border border-emerald-500/15' : 'bg-emerald-50 border border-emerald-100')
                                                : (isDark ? 'hover:bg-white/[0.03] border border-transparent' : 'hover:bg-slate-50 border border-transparent')
                                            }`}
                                    >
                                        <div className={`h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${habit.completed ? 'bg-emerald-500 border-emerald-500' : (isDark ? 'border-neutral-600' : 'border-slate-300')
                                            }`}>
                                            {habit.completed && <CheckCircle2 size={12} className="text-white stroke-[3]" />}
                                        </div>
                                        <span className={`text-sm font-medium flex-1 transition-colors ${habit.completed
                                                ? (isDark ? 'text-emerald-400 line-through decoration-emerald-500/30' : 'text-emerald-700 line-through decoration-emerald-300')
                                                : (isDark ? 'text-neutral-200' : 'text-slate-700')
                                            }`}>
                                            {habit.title}
                                        </span>
                                        <span className={`text-[11px] font-medium ${tagColors[habit.tag]}`}>{habit.tag}</span>
                                    </motion.button>
                                ))}
                            </div>
                            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/[0.05]">
                                <div className="flex justify-between items-center mb-2">
                                    <span className={`text-xs font-medium ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>Daily progress</span>
                                    <span className={`text-xs font-semibold ${mockCompletedCount === 3 ? 'text-emerald-500' : (isDark ? 'text-neutral-400' : 'text-slate-500')}`}>
                                        {Math.round((mockCompletedCount / 3) * 100)}%
                                    </span>
                                </div>
                                <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-100'}`}>
                                    <motion.div className="h-full rounded-full bg-emerald-500" initial={false} animate={{ width: `${(mockCompletedCount / 3) * 100}%` }} transition={{ duration: 0.5, ease: 'easeOut' }} />
                                </div>
                            </div>
                            <p className={`text-[11px] mt-3 text-center ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>↑ Try clicking the habits</p>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ─── How It Works ─── */}
            <section className={`py-20 md:py-28 border-t ${isDark ? 'bg-[#08080a] border-white/5' : 'bg-white border-slate-100'}`} id="how-it-works">
                <div className="max-w-6xl mx-auto px-6">
                    <Reveal>
                        <div className="max-w-xl mb-14">
                            <h2 className={`text-3xl md:text-4xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                Three steps. That's it.
                            </h2>
                            <p className={`text-base mt-3 leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                No complicated setup. Create your habits, check in when you're done, and watch your consistency graph fill up over time.
                            </p>
                        </div>
                    </Reveal>

                    {/* Steps */}
                    <div className="grid md:grid-cols-3 gap-6 md:gap-8 mb-16">
                        {[
                            {
                                num: '01',
                                title: 'Create your habits',
                                desc: 'Add whatever matters to you — coding, gym, reading, meditation. Name them, categorize them, and they show up on your dashboard.',
                                visual: (
                                    <div className="space-y-2 mt-5">
                                        {['Write 100 lines of code', 'Morning workout', 'Read 10 pages'].map((h, i) => (
                                            <Reveal key={h} delay={0.1 + i * 0.08}>
                                                <div className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border ${isDark ? 'border-white/[0.05] bg-white/[0.02]' : 'border-slate-100 bg-slate-50/50'}`}>
                                                    <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                                    <span className={`text-xs font-medium ${isDark ? 'text-neutral-300' : 'text-slate-600'}`}>{h}</span>
                                                </div>
                                            </Reveal>
                                        ))}
                                    </div>
                                ),
                            },
                            {
                                num: '02',
                                title: 'Check in daily',
                                desc: 'One tap to mark a habit done. The app logs the check-in, updates your streak, and tracks completion rates automatically.',
                                visual: (
                                    <div className="space-y-2 mt-5">
                                        {[
                                            { name: 'Write 100 lines of code', done: true },
                                            { name: 'Morning workout', done: true },
                                            { name: 'Read 10 pages', done: false },
                                        ].map((h, i) => (
                                            <Reveal key={h.name} delay={0.15 + i * 0.08}>
                                                <div className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border ${h.done ? (isDark ? 'bg-emerald-500/8 border-emerald-500/15' : 'bg-emerald-50 border-emerald-100') : (isDark ? 'border-white/[0.05]' : 'border-slate-100')}`}>
                                                    <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${h.done ? 'bg-emerald-500' : (isDark ? 'border border-neutral-600' : 'border border-slate-300')}`}>
                                                        {h.done && <CheckCircle2 size={10} className="text-white stroke-[3]" />}
                                                    </div>
                                                    <span className={`text-xs font-medium ${h.done ? (isDark ? 'text-emerald-400 line-through decoration-emerald-500/30' : 'text-emerald-700 line-through decoration-emerald-300') : (isDark ? 'text-neutral-300' : 'text-slate-600')}`}>{h.name}</span>
                                                </div>
                                            </Reveal>
                                        ))}
                                    </div>
                                ),
                            },
                            {
                                num: '03',
                                title: 'Watch your graph grow',
                                desc: 'Every check-in fills a cell on your contribution graph. Over weeks and months, you see the pattern of your consistency emerge.',
                                visual: (
                                    <div className="mt-5">
                                        <div className={`rounded-xl p-3 ${isDark ? 'bg-white/[0.02]' : 'bg-slate-50/50'}`}>
                                            <div className="flex gap-[3px]">
                                                {Array.from({ length: 8 }).map((_, colIdx) => (
                                                    <div key={colIdx} className="flex flex-col gap-[3px]">
                                                        {Array.from({ length: 7 }).map((_, rowIdx) => {
                                                            const idx = colIdx * 7 + rowIdx;
                                                            const level = graphPattern[idx] || 0;
                                                            return (
                                                                <motion.div
                                                                    key={rowIdx}
                                                                    initial={{ opacity: 0, scale: 0.5 }}
                                                                    whileInView={{ opacity: 1, scale: 1 }}
                                                                    viewport={{ once: true }}
                                                                    transition={{ duration: 0.3, delay: idx * 0.008 }}
                                                                    className={`w-[12px] h-[12px] md:w-[14px] md:h-[14px] rounded-[2px] ${graphColors[level]}`}
                                                                />
                                                            );
                                                        })}
                                                    </div>
                                                ))}
                                            </div>
                                            <div className={`flex justify-end items-center gap-1 mt-2 text-[9px] font-medium ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>
                                                <span>Less</span>
                                                <div className="flex gap-0.5">
                                                    {[0, 1, 2, 3, 4].map(lvl => (
                                                        <div key={lvl} className={`w-2.5 h-2.5 rounded-[2px] ${graphColors[lvl]}`} />
                                                    ))}
                                                </div>
                                                <span>More</span>
                                            </div>
                                        </div>
                                    </div>
                                ),
                            },
                        ].map((step, i) => (
                            <Reveal key={step.num} delay={i * 0.1}>
                                <div className={`rounded-2xl border p-6 h-full flex flex-col ${isDark ? 'bg-[#111113] border-white/[0.05]' : 'bg-white border-slate-200 shadow-sm'}`}>
                                    <span className={`text-xs font-bold font-mono ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{step.num}</span>
                                    <h3 className={`text-lg font-bold mt-2 mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>{step.title}</h3>
                                    <p className={`text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>{step.desc}</p>
                                    <div className="mt-auto">{step.visual}</div>
                                </div>
                            </Reveal>
                        ))}
                    </div>

                    {/* Full graph preview + CTA */}
                    <Reveal delay={0.15}>
                        <div className={`rounded-2xl border p-6 md:p-8 ${isDark ? 'bg-[#111113] border-white/[0.05]' : 'bg-white border-slate-200 shadow-sm'}`}>
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-6">
                                <div>
                                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                        What 3 months of consistency looks like
                                    </h3>
                                    <p className={`text-sm mt-1 ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                                        This could be your profile in 90 days.
                                    </p>
                                </div>
                                <div className="flex gap-6 shrink-0">
                                    {[
                                        { label: 'Active days', value: '67' },
                                        { label: 'Best streak', value: '21d' },
                                        { label: 'Consistency', value: '74%' },
                                    ].map((stat, i) => (
                                        <div key={i} className="text-center">
                                            <div className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stat.value}</div>
                                            <div className={`text-[10px] font-medium mt-0.5 ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>{stat.label}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className={`rounded-xl p-4 ${isDark ? 'bg-white/[0.02]' : 'bg-slate-50'}`}>
                                {/* Month labels */}
                                <div className="flex mb-2 ml-7">
                                    {['May', 'Jun', 'Jul'].map((m, i) => (
                                        <span key={i} className={`text-[10px] font-medium flex-1 ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>{m}</span>
                                    ))}
                                </div>
                                <div className="flex gap-0.5">
                                    {/* Day labels */}
                                    <div className="flex flex-col gap-0.5 mr-1 shrink-0">
                                        {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((d, i) => (
                                            <span key={i} className={`text-[9px] font-medium h-[14px] md:h-[16px] flex items-center ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>{d}</span>
                                        ))}
                                    </div>
                                    {/* Grid */}
                                    <div className="flex gap-[3px] min-w-0 flex-1 overflow-x-auto hide-scrollbar">
                                        {Array.from({ length: 13 }).map((_, colIdx) => (
                                            <div key={colIdx} className="flex flex-col gap-[3px] flex-1">
                                                {Array.from({ length: 7 }).map((_, rowIdx) => {
                                                    const cellId = colIdx * 7 + rowIdx;
                                                    const level = graphPattern[cellId % graphPattern.length] || 0;
                                                    return (
                                                        <motion.div
                                                            key={rowIdx}
                                                            initial={{ opacity: 0, scale: 0.6 }}
                                                            whileInView={{ opacity: 1, scale: 1 }}
                                                            viewport={{ once: true }}
                                                            transition={{ duration: 0.25, delay: cellId * 0.005 }}
                                                            className={`aspect-square rounded-[3px] ${graphColors[level]}`}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                {/* Legend */}
                                <div className={`flex justify-end items-center gap-1.5 mt-3 text-[10px] font-medium ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>
                                    <span>Less</span>
                                    <div className="flex gap-0.5">
                                        {[0, 1, 2, 3, 4].map(lvl => (
                                            <div key={lvl} className={`w-3 h-3 rounded-[2px] ${graphColors[lvl]}`} />
                                        ))}
                                    </div>
                                    <span>More</span>
                                </div>
                            </div>

                            <div className="flex justify-center mt-6">
                                <Link to="/signup" className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${isDark ? 'bg-white text-black hover:bg-neutral-100' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                                    Start building yours <ArrowRight size={14} />
                                </Link>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ─── Features — Alternating Showcase ─── */}
            <section className={`py-20 md:py-28 px-6 border-t ${isDark ? 'border-white/5' : 'border-slate-100'}`} id="features">
                <div className="max-w-6xl mx-auto space-y-28 md:space-y-36">

                    {/* Feature 1: Focus Mode */}
                    <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
                        <Reveal>
                            <div className="space-y-4">
                                <h3 className={`text-2xl md:text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    Lock in with Focus Mode
                                </h3>
                                <p className={`text-base leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    A clean 25-minute timer with ambient soundscapes — lo-fi beats, rain, quiet café. No distractions, just a countdown and your work. Hit start and watch it tick.
                                </p>
                                <p className={`text-sm ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                                    Sessions auto-log to your dashboard so you can see how many deep hours you're actually putting in.
                                </p>
                            </div>
                        </Reveal>
                        <Reveal delay={0.1}>
                            <div className="flex justify-center">
                                <div className={`rounded-2xl border p-6 w-full max-w-[320px] ${isDark ? 'bg-[#111113] border-white/[0.05]' : 'bg-white border-slate-200 shadow-sm'}`}>
                                    <div className="text-center space-y-5">
                                        <div className="relative w-28 h-28 mx-auto">
                                            <svg className="-rotate-90 w-full h-full" viewBox="0 0 100 100">
                                                <circle cx="50" cy="50" r="42" stroke={isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'} strokeWidth="6" fill="none" />
                                                <circle cx="50" cy="50" r="42" stroke="#10b981" strokeWidth="6" fill="none" strokeLinecap="round"
                                                    strokeDasharray={2 * Math.PI * 42}
                                                    strokeDashoffset={2 * Math.PI * 42 - (focusSeconds / 1500) * (2 * Math.PI * 42)}
                                                    className="transition-all duration-1000 ease-linear"
                                                />
                                            </svg>
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <span className={`text-2xl font-bold font-mono tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatTime(focusSeconds)}</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setFocusRunning(!focusRunning)}
                                            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${focusRunning ? (isDark ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100') : 'bg-emerald-500 text-white hover:bg-emerald-600'}`}
                                        >
                                            {focusRunning ? 'Pause' : 'Start session'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </Reveal>
                    </div>

                    {/* Feature 2: Command Palette */}
                    <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
                        <Reveal className="order-2 md:order-1">
                            <div className="flex justify-center">
                                <div className={`rounded-2xl border overflow-hidden w-full max-w-[360px] ${isDark ? 'bg-[#111113] border-white/[0.06]' : 'bg-white border-slate-200 shadow-sm'}`}>
                                    <div className={`flex items-center gap-3 px-4 h-12 border-b ${isDark ? 'border-white/[0.05]' : 'border-slate-100'}`}>
                                        <Search className={`shrink-0 ${isDark ? 'text-neutral-500' : 'text-slate-400'}`} size={16} />
                                        <span className={`text-sm ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>Search commands...</span>
                                        <span className={`ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded ${isDark ? 'bg-white/5 text-neutral-500' : 'bg-slate-100 text-slate-400'}`}>ESC</span>
                                    </div>
                                    <div className="p-2 space-y-0.5">
                                        {[
                                            { label: 'Check in habit', icon: '✓', active: true },
                                            { label: 'Start focus session', icon: '⏱' },
                                            { label: 'View wrapped', icon: '✨' },
                                            { label: 'Toggle theme', icon: '◑' },
                                        ].map((item, i) => (
                                            <div key={i} className={`px-3 py-2.5 rounded-lg text-sm flex items-center gap-3 ${item.active ? (isDark ? 'bg-white/[0.04] text-white' : 'bg-slate-50 text-slate-900') : (isDark ? 'text-neutral-500' : 'text-slate-500')}`}>
                                                <span className="text-xs w-5 text-center">{item.icon}</span>
                                                <span className="font-medium">{item.label}</span>
                                                {item.active && <span className={`ml-auto text-[10px] font-mono ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>↵</span>}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </Reveal>
                        <Reveal delay={0.1} className="order-1 md:order-2">
                            <div className="space-y-4">
                                <h3 className={`text-2xl md:text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    ⌘K everything
                                </h3>
                                <p className={`text-base leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    Check in a habit, start a focus session, toggle your theme, jump to any page — all from a single keyboard shortcut. Built for people who hate clicking through menus.
                                </p>
                                <button onClick={() => setCmdOpen(true)} className={`text-sm font-medium transition-colors cursor-pointer ${isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-600 hover:text-emerald-700'}`}>
                                    Try it → press ⌘K right now
                                </button>
                            </div>
                        </Reveal>
                    </div>

                    {/* Feature 3: Monthly Wrapped */}
                    <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
                        <Reveal>
                            <div className="space-y-4">
                                <h3 className={`text-2xl md:text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    Your month, wrapped
                                </h3>
                                <p className={`text-base leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    At the end of each month, Commit generates a story of your consistency — your MVP habit, your longest streak, your most active day. Like Spotify Wrapped, but for the things that actually matter.
                                </p>
                                <p className={`text-sm ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                                    Share it with friends or keep it private. Either way, it's a satisfying summary of the work you put in.
                                </p>
                            </div>
                        </Reveal>
                        <Reveal delay={0.1}>
                            <div className="flex justify-center">
                                <div className={`rounded-2xl border p-6 w-full max-w-[320px] space-y-4 ${isDark ? 'bg-[#111113] border-white/[0.05]' : 'bg-white border-slate-200 shadow-sm'}`}>
                                    <div className="flex items-center gap-3">
                                        <Sparkles size={18} className="text-purple-500" />
                                        <span className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>June 2026 Wrapped</span>
                                    </div>
                                    <div className={`space-y-3 text-sm ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                                        <div className={`flex justify-between items-center py-2 border-b ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}`}>
                                            <span>MVP Habit</span>
                                            <span className={`font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Write Code</span>
                                        </div>
                                        <div className={`flex justify-between items-center py-2 border-b ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}`}>
                                            <span>Longest Streak</span>
                                            <span className={`font-semibold ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>18 days 🔥</span>
                                        </div>
                                        <div className="flex justify-between items-center py-2">
                                            <span>Consistency</span>
                                            <span className={`font-semibold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>87%</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2 pt-2">
                                        <span className={`text-[11px] font-medium px-2 py-1 rounded-md ${isDark ? 'bg-yellow-500/10 text-yellow-400' : 'bg-yellow-50 text-yellow-700'}`}>🏆 MVP Habit</span>
                                        <span className={`text-[11px] font-medium px-2 py-1 rounded-md ${isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-50 text-purple-700'}`}>✨ Early Bird</span>
                                        <span className={`text-[11px] font-medium px-2 py-1 rounded-md ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'}`}>🔥 Streak Master</span>
                                    </div>
                                </div>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* ─── Open & Free ─── */}
            <section className={`py-20 md:py-28 border-t ${isDark ? 'border-white/5' : 'border-slate-100'}`}>
                <div className="max-w-6xl mx-auto px-6">
                    <Reveal>
                        <div className="grid md:grid-cols-2 gap-8">
                            <div className={`rounded-2xl border p-8 md:p-10 ${isDark ? 'bg-[#111113] border-white/[0.05]' : 'bg-white border-slate-200 shadow-sm'}`}>
                                <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Private by default</h3>
                                <p className={`text-xs font-medium mb-5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Free forever</p>
                                <p className={`text-sm leading-relaxed mb-6 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    Your habits, your data. Track whatever you want — nobody sees it unless you decide to share. Dashboard, focus mode, wrapped stories — all included, no paywall.
                                </p>
                                <div className={`grid grid-cols-2 gap-3 text-xs font-medium ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                                    {['Keyboard shortcuts', 'Daily analytics', 'Ambient focus', 'Dark & light themes'].map(f => (
                                        <div key={f} className="flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-emerald-500 shrink-0" /> {f}</div>
                                    ))}
                                </div>
                            </div>
                            <div className={`rounded-2xl border p-8 md:p-10 ${isDark ? 'bg-[#111113] border-white/[0.05]' : 'bg-white border-slate-200 shadow-sm'}`}>
                                <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Share if you want</h3>
                                <p className={`text-xs font-medium mb-5 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Public profiles</p>
                                <p className={`text-sm leading-relaxed mb-6 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                    Claim a handle like <code className={`text-xs px-1.5 py-0.5 rounded ${isDark ? 'bg-white/5' : 'bg-slate-100'}`}>/u/ansh</code> and let your consistency speak for itself. Share your contribution graph, milestone badges, and monthly wrapped links.
                                </p>
                                <div className={`grid grid-cols-2 gap-3 text-xs font-medium ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                                    {['Custom handle', 'Public graph', 'Milestone badges', 'Shareable wrapped'].map(f => (
                                        <div key={f} className="flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-orange-500 shrink-0" /> {f}</div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ─── FAQ ─── */}
            <section className={`py-20 md:py-28 border-t ${isDark ? 'border-white/5' : 'border-slate-100'}`} id="faq">
                <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-12 gap-10 lg:gap-16">
                    <Reveal className="md:col-span-4">
                        <div className="space-y-4">
                            <h2 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Questions?</h2>
                            <p className={`text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                                If something's not covered here, reach out — happy to help.
                            </p>
                            <div className="pt-2">
                                <Link to="/signup" className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${isDark ? 'bg-white/8 text-white hover:bg-white/12' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                                    Get started <ArrowRight size={14} />
                                </Link>
                            </div>
                        </div>
                    </Reveal>

                    <Reveal delay={0.1} className="md:col-span-8">
                        <div className="space-y-2">
                            {[
                                { q: "What actually is this?", a: "Commit is a habit tracker that borrows the contribution graph concept from GitHub. You check in daily to your habits, build streaks, and over time your graph fills up. It also generates monthly wrapped stories summarizing your consistency." },
                                { q: "Is it free?", a: "Yes, fully free. Core tracking, dashboard, focus mode, monthly wrapped — everything. Self-improvement shouldn't have a paywall." },
                                { q: "How does the monthly wrapped work?", a: "At the end of each month, the app compiles your data — MVP habit, consistency score, longest streak, active days — into a shareable story. You can view it from your dashboard or share a public link." },
                                { q: "Can I share my stats?", a: "Yep. You can share your monthly wrapped via a public link, or set up a public profile page with your contribution graph and milestone badges." },
                                { q: "Do I need to be a developer to use this?", a: "Not at all. The design is inspired by developer workflows, but the UI is straightforward. If you can use a to-do list, you can use Commit." }
                            ].map((item, i) => (
                                <div key={i} className={`rounded-xl border transition-all duration-200 ${activeFaq === i ? (isDark ? 'bg-[#111113] border-white/8' : 'bg-white border-slate-200') : (isDark ? 'border-white/[0.04] hover:border-white/8' : 'border-slate-100 hover:border-slate-200')}`}>
                                    <button onClick={() => toggleFaq(i)} className="w-full text-left px-5 py-4 flex justify-between items-center group cursor-pointer">
                                        <span className={`font-semibold text-sm transition-colors ${isDark ? 'text-neutral-200 group-hover:text-white' : 'text-slate-800 group-hover:text-slate-900'}`}>{item.q}</span>
                                        <span className={`shrink-0 ml-4 ${activeFaq === i ? 'text-emerald-500' : (isDark ? 'text-neutral-600' : 'text-slate-300')}`}>
                                            {activeFaq === i ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </span>
                                    </button>
                                    <AnimatePresence initial={false}>
                                        {activeFaq === i && (
                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                                                <div className={`px-5 pb-4 text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>{item.a}</div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            ))}
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ─── Final CTA ─── */}
            <section className={`py-24 md:py-32 text-center border-t ${isDark ? 'border-white/5' : 'border-slate-100'}`}>
                <Reveal>
                    <div className="max-w-2xl mx-auto px-6 space-y-6">
                        <h2 className={`text-3xl md:text-5xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Ready to build your streak?</h2>
                        <p className={`text-base leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                            It takes 30 seconds to set up. Start logging today and see what consistency actually looks like.
                        </p>
                        <div className="pt-2">
                            <Link to="/signup" className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold text-sm transition-all duration-200 ${isDark ? 'bg-white text-black hover:bg-neutral-100' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                                Create your account <ArrowRight size={16} />
                            </Link>
                        </div>
                    </div>
                </Reveal>
            </section>

            {/* ─── Footer ─── */}
            <footer className={`py-12 border-t ${isDark ? 'bg-[#0a0a0b] border-white/5 text-neutral-400' : 'bg-[#fafaf9] border-slate-100 text-slate-500'}`}>
                <div className="flex justify-center mb-10">
                    <div className={`flex items-center gap-0.5 p-1 rounded-full border ${isDark ? 'bg-[#111113] border-white/8' : 'bg-white border-slate-200'}`}>
                        {[
                            { mode: 'light', icon: Sun, label: 'Light mode' },
                            { mode: 'dark', icon: Moon, label: 'Dark mode' },
                            { mode: 'system', icon: Monitor, label: 'System' },
                        ].map(({ mode, icon: Icon, label }) => (
                            <button key={mode} onClick={() => setTheme(mode)} className={`p-2 rounded-full transition-all cursor-pointer ${theme === mode ? 'bg-emerald-500/10 text-emerald-500' : (isDark ? 'text-neutral-500 hover:text-neutral-300' : 'text-slate-400 hover:text-slate-600')}`} title={label}>
                                <Icon size={14} />
                            </button>
                        ))}
                    </div>
                </div>

                <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-5 gap-10">
                    <div className="col-span-2 space-y-4">
                        <Link to="/" className="flex items-center gap-2.5">
                            <div className="w-7 h-7 bg-emerald-500 rounded-lg flex items-center justify-center">
                                <img src="favicon.svg" alt="Commit" className="w-4 h-4 invert dark:invert-0" />
                            </div>
                            <span className={`text-base font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Commit</span>
                        </Link>
                        <p className={`text-xs max-w-xs leading-relaxed ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                            A simple tool for tracking habits and building consistency. Made with care.
                        </p>
                    </div>
                    {[
                        { title: 'Product', items: ['Features', 'Focus Mode', 'Wrapped', 'Shortcuts'] },
                        { title: 'Resources', items: ['Documentation', 'Profiles', 'Community', 'Security'] },
                        { title: 'Company', items: ['About', 'Privacy', 'Terms', 'Contact'] },
                    ].map(col => (
                        <div key={col.title} className="space-y-3">
                            <h4 className={`font-semibold text-xs ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>{col.title}</h4>
                            <ul className="space-y-2 text-xs">
                                {col.items.map(item => (
                                    <li key={item}><Link to="#" className="hover:text-emerald-500 transition-colors">{item}</Link></li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className={`max-w-6xl mx-auto px-6 mt-10 pt-6 border-t flex flex-col md:flex-row justify-between items-center gap-4 text-[11px] ${isDark ? 'border-white/[0.04] text-neutral-600' : 'border-slate-100 text-slate-400'}`}>
                    <p>© 2026 Commit. All rights reserved.</p>
                    <div className="flex gap-5">
                        {['Privacy', 'Terms', 'Cookies'].map(link => (
                            <Link key={link} to="#" className="hover:text-emerald-500 transition-colors">{link}</Link>
                        ))}
                    </div>
                </div>
            </footer>

            {/* ─── CMD+K Modal ─── */}
            <AnimatePresence>
                {cmdOpen && (
                    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] px-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`absolute inset-0 backdrop-blur-sm ${isDark ? 'bg-black/60' : 'bg-black/10'}`} onClick={() => setCmdOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: -12, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -8, scale: 0.98 }}
                            transition={{ type: "spring", duration: 0.25 }}
                            className={`relative w-full max-w-lg border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[45vh] ${isDark ? 'bg-[#111113] border-white/8 text-white' : 'bg-white border-slate-200 text-slate-800'}`}
                        >
                            <div className={`flex items-center gap-3 px-4 border-b h-14 ${isDark ? 'border-white/[0.05]' : 'border-slate-100'}`}>
                                <Search className={isDark ? 'text-neutral-500' : 'text-slate-400'} size={18} />
                                <input ref={cmdInputRef} type="text" value={cmdSearch} onChange={(e) => setCmdSearch(e.target.value)} placeholder="Search commands..." className="w-full bg-transparent focus:outline-none placeholder-neutral-500 text-sm border-none ring-0" />
                                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isDark ? 'bg-white/5 text-neutral-500' : 'bg-slate-100 text-slate-400'}`}>ESC</span>
                            </div>
                            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                                {mockCmdItems.length === 0 ? (
                                    <div className={`py-6 text-center text-xs ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>No commands match "{cmdSearch}"</div>
                                ) : (
                                    mockCmdItems.map((item, idx) => {
                                        const Icon = item.icon;
                                        const isSelected = idx === cmdSelectedIndex;
                                        return (
                                            <div key={idx} onClick={() => handleCommandAction(item.label)} onMouseEnter={() => setCmdSelectedIndex(idx)}
                                                className={`px-3 py-2.5 rounded-lg flex items-center justify-between text-sm cursor-pointer transition-colors ${isSelected ? (isDark ? 'bg-white/[0.04] text-white' : 'bg-slate-50 text-slate-900') : (isDark ? 'text-neutral-500' : 'text-slate-500')}`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <Icon size={14} className={isSelected ? 'text-emerald-500' : ''} />
                                                    <span className="font-medium">{item.label}</span>
                                                </div>
                                                {isSelected && <span className={`text-[10px] font-mono ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>↵</span>}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                            <div className={`px-4 py-2.5 border-t flex gap-4 text-[10px] font-medium select-none ${isDark ? 'border-white/[0.04] text-neutral-600' : 'border-slate-100 text-slate-400'}`}>
                                <span>↑↓ navigate</span>
                                <span>↵ select</span>
                                <span>esc close</span>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </div>
    );
};

export default LandingPage;
