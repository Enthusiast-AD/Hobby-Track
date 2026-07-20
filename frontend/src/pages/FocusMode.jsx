import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    ArrowLeft,
    Play,
    Pause,
    RotateCcw,
    Volume2,
    VolumeX,
    Plus,
    Minus,
    Music,
    ChevronDown,
    Clock,
    Flame,
    History,
    BarChart2,
    CheckCircle2,
    Sparkles
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import AnimatedTimer from '../components/AnimatedDigit';
import { motion, AnimatePresence } from 'framer-motion';

const SOUNDS = {
    'Light Rain': "/sounds/light-rain.mp3",
    'Rain on Leaves': "/sounds/rain-on-leaves.mp3",
    'Rain on Window': "/sounds/rain-on-window.mp3",
    'River': "/sounds/river.mp3"
};

const FocusMode = ({ theme }) => {
    const navigate = useNavigate();
    const location = useLocation();

    // Core Timer State
    const [initialTime, setInitialTime] = useState(25 * 60); // Default 25m
    const [timeLeft, setTimeLeft] = useState(25 * 60);
    const [isActive, setIsActive] = useState(false);
    const [targetEndTime, setTargetEndTime] = useState(null);

    // Refs for synch access inside event listeners
    const targetEndTimeRef = useRef(null);
    const isActiveRef = useRef(false);
    const initialTimeRef = useRef(25 * 60);
    const selectedHabitIdRef = useRef('');

    // Habit State
    const [habits, setHabits] = useState([]);
    const [selectedHabitId, setSelectedHabitId] = useState('');

    // Sound State
    const [isSoundOn, setIsSoundOn] = useState(false);
    const [selectedSound, setSelectedSound] = useState('Light Rain');

    // Focus Statistics State
    const [focusStats, setFocusStats] = useState(null);
    const [statsTab, setStatsTab] = useState('breakdown'); // 'breakdown' | 'history'

    // Audio & Canvas ref
    const audioRef = useRef(null);
    const canvasRef = useRef(null);

    const updateTargetEndTime = (timeMs) => {
        setTargetEndTime(timeMs);
        targetEndTimeRef.current = timeMs;
    };

    const updateIsActive = (active) => {
        setIsActive(active);
        isActiveRef.current = active;
    };

    // Update refs whenever state changes
    useEffect(() => {
        initialTimeRef.current = initialTime;
    }, [initialTime]);

    useEffect(() => {
        selectedHabitIdRef.current = selectedHabitId;
    }, [selectedHabitId]);

    // Ambient Particle Visualizer Effect
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let animationId;
        let particles = [];

        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        class Particle {
            constructor() {
                this.reset();
            }

            reset() {
                this.x = Math.random() * canvas.width;
                
                if (selectedSound.includes('Rain')) {
                    this.y = -10;
                    this.speedY = 6 + Math.random() * 5;
                    this.speedX = -0.5 - Math.random() * 1.5;
                    this.length = 8 + Math.random() * 12;
                    this.width = 0.8 + Math.random();
                    this.alpha = 0.15 + Math.random() * 0.35;
                } else if (selectedSound === 'River') {
                    this.x = -10;
                    this.y = Math.random() * canvas.height;
                    this.speedY = (Math.random() - 0.5) * 0.3;
                    this.speedX = 1 + Math.random() * 1.5;
                    this.radius = 1 + Math.random() * 2.5;
                    this.alpha = 0.1 + Math.random() * 0.25;
                } else {
                    this.y = canvas.height + 10;
                    this.speedY = -0.4 - Math.random() * 1.2;
                    this.speedX = (Math.random() - 0.5) * 0.4;
                    this.radius = 1.5 + Math.random() * 5;
                    this.alpha = 0.08 + Math.random() * 0.18;
                }
            }

            update() {
                this.x += this.speedX;
                this.y += this.speedY;

                if (selectedSound.includes('Rain')) {
                    if (this.y > canvas.height || this.x < -10) this.reset();
                } else if (selectedSound === 'River') {
                    if (this.x > canvas.width) this.reset();
                } else {
                    if (this.y < -10) this.reset();
                }
            }

            draw() {
                ctx.beginPath();
                if (selectedSound.includes('Rain')) {
                    ctx.strokeStyle = `rgba(16, 185, 129, ${this.alpha})`;
                    ctx.lineWidth = this.width;
                    ctx.moveTo(this.x, this.y);
                    ctx.lineTo(this.x + this.speedX * 0.5, this.y + this.length);
                    ctx.stroke();
                } else if (selectedSound === 'River') {
                    ctx.fillStyle = `rgba(6, 182, 212, ${this.alpha})`;
                    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillStyle = `rgba(16, 185, 129, ${this.alpha})`;
                    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        const particleCount = selectedSound.includes('Rain') ? 60 : 30;
        for (let i = 0; i < particleCount; i++) {
            const p = new Particle();
            p.y = Math.random() * canvas.height;
            p.x = Math.random() * canvas.width;
            particles.push(p);
        }

        const render = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (isActive) {
                particles.forEach(p => {
                    p.update();
                    p.draw();
                });
            }

            animationId = requestAnimationFrame(render);
        };

        render();

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            cancelAnimationFrame(animationId);
        };
    }, [selectedSound, isActive]);

    // Initialize Audio
    useEffect(() => {
        audioRef.current = new Audio(SOUNDS[selectedSound]);
        audioRef.current.loop = true;

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, []);

    // Change Audio Source when selection changes
    useEffect(() => {
        if (audioRef.current) {
            const wasPlaying = !audioRef.current.paused;
            audioRef.current.src = SOUNDS[selectedSound];
            if (wasPlaying && isActive && isSoundOn) {
                audioRef.current.play().catch(e => console.log("Audio play failed", e));
            }
        }
    }, [selectedSound]);

    // Audio Play/Pause Logic
    useEffect(() => {
        if (!audioRef.current) return;

        if (isSoundOn && isActive && timeLeft > 0) {
            const playPromise = audioRef.current.play();
            if (playPromise !== undefined) {
                playPromise.catch(e => {
                    console.log("Audio play prevented:", e);
                });
            }
        } else {
            audioRef.current.pause();
        }
    }, [isSoundOn, isActive, timeLeft]);

    // Fetch Focus Statistics & Habits on Mount
    useEffect(() => {
        fetchHabits();
        fetchFocusStats();
        restoreSavedFocusSession();
    }, []);

    const fetchFocusStats = async () => {
        const token = localStorage.getItem('token');
        if (!token) return;
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/focus-stats`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.ok) {
                const result = await response.json();
                setFocusStats(result.data);
            }
        } catch (error) {
            console.error("Error fetching focus stats", error);
        }
    };

    const restoreSavedFocusSession = () => {
        const savedStateStr = localStorage.getItem('hobbytrack_focus_state');
        if (savedStateStr) {
            try {
                const saved = JSON.parse(savedStateStr);
                if (saved.isActive && saved.targetEndTime) {
                    const now = Date.now();
                    const remaining = Math.max(0, Math.ceil((saved.targetEndTime - now) / 1000));
                    if (saved.initialTime) setInitialTime(saved.initialTime);
                    if (saved.selectedHabitId) setSelectedHabitId(saved.selectedHabitId);

                    if (remaining > 0) {
                        setTimeLeft(remaining);
                        updateTargetEndTime(saved.targetEndTime);
                        updateIsActive(true);
                    } else {
                        // Expired while tab was closed
                        setTimeLeft(0);
                        updateIsActive(false);
                        updateTargetEndTime(null);
                        localStorage.removeItem('hobbytrack_focus_state');
                        finishSession(saved.initialTime, saved.selectedHabitId);
                    }
                }
            } catch (err) {
                console.error("Error restoring focus state", err);
            }
        }
    };

    const fetchHabits = async () => {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/habits?archived=false`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.ok) {
                const result = await response.json();

                const activeHabits = result.data.filter(h => {
                    const isDailyOrTodo = h.type === 'daily' || h.type === 'todo';
                    const isNotCompleted = !h.completedToday;
                    const isCurrentSelection = location.state?.habitId === h._id;

                    return isDailyOrTodo && (isNotCompleted || isCurrentSelection);
                });

                setHabits(activeHabits);

                if (location.state?.habitId) {
                    setSelectedHabitId(location.state.habitId);
                } else if (activeHabits.length > 0 && !selectedHabitIdRef.current) {
                    setSelectedHabitId(activeHabits[0]._id);
                }
            }
        } catch (error) {
            console.error("Error fetching habits", error);
        }
    };

    // Robust Date.now() based Timer Engine & Visibility Change Handler
    useEffect(() => {
        let intervalId = null;

        const checkTime = () => {
            if (!isActiveRef.current || !targetEndTimeRef.current) return;
            const now = Date.now();
            const remaining = Math.max(0, Math.ceil((targetEndTimeRef.current - now) / 1000));
            setTimeLeft(remaining);

            if (remaining <= 0) {
                updateIsActive(false);
                updateTargetEndTime(null);
                localStorage.removeItem('hobbytrack_focus_state');
                finishSession();
            }
        };

        if (isActive && targetEndTime) {
            checkTime();
            intervalId = setInterval(checkTime, 250);
        }

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && isActiveRef.current) {
                checkTime();
            }
        };

        window.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleVisibilityChange);

        return () => {
            if (intervalId) clearInterval(intervalId);
            window.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleVisibilityChange);
        };
    }, [isActive, targetEndTime]);

    const finishSession = async (overrideInitialTime, overrideHabitId) => {
        updateIsActive(false);
        updateTargetEndTime(null);
        localStorage.removeItem('hobbytrack_focus_state');

        if (audioRef.current) audioRef.current.pause();

        const ding = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
        ding.volume = 0.5;
        ding.play().catch(e => { });

        await handleLogSession(overrideInitialTime, overrideHabitId);
    };

    const toggleTimer = () => {
        if (!selectedHabitId) {
            toast.error("Please select a habit first");
            return;
        }

        if (isActive) {
            // Pause Timer
            if (targetEndTimeRef.current) {
                const remaining = Math.max(0, Math.ceil((targetEndTimeRef.current - Date.now()) / 1000));
                setTimeLeft(remaining);
            }
            updateIsActive(false);
            updateTargetEndTime(null);
            localStorage.removeItem('hobbytrack_focus_state');
        } else {
            // Start / Resume Timer
            const currentRemaining = timeLeft === 0 ? initialTime : timeLeft;
            if (timeLeft === 0) setTimeLeft(initialTime);

            const newTargetEnd = Date.now() + currentRemaining * 1000;
            updateTargetEndTime(newTargetEnd);
            updateIsActive(true);

            localStorage.setItem('hobbytrack_focus_state', JSON.stringify({
                targetEndTime: newTargetEnd,
                initialTime,
                selectedHabitId,
                isActive: true
            }));
        }
    };

    const resetTimer = () => {
        updateIsActive(false);
        updateTargetEndTime(null);
        setTimeLeft(initialTime);
        localStorage.removeItem('hobbytrack_focus_state');
    };

    const selectPresetMinutes = (mins) => {
        if (isActive) return;
        const newTime = mins * 60;
        setInitialTime(newTime);
        setTimeLeft(newTime);
    };

    const adjustTime = (minutes) => {
        if (isActive) return;
        const newTime = Math.max(60, Math.min(180 * 60, initialTime + minutes * 60));
        setInitialTime(newTime);
        setTimeLeft(newTime);
    };

    // Keyboard Shortcuts Handler (Space: Toggle, R: Reset, M: Toggle Sound)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;

            if (e.code === 'Space') {
                e.preventDefault();
                toggleTimer();
            } else if (e.key === 'r' || e.key === 'R') {
                e.preventDefault();
                resetTimer();
            } else if (e.key === 'm' || e.key === 'M') {
                e.preventDefault();
                setIsSoundOn(prev => !prev);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedHabitId, isActive, timeLeft, initialTime]);

    const handleLogSession = async (overrideInitialTime, overrideHabitId) => {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');
        if (!token || !userStr) return;

        try {
            const habitToLog = overrideHabitId || selectedHabitId;
            const totalSecs = overrideInitialTime || initialTime;
            const durationMins = Math.max(1, Math.round(totalSecs / 60));

            // User Local Timezone Info
            const localDate = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
            const localTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const timeZoneStr = Intl.DateTimeFormat().resolvedOptions().timeZone;

            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/log`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId: JSON.parse(userStr)._id,
                    habitId: habitToLog,
                    duration: durationMins,
                    note: `Focus Session (${localTimeStr} ${timeZoneStr})`,
                    localDate
                })
            });

            if (response.ok) {
                toast.success(`Logged ${durationMins}m focus session! 🔥`);
                if (audioRef.current) audioRef.current.pause();
                await fetchFocusStats();
            } else {
                const err = await response.json();
                toast.error(err.message || "Failed to log session");
            }
        } catch (error) {
            console.error("Error logging session", error);
            toast.error("Network error");
        }
    };

    // Calculate selected habit stats
    const selectedHabitStats = focusStats?.habitStats?.find(h => h.habitId === selectedHabitId);
    const selectedHabitObj = habits.find(h => h._id === selectedHabitId);

    // Format local date time helper
    const formatLocalDateTime = (dateString) => {
        if (!dateString) return '';
        const d = new Date(dateString);
        return d.toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="min-h-screen bg-[#fff8e1] dark:bg-black text-[#002a20] dark:text-slate-100 flex flex-col items-center justify-start p-4 sm:p-6 relative overflow-x-hidden font-sans transition-colors duration-300">
            <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0 opacity-40 dark:opacity-20" />
            
            {/* Minimal Content Wrapper Container */}
            <div className="w-full max-w-sm sm:max-w-md md:max-w-lg flex flex-col items-center space-y-8 relative z-10 my-auto">

                {/* Header Section */}
                <div className="w-full flex justify-between items-center">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="text-[#002a20]/50 dark:text-slate-400 hover:text-[#002a20] dark:hover:text-white transition-colors p-2.5 bg-white dark:bg-[#0c0c0c] border border-black/[0.06] dark:border-white/[0.08] shadow-sm rounded-xl"
                        aria-label="Back to dashboard"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div className="flex flex-col items-center">
                        <h1 className="text-xs font-bold tracking-[0.2em] text-[#002a20]/40 dark:text-slate-500 uppercase">
                            Focus Session
                        </h1>
                        {selectedHabitStats && (
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                                <Flame size={12} className="inline fill-current" />
                                {selectedHabitStats.totalHours}h ({selectedHabitStats.totalMinutes}m) logged
                            </span>
                        )}
                    </div>

                    <div className="w-[42px] h-[42px]" />
                </div>

                {/* Target Habit Selector */}
                <div className="w-full">
                    <div className="bg-white dark:bg-[#0c0c0c] border border-black/[0.06] dark:border-white/[0.08] rounded-2xl p-4 relative shadow-sm transition-all duration-200">
                        <span className="absolute -top-2 left-4 px-2 bg-[#fff8e1] dark:bg-black text-[10px] text-[#002a20]/50 dark:text-slate-400 font-bold uppercase tracking-wider transition-colors">
                            Focus Target
                        </span>
                        
                        <div className="relative w-full flex items-center mt-1">
                            <select
                                value={selectedHabitId}
                                onChange={(e) => setSelectedHabitId(e.target.value)}
                                className="w-full bg-transparent text-sm text-[#002a20] dark:text-slate-200 pr-8 focus:outline-none font-semibold appearance-none cursor-pointer hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors disabled:cursor-not-allowed"
                                disabled={isActive}
                            >
                                <option value="" disabled className="bg-white dark:bg-[#0c0c0c] text-slate-400">Select an active objective...</option>
                                {habits.map(habit => (
                                    <option key={habit._id} value={habit._id} className="bg-white dark:bg-[#0c0c0c] text-[#002a20] dark:text-slate-200">
                                        {habit.title}
                                    </option>
                                ))}
                            </select>
                            
                            {!isActive && (
                                <div className="absolute right-0 pointer-events-none text-[#002a20]/40 dark:text-slate-500">
                                    <ChevronDown size={16} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Configurations Control Deck for Audio settings (collapses when active) */}
                <AnimatePresence mode="wait">
                    {!isActive && (
                        <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.25 }}
                            className="w-full overflow-hidden"
                        >
                            {/* Soundscape Control Card */}
                            <div className={`flex items-center justify-between bg-white dark:bg-[#0c0c0c] border rounded-2xl p-4 shadow-sm transition-all duration-300 ${
                                isSoundOn 
                                    ? 'border-emerald-600/20 bg-emerald-50/10 dark:border-emerald-500/20 dark:bg-emerald-950/10' 
                                    : 'border-black/[0.06] dark:border-white/[0.08]'
                            }`}>
                                <div className="flex items-center gap-4 w-full">
                                    <button
                                        onClick={() => setIsSoundOn(!isSoundOn)}
                                        className={`p-2.5 rounded-xl transition-all shrink-0 ${
                                            isSoundOn 
                                                ? 'bg-[#002a20] dark:bg-emerald-600 text-white shadow-sm' 
                                                : 'bg-[#002a20]/5 dark:bg-[#0c0c0c] text-[#002a20]/50 dark:text-slate-400 hover:text-[#002a20] dark:hover:text-slate-200'
                                        }`}
                                        aria-label={isSoundOn ? "Mute soundscape" : "Unmute soundscape"}
                                    >
                                        {isSoundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
                                    </button>

                                    <div className="flex flex-col w-full relative">
                                        <span className={`text-[9px] font-bold uppercase tracking-wider mb-0.5 transition-colors ${
                                            isSoundOn ? 'text-emerald-700 dark:text-emerald-400' : 'text-[#002a20]/40 dark:text-slate-500'
                                        }`}>
                                            Ambient Atmosphere
                                        </span>
                                        
                                        <div className="relative w-full flex items-center">
                                            <select
                                                value={selectedSound}
                                                onChange={(e) => setSelectedSound(e.target.value)}
                                                className="bg-transparent text-sm font-semibold focus:outline-none cursor-pointer appearance-none w-full text-[#002a20]/80 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                                            >
                                                {Object.keys(SOUNDS).map(sound => (
                                                    <option key={sound} value={sound} className="bg-white dark:bg-[#0c0c0c]">
                                                        {sound}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute right-0 pointer-events-none text-[#002a20]/30 dark:text-slate-500">
                                                <ChevronDown size={14} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Quick Duration Preset Selector */}
                {!isActive && (
                    <motion.div 
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="w-full flex items-center justify-center gap-2"
                    >
                        {[15, 25, 45, 60].map(mins => {
                            const isSelected = Math.round(initialTime / 60) === mins;
                            return (
                                <button
                                    key={mins}
                                    onClick={() => selectPresetMinutes(mins)}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                                        isSelected
                                            ? 'bg-[#002a20] dark:bg-emerald-600 text-white shadow-sm scale-105'
                                            : 'bg-white dark:bg-[#0c0c0c] border border-black/[0.06] dark:border-white/[0.08] text-[#002a20]/70 dark:text-slate-300 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400'
                                    }`}
                                >
                                    {mins}m
                                </button>
                            );
                        })}
                    </motion.div>
                )}

                {/* Display Area - Radial Countdown and Timer */}
                <div className="relative group w-full flex flex-col items-center justify-center py-2">
                    {/* Floating Fine Adjustment Parameters */}
                    {!isActive && (
                        <div className="absolute -left-12 sm:-left-14 top-1/2 -translate-y-1/2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hidden sm:flex z-20">
                            <button 
                                onClick={() => adjustTime(5)} 
                                className="p-2 bg-white dark:bg-[#0c0c0c] border border-black/[0.06] dark:border-white/[0.08] hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl text-emerald-600 dark:text-emerald-400 shadow-sm transition-colors cursor-pointer"
                                title="Increase 5 mins"
                            >
                                <Plus size={16} />
                            </button>
                            <button 
                                onClick={() => adjustTime(-5)} 
                                className="p-2 bg-white dark:bg-[#0c0c0c] border border-black/[0.06] dark:border-white/[0.08] hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl text-rose-600 dark:text-rose-400 shadow-sm transition-colors cursor-pointer"
                                title="Decrease 5 mins"
                            >
                                <Minus size={16} />
                            </button>
                        </div>
                    )}

                    {/* Ambient Progress Ring Visualization */}
                    <div className="relative w-64 h-64 flex items-center justify-center select-none">
                        <svg className="-rotate-90 w-full h-full absolute inset-0">
                            <circle 
                                cx="50%" 
                                cy="50%" 
                                r="116" 
                                stroke="rgba(0,42,32,0.03)" 
                                className="dark:stroke-white/[0.03]" 
                                strokeWidth="5" 
                                fill="none" 
                            />
                            <circle 
                                cx="50%" 
                                cy="50%" 
                                r="116" 
                                stroke="#10b981" 
                                strokeWidth="5" 
                                fill="none" 
                                strokeLinecap="round" 
                                strokeDasharray={2 * Math.PI * 116} 
                                strokeDashoffset={2 * Math.PI * 116 - (timeLeft / initialTime) * (2 * Math.PI * 116)}
                                className="transition-all duration-300 ease-linear"
                                style={{ filter: "drop-shadow(0 0 6px rgba(16,185,129,0.25))" }}
                            />
                        </svg>
                        <div className="flex flex-col items-center justify-center z-10">
                            <div className="text-4xl select-none tracking-tight font-extralight text-[#002a20] dark:text-slate-100 tabular-nums leading-none">
                                <AnimatedTimer time={timeLeft} />
                            </div>
                            {!isActive && (
                                <div className="text-center text-[#002a20]/45 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-3">
                                    {initialTime / 60}m Set
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Primary Hardware Execution Controls */}
                <div className="flex items-center space-x-6">
                    <button
                        onClick={resetTimer}
                        className="p-3.5 rounded-2xl bg-white dark:bg-[#0c0c0c] border border-black/[0.06] dark:border-white/[0.08] text-[#002a20]/50 dark:text-slate-400 hover:text-[#002a20] dark:hover:text-slate-200 hover:shadow-sm transition-all"
                        title="Reset countdown"
                    >
                        <RotateCcw size={20} />
                    </button>

                    <button
                        onClick={toggleTimer}
                        className={`p-6 rounded-[2rem] transition-all transform hover:scale-105 ${
                            isActive 
                                ? 'bg-amber-600/90 hover:bg-amber-600 dark:bg-amber-600 shadow-lg shadow-amber-600/10 text-white' 
                                : 'bg-[#002a20] hover:bg-[#002a20]/90 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-lg shadow-[#002a20]/10 dark:shadow-emerald-950/50 text-white'
                        }`}
                        aria-label={isActive ? "Pause Focus Timer" : "Start Focus Timer"}
                    >
                        {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-0.5" />}
                    </button>
                </div>

                {/* Status Banner */}
                <div className="h-4 flex items-center justify-center">
                    <p className="text-[#002a20]/40 dark:text-slate-500 text-xs tracking-wider text-center">
                        {isActive
                            ? <span className="animate-pulse text-emerald-700 dark:text-emerald-400 font-semibold">Active focus state online...</span>
                            : <span className="text-[11px] font-medium text-[#002a20]/50 dark:text-slate-500">Press <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono font-semibold text-[10px]">Space</kbd> Start/Pause • <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono font-semibold text-[10px]">R</kbd> Reset • <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono font-semibold text-[10px]">M</kbd> Mute</span>}
                    </p>
                </div>

            </div>
        </div>
    );
};

export default FocusMode;