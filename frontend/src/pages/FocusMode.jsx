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
    ChevronDown
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import AnimatedTimer from '../components/AnimatedDigit';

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

    // Habit State
    const [habits, setHabits] = useState([]);
    const [selectedHabitId, setSelectedHabitId] = useState('');

    // Sound State
    const [isSoundOn, setIsSoundOn] = useState(false);
    const [selectedSound, setSelectedSound] = useState('Light Rain');

    // Audio ref
    const audioRef = useRef(null);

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

    // Timer Logic
    useEffect(() => {
        let interval = null;
        if (isActive && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && isActive) {
            finishSession();
        }
        return () => clearInterval(interval);
    }, [isActive, timeLeft]);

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

    // Fetch Habits & Handle Pre-selection
    useEffect(() => {
        fetchHabits();
    }, []);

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
                } else if (activeHabits.length > 0) {
                    setSelectedHabitId(activeHabits[0]._id);
                }
            }
        } catch (error) {
            console.error("Error fetching habits", error);
        }
    };

    const finishSession = async () => {
        setIsActive(false);
        if (audioRef.current) audioRef.current.pause();

        const ding = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
        ding.volume = 0.5;
        ding.play().catch(e => { });

        await handleLogSession();
    };

    const toggleTimer = () => {
        if (!selectedHabitId) {
            toast.error("Please select a habit first");
            return;
        }
        if (timeLeft === 0) {
            setTimeLeft(initialTime);
        }
        setIsActive(!isActive);
    };

    const resetTimer = () => {
        setIsActive(false);
        setTimeLeft(initialTime);
    };

    const adjustTime = (minutes) => {
        if (isActive) return;
        const newTime = Math.max(60, Math.min(180 * 60, initialTime + minutes * 60));
        setInitialTime(newTime);
        setTimeLeft(newTime);
    };

    const handleLogSession = async () => {
        const token = localStorage.getItem('token');
        try {
            const durationMins = Math.round(initialTime / 60);

            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/log`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId: JSON.parse(localStorage.getItem('user'))._id,
                    habitId: selectedHabitId,
                    duration: durationMins,
                    note: "Focus Session"
                })
            });

            if (response.ok) {
                toast.success(`Logged ${durationMins}m focus session! 🔥`);
                if (audioRef.current) audioRef.current.pause();
                navigate('/dashboard');
            } else {
                const err = await response.json();
                toast.error(err.message || "Failed to log session");
            }
        } catch (error) {
            console.error("Error logging session", error);
            toast.error("Network error");
        }
    };

    return (
        <div className="min-h-screen bg-[#fffcf4] dark:bg-[#090d16] text-[#002a20] dark:text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans transition-colors duration-300">
            
            {/* Minimal Content Wrapper Container */}
            <div className="w-full max-w-sm flex flex-col items-center space-y-10">

                {/* Header Section */}
                <div className="w-full flex justify-between items-center">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="text-[#002a20]/50 dark:text-slate-400 hover:text-[#002a20] dark:hover:text-white transition-colors p-2.5 bg-white dark:bg-[#131a26] border border-[#002a20]/5 dark:border-slate-800/60 shadow-sm rounded-xl"
                        aria-label="Back to dashboard"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <h1 className="text-xs font-bold tracking-[0.2em] text-[#002a20]/40 dark:text-slate-500 uppercase">
                        Focus Session
                    </h1>

                    <div className="w-[42px] h-[42px]" /> {/* Layout Balance Spacer */}
                </div>

                {/* Configurations Control Deck */}
                <div className="w-full space-y-4">
                    
                    {/* Focus Target Custom Dropdown Container */}
                    <div className="bg-white dark:bg-[#131a26] border border-[#002a20]/10 dark:border-slate-800/80 rounded-2xl p-4 relative shadow-sm transition-all duration-200">
                        <span className="absolute -top-2 left-4 px-2 bg-[#fffcf4] dark:bg-[#090d16] text-[10px] text-[#002a20]/50 dark:text-slate-400 font-bold uppercase tracking-wider transition-colors">
                            Focus Target
                        </span>
                        
                        <div className="relative w-full flex items-center mt-1">
                            <select
                                value={selectedHabitId}
                                onChange={(e) => setSelectedHabitId(e.target.value)}
                                className="w-full bg-transparent text-sm text-[#002a20] dark:text-slate-200 pr-8 focus:outline-none font-semibold appearance-none cursor-pointer hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                                disabled={isActive}
                            >
                                <option value="" disabled className="bg-white dark:bg-[#131a26] text-slate-400">Select an active objective...</option>
                                {habits.map(habit => (
                                    <option key={habit._id} value={habit._id} className="bg-white dark:bg-[#131a26] text-[#002a20] dark:text-slate-200">
                                        {habit.title}
                                    </option>
                                ))}
                            </select>
                            
                            <div className="absolute right-0 pointer-events-none text-[#002a20]/40 dark:text-slate-500">
                                <ChevronDown size={16} />
                            </div>
                        </div>
                    </div>

                    {/* Soundscape Control Card */}
                    <div className={`flex items-center justify-between bg-white dark:bg-[#131a26] border rounded-2xl p-4 shadow-sm transition-all duration-300 ${
                        isSoundOn 
                            ? 'border-emerald-600/20 bg-emerald-50/10 dark:border-emerald-500/20 dark:bg-emerald-950/10' 
                            : 'border-[#002a20]/10 dark:border-slate-800/80'
                    }`}>
                        <div className="flex items-center gap-4 w-full">
                            <button
                                onClick={() => setIsSoundOn(!isSoundOn)}
                                className={`p-2.5 rounded-xl transition-all shrink-0 ${
                                    isSoundOn 
                                        ? 'bg-[#002a20] dark:bg-emerald-600 text-white shadow-sm' 
                                        : 'bg-[#002a20]/5 dark:bg-slate-800/60 text-[#002a20]/50 dark:text-slate-400 hover:text-[#002a20] dark:hover:text-slate-200'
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
                                            <option key={sound} value={sound} className="bg-white dark:bg-[#131a26]">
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
                </div>

                {/* Display Area */}
                <div className="relative group w-full flex flex-col items-center py-4">
                    {/* Floating Fine Adjustment Parameters */}
                    {!isActive && (
                        <div className="absolute -left-12 top-1/2 -translate-y-1/2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hidden sm:flex">
                            <button 
                                onClick={() => adjustTime(5)} 
                                className="p-2 bg-white dark:bg-[#131a26] border border-[#002a20]/5 dark:border-slate-800 hover:bg-[#002a20]/5 dark:hover:bg-slate-700 rounded-xl text-emerald-600 dark:text-emerald-400 shadow-sm transition-colors"
                                title="Increase 5 mins"
                            >
                                <Plus size={16} />
                            </button>
                            <button 
                                onClick={() => adjustTime(-5)} 
                                className="p-2 bg-white dark:bg-[#131a26] border border-[#002a20]/5 dark:border-slate-800 hover:bg-[#002a20]/5 dark:hover:bg-slate-700 rounded-xl text-rose-600 dark:text-rose-400 shadow-sm transition-colors"
                                title="Decrease 5 mins"
                            >
                                <Minus size={16} />
                            </button>
                        </div>
                    )}

                    {/* Numeric Digital Stream Container */}
                    <div className="text-[6.5rem] select-none tracking-tight font-extralight text-[#002a20] dark:text-slate-100 tabular-nums leading-none">
                        <AnimatedTimer time={timeLeft} />
                    </div>

                    {!isActive && (
                        <div className="text-center text-[#002a20]/50 dark:text-slate-400 text-xs font-semibold uppercase tracking-widest mt-4">
                            {initialTime / 60} Minutes Set
                        </div>
                    )}
                </div>

                {/* Secondary Hardware Execution Layout */}
                <div className="flex items-center space-x-6">
                    <button
                        onClick={resetTimer}
                        className="p-3.5 rounded-2xl bg-white dark:bg-[#131a26] border border-[#002a20]/10 dark:border-slate-800 text-[#002a20]/50 dark:text-slate-400 hover:text-[#002a20] dark:hover:text-slate-200 hover:shadow-sm transition-all"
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

                {/* Subtext Operational Status Banner */}
                <div className="h-4 flex items-center justify-center">
                    <p className="text-[#002a20]/40 dark:text-slate-500 text-xs tracking-wider text-center">
                        {isActive
                            ? <span className="animate-pulse text-emerald-700 dark:text-emerald-400 font-semibold">Active focus state online...</span>
                            : "System ready to engage."}
                    </p>
                </div>

            </div>
        </div>
    );
};

export default FocusMode;