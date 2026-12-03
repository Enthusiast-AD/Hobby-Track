import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
    Check,
    ChevronDown,
    Minus,
    Pause,
    Play,
    Plus,
    RotateCcw,
    Volume2,
    VolumeX,
} from "lucide-react";
import { BorderBeam } from "border-beam";
import { TextMorph } from "torph/react";
import { toast } from "react-hot-toast";
import AppShell from "../components/AppShell";
import AnimatedTimer from "../components/AnimatedDigit";
import { apiRequest, getLocalDate } from "../lib/api";

const SOUND_OPTIONS = [
    { id: "Silent", label: "Silent", src: null },
    { id: "Light Rain", label: "Light Rain", src: "/sounds/light-rain.mp3" },
    { id: "Rain on Leaves", label: "Leaves", src: "/sounds/rain-on-leaves.mp3" },
    { id: "Rain on Window", label: "Window", src: "/sounds/rain-on-window.mp3" },
    { id: "River", label: "River", src: "/sounds/river.mp3" },
];

const DIAL_SIZE = 300;
const DIAL_CENTER = DIAL_SIZE / 2;
const DIAL_RADIUS = 122;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

export default function FocusMode({ user, onLogout }) {
    const location = useLocation();

    const [initialTime, setInitialTime] = useState(25 * 60);
    const [timeLeft, setTimeLeft] = useState(25 * 60);
    const [isActive, setIsActive] = useState(false);
    const [targetEndTime, setTargetEndTime] = useState(null);
    const [statusLabel, setStatusLabel] = useState("Ready");

    const [habits, setHabits] = useState([]);
    const [selectedHabitId, setSelectedHabitId] = useState("");
    const [pickerOpen, setPickerOpen] = useState(false);

    const [selectedSound, setSelectedSound] = useState("Silent");
    const [volume, setVolume] = useState(0.55);
    const [focusStats, setFocusStats] = useState(null);

    const targetEndRef = useRef(null);
    const isActiveRef = useRef(false);
    const initialTimeRef = useRef(25 * 60);
    const habitIdRef = useRef("");
    const audioRef = useRef(null);
    const pickerRef = useRef(null);

    useEffect(() => {
        initialTimeRef.current = initialTime;
    }, [initialTime]);

    useEffect(() => {
        habitIdRef.current = selectedHabitId;
    }, [selectedHabitId]);

    useEffect(() => {
        const onOutside = (e) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target)) {
                setPickerOpen(false);
            }
        };
        if (pickerOpen) document.addEventListener("mousedown", onOutside);
        return () => document.removeEventListener("mousedown", onOutside);
    }, [pickerOpen]);

    const fetchFocusStats = useCallback(async () => {
        try {
            const data = await apiRequest("/activity/focus-stats");
            setFocusStats(data);
        } catch {
            // ignore
        }
    }, []);

    const handleLogSession = useCallback(
        async (overrideSecs, overrideHabitId) => {
            const habitToLog = overrideHabitId || habitIdRef.current;
            const totalSecs = overrideSecs || initialTimeRef.current;
            const durationMins = Math.max(1, Math.round(totalSecs / 60));
            if (!habitToLog) return;

            try {
                const localTimeStr = new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                });
                await apiRequest("/activity/log", {
                    method: "POST",
                    body: {
                        habitId: habitToLog,
                        duration: durationMins,
                        note: `Focus session (${localTimeStr})`,
                        localDate: getLocalDate(),
                    },
                });
                setStatusLabel(`Logged ${durationMins}m`);
                toast.success(`Logged ${durationMins}m focus session`);
                await fetchFocusStats();
            } catch (err) {
                toast.error(err.message || "Failed to log session");
            }
        },
        [fetchFocusStats]
    );

    useEffect(() => {
        let cancelled = false;
        const init = async () => {
            try {
                const [list, statsRes] = await Promise.all([
                    apiRequest(`/habits?archived=false&localDate=${getLocalDate()}`),
                    apiRequest("/activity/focus-stats").catch(() => null),
                ]);
                if (cancelled) return;

                const active = (Array.isArray(list) ? list : []).filter(
                    (h) => !h.completedToday || location.state?.habitId === h._id
                );
                setHabits(active);
                if (statsRes) setFocusStats(statsRes);

                if (location.state?.habitId) {
                    setSelectedHabitId(location.state.habitId);
                } else if (active.length > 0 && !habitIdRef.current) {
                    setSelectedHabitId(active[0]._id);
                }
            } catch {
                // ignore
            }
        };
        init();
        return () => {
            cancelled = true;
        };
    }, [location.state?.habitId]);

    useEffect(() => {
        audioRef.current = new Audio();
        audioRef.current.loop = true;
        return () => {
            audioRef.current?.pause();
            audioRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (!audioRef.current) return;
        audioRef.current.volume = volume;
    }, [volume]);

    useEffect(() => {
        if (!audioRef.current) return;
        const soundObj = SOUND_OPTIONS.find((s) => s.id === selectedSound);
        if (!soundObj?.src || !isActive || timeLeft <= 0) {
            audioRef.current.pause();
            return;
        }
        if (!audioRef.current.src.endsWith(soundObj.src)) {
            audioRef.current.src = soundObj.src;
        }
        audioRef.current.volume = volume;
        audioRef.current.play().catch(() => {});
    }, [selectedSound, isActive, timeLeft, volume]);

    useEffect(() => {
        if (!isActive || !targetEndTime) return undefined;
        const tick = () => {
            if (!isActiveRef.current || !targetEndRef.current) return;
            const rem = Math.max(0, Math.ceil((targetEndRef.current - Date.now()) / 1000));
            setTimeLeft(rem);
            if (rem <= 0) {
                isActiveRef.current = false;
                targetEndRef.current = null;
                setIsActive(false);
                setTargetEndTime(null);
                audioRef.current?.pause();
                handleLogSession();
            }
        };
        tick();
        const id = setInterval(tick, 250);
        return () => clearInterval(id);
    }, [isActive, targetEndTime, handleLogSession]);

    const toggleTimer = useCallback(() => {
        if (!selectedHabitId) {
            toast.error("Select a target habit first");
            return;
        }
        if (isActiveRef.current) {
            const rem = targetEndRef.current
                ? Math.max(0, Math.ceil((targetEndRef.current - Date.now()) / 1000))
                : timeLeft;
            setTimeLeft(rem);
            isActiveRef.current = false;
            targetEndRef.current = null;
            setIsActive(false);
            setTargetEndTime(null);
            setStatusLabel("Paused");
        } else {
            const rem = timeLeft === 0 ? initialTime : timeLeft;
            if (timeLeft === 0) setTimeLeft(initialTime);
            const end = Date.now() + rem * 1000;
            targetEndRef.current = end;
            isActiveRef.current = true;
            setTargetEndTime(end);
            setIsActive(true);
            setPickerOpen(false);
            setStatusLabel("Focusing");
        }
    }, [selectedHabitId, timeLeft, initialTime]);

    const resetTimer = useCallback(() => {
        isActiveRef.current = false;
        targetEndRef.current = null;
        setIsActive(false);
        setTargetEndTime(null);
        setTimeLeft(initialTime);
        setStatusLabel("Ready");
    }, [initialTime]);

    const finishEarly = useCallback(() => {
        if (timeLeft >= initialTime) return;
        const elapsed = Math.max(60, initialTime - timeLeft);
        resetTimer();
        handleLogSession(elapsed);
    }, [timeLeft, initialTime, resetTimer, handleLogSession]);

    useEffect(() => {
        const onKey = (e) => {
            if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target?.tagName)) return;
            if (e.code === "Space") {
                e.preventDefault();
                toggleTimer();
            } else if (e.key.toLowerCase() === "r") {
                e.preventDefault();
                resetTimer();
            } else if (e.key.toLowerCase() === "l") {
                e.preventDefault();
                finishEarly();
            } else if (e.key.toLowerCase() === "m") {
                e.preventDefault();
                setSelectedSound((prev) => (prev === "Silent" ? "Light Rain" : "Silent"));
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [toggleTimer, resetTimer, finishEarly]);

    const selectedHabit = habits.find((h) => h._id === selectedHabitId) || null;
    const progress =
        initialTime > 0 ? Math.min(1, Math.max(0, (initialTime - timeLeft) / initialTime)) : 0;
    const strokeOffset = DIAL_CIRCUMFERENCE * (1 - progress);

    const dialTicks = useMemo(() => {
        return Array.from({ length: 60 }, (_, idx) => {
            const angle = ((idx * 6 - 90) * Math.PI) / 180;
            const isMajor = idx % 5 === 0;
            const r1 = isMajor ? 138 : 141;
            const r2 = 146;
            return {
                idx,
                x1: DIAL_CENTER + r1 * Math.cos(angle),
                y1: DIAL_CENTER + r1 * Math.sin(angle),
                x2: DIAL_CENTER + r2 * Math.cos(angle),
                y2: DIAL_CENTER + r2 * Math.sin(angle),
                isMajor,
            };
        });
    }, []);

    return (
        <AppShell user={user} onLogout={onLogout}>
            <div className="space-y-8">
                {/* Page Header + Custom Habit Picker */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="font-heading text-3xl font-bold text-white">
                            Focus Timer
                        </h1>
                        <p className="text-sm text-slate-400 mt-1">
                            Uninterrupted work blocks that log straight to your consistency matrix.
                        </p>
                    </div>

                    {/* Custom Habit Selector Popover */}
                    <div className="relative" ref={pickerRef}>
                        <button
                            type="button"
                            disabled={isActive}
                            onClick={() => !isActive && setPickerOpen((p) => !p)}
                            className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl commit-surface hover:border-white/20 text-xs font-medium text-white min-w-[220px] justify-between t-press cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            <span className="inline-flex items-center gap-2 truncate">
                                <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{
                                        backgroundColor: selectedHabit?.color || "#3b82f6",
                                    }}
                                />
                                <span className="truncate">
                                    {selectedHabit
                                        ? selectedHabit.title
                                        : habits.length === 0
                                        ? "No active habits"
                                        : "Select target habit"}
                                </span>
                            </span>
                            <ChevronDown size={14} className="text-slate-400 shrink-0" />
                        </button>

                        {pickerOpen && (
                            <div className="t-dropdown absolute right-0 top-12 w-72 commit-surface-elevated rounded-xl p-1.5 shadow-2xl z-40 space-y-0.5 max-h-64 overflow-y-auto">
                                {habits.length === 0 ? (
                                    <div className="px-3 py-3 text-xs text-slate-400">
                                        Create an active habit on your dashboard first.
                                    </div>
                                ) : (
                                    habits.map((h) => (
                                        <button
                                            key={h._id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedHabitId(h._id);
                                                setPickerOpen(false);
                                            }}
                                            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-left cursor-pointer ${
                                                h._id === selectedHabitId
                                                    ? "bg-blue-500/15 text-white"
                                                    : "text-slate-300 hover:bg-white/[0.06]"
                                            }`}
                                        >
                                            <span className="inline-flex items-center gap-2 min-w-0">
                                                <span
                                                    className="w-2 h-2 rounded-full shrink-0"
                                                    style={{
                                                        backgroundColor: h.color || "#3b82f6",
                                                    }}
                                                />
                                                <span className="truncate">{h.title}</span>
                                            </span>
                                            {h._id === selectedHabitId && (
                                                <Check size={13} className="text-blue-300 shrink-0" />
                                            )}
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Center Focal Stage Card */}
                <BorderBeam
                    colorVariant="ice"
                    size="md"
                    theme="dark"
                    active={isActive}
                    strength={0.65}
                    duration={4}
                    borderRadius={24}
                    className="w-full block"
                >
                    <div className="commit-surface-elevated rounded-[24px] p-6 sm:p-10 flex flex-col items-center space-y-7">
                        {/* Precision 300px SVG Radial Dial */}
                        <div className="relative w-[270px] h-[270px] sm:w-[300px] sm:h-[300px] flex items-center justify-center select-none">
                            <svg
                                viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
                                className="w-full h-full"
                            >
                                <defs>
                                    <linearGradient
                                        id="focusArcGradient"
                                        x1="0%"
                                        y1="0%"
                                        x2="100%"
                                        y2="100%"
                                    >
                                        <stop offset="0%" stopColor="#93c5fd" />
                                        <stop offset="55%" stopColor="#3b82f6" />
                                        <stop offset="100%" stopColor="#1d4ed8" />
                                    </linearGradient>
                                </defs>

                                {/* 60 Perimeter Tick Marks */}
                                {dialTicks.map((t) => {
                                    const activeTick = t.idx / 60 <= progress;
                                    return (
                                        <line
                                            key={t.idx}
                                            x1={t.x1}
                                            y1={t.y1}
                                            x2={t.x2}
                                            y2={t.y2}
                                            stroke={
                                                activeTick
                                                    ? "#60a5fa"
                                                    : t.isMajor
                                                    ? "rgba(255,255,255,0.22)"
                                                    : "rgba(255,255,255,0.08)"
                                            }
                                            strokeWidth={t.isMajor ? 1.5 : 1}
                                            strokeLinecap="round"
                                        />
                                    );
                                })}

                                {/* Track Ring */}
                                <circle
                                    cx={DIAL_CENTER}
                                    cy={DIAL_CENTER}
                                    r={DIAL_RADIUS}
                                    fill="none"
                                    stroke="rgba(255,255,255,0.06)"
                                    strokeWidth="6"
                                />

                                {/* Progress Arc */}
                                <circle
                                    cx={DIAL_CENTER}
                                    cy={DIAL_CENTER}
                                    r={DIAL_RADIUS}
                                    fill="none"
                                    stroke="url(#focusArcGradient)"
                                    strokeWidth="6"
                                    strokeLinecap="round"
                                    strokeDasharray={DIAL_CIRCUMFERENCE}
                                    strokeDashoffset={strokeOffset}
                                    transform={`rotate(-90 ${DIAL_CENTER} ${DIAL_CENTER})`}
                                    style={{
                                        transition: "stroke-dashoffset 280ms linear",
                                        filter: isActive
                                            ? "drop-shadow(0 0 10px rgba(59,130,246,0.45))"
                                            : "none",
                                    }}
                                />
                            </svg>

                            {/* Centered Readout */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-300 mb-2">
                                    <TextMorph>{statusLabel}</TextMorph>
                                </span>

                                <AnimatedTimer time={timeLeft} />

                                <span className="font-mono text-[11px] text-slate-400 mt-3 truncate max-w-[180px]">
                                    {selectedHabit
                                        ? `${selectedHabit.title} · ${Math.round(initialTime / 60)}m`
                                        : `${Math.round(initialTime / 60)}m target`}
                                </span>
                            </div>
                        </div>

                        {/* Duration Presets */}
                        <div
                            className={`flex items-center justify-center gap-2 flex-wrap transition-opacity duration-200 ${
                                isActive ? "opacity-35 pointer-events-none" : "opacity-100"
                            }`}
                        >
                            {[15, 25, 45, 60].map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    disabled={isActive}
                                    onClick={() => {
                                        setInitialTime(m * 60);
                                        setTimeLeft(m * 60);
                                    }}
                                    className={`px-3.5 py-1.5 rounded-lg font-mono text-xs t-press cursor-pointer ${
                                        Math.round(initialTime / 60) === m
                                            ? "bg-white text-[#04060b] font-semibold"
                                            : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] border border-white/[0.08]"
                                    }`}
                                >
                                    {m}m
                                </button>
                            ))}
                            <button
                                type="button"
                                disabled={isActive}
                                onClick={() => {
                                    const next = Math.max(60, initialTime - 300);
                                    setInitialTime(next);
                                    setTimeLeft(next);
                                }}
                                className="p-1.5 rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-300 hover:text-white cursor-pointer"
                                aria-label="Decrease 5 minutes"
                            >
                                <Minus size={14} />
                            </button>
                            <button
                                type="button"
                                disabled={isActive}
                                onClick={() => {
                                    const next = Math.min(180 * 60, initialTime + 300);
                                    setInitialTime(next);
                                    setTimeLeft(next);
                                }}
                                className="p-1.5 rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-300 hover:text-white cursor-pointer"
                                aria-label="Increase 5 minutes"
                            >
                                <Plus size={14} />
                            </button>
                        </div>

                        {/* Transport Controls */}
                        <div className="flex items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={resetTimer}
                                className="p-3 rounded-xl border border-white/[0.12] bg-white/[0.04] text-slate-300 hover:text-white t-press cursor-pointer"
                                title="Reset (R)"
                                aria-label="Reset timer"
                            >
                                <RotateCcw size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={toggleTimer}
                                className="px-8 py-3 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-sm font-semibold inline-flex items-center gap-2 t-press cursor-pointer"
                            >
                                {isActive ? <Pause size={16} /> : <Play size={16} />}
                                <TextMorph>{isActive ? "Pause" : "Start focus"}</TextMorph>
                            </button>

                            {timeLeft < initialTime && (
                                <button
                                    type="button"
                                    onClick={finishEarly}
                                    className="px-4 py-3 rounded-xl border border-blue-400/30 bg-blue-500/15 text-blue-200 hover:bg-blue-500/25 text-xs font-medium inline-flex items-center gap-1.5 t-press cursor-pointer"
                                    title="Log elapsed minutes now (L)"
                                >
                                    <Check size={15} />
                                    <span>Log now</span>
                                </button>
                            )}
                        </div>

                        {/* Ambient Soundscape Bar */}
                        <div className="w-full pt-5 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {SOUND_OPTIONS.map((opt) => {
                                    const active = selectedSound === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setSelectedSound(opt.id)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium t-press cursor-pointer ${
                                                active
                                                    ? "bg-blue-500/20 text-blue-200 border border-blue-400/35"
                                                    : "bg-white/[0.04] text-slate-400 hover:text-white border border-white/[0.07]"
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                                {selectedSound === "Silent" ? (
                                    <VolumeX size={14} className="text-slate-500" />
                                ) : (
                                    <Volume2 size={14} className="text-blue-300" />
                                )}
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.05"
                                    value={volume}
                                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                                    aria-label="Ambient volume"
                                    className="w-24 accent-blue-400 cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>
                </BorderBeam>

                {/* Focus Summary & Recent Sessions */}
                <div className="grid md:grid-cols-12 gap-5">
                    <div className="md:col-span-5 commit-surface rounded-2xl p-5 space-y-5">
                        <div className="grid grid-cols-2 gap-4 pb-4 border-b border-white/[0.08]">
                            <div>
                                <span className="text-xs text-slate-400 block">Total focus</span>
                                <span className="font-mono text-2xl font-bold text-white mt-1 block">
                                    {focusStats?.totalFocusHours || "0.0"}h
                                </span>
                            </div>
                            <div>
                                <span className="text-xs text-slate-400 block">Sessions</span>
                                <span className="font-mono text-2xl font-bold text-blue-300 mt-1 block">
                                    {focusStats?.totalSessions || 0}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h2 className="font-heading text-sm font-semibold text-white">
                                Breakdown by habit
                            </h2>
                            {focusStats?.habitStats?.length > 0 ? (
                                focusStats.habitStats.slice(0, 4).map((h) => {
                                    const maxMins = Math.max(
                                        1,
                                        focusStats.habitStats[0]?.totalMinutes || 1
                                    );
                                    const pct = Math.round((h.totalMinutes / maxMins) * 100);
                                    return (
                                        <div key={h.habitId} className="space-y-1">
                                            <div className="flex justify-between text-xs">
                                                <span className="text-slate-200 truncate pr-2">
                                                    {h.title}
                                                </span>
                                                <span className="font-mono text-blue-300 shrink-0">
                                                    {h.totalHours}h
                                                </span>
                                            </div>
                                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                                <div
                                                    className="h-full rounded-full"
                                                    style={{
                                                        width: `${pct}%`,
                                                        backgroundColor: h.color || "#3b82f6",
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="text-xs text-slate-400">
                                    Complete a session to build per-habit focus totals.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="md:col-span-7 commit-surface rounded-2xl p-5 space-y-3">
                        <h2 className="font-heading text-sm font-semibold text-white">
                            Recent sessions
                        </h2>
                        {focusStats?.recentSessions?.length > 0 ? (
                            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                                {focusStats.recentSessions.map((s) => (
                                    <div
                                        key={s._id}
                                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span
                                                className="w-2 h-2 rounded-full shrink-0"
                                                style={{ backgroundColor: s.habitColor }}
                                            />
                                            <div className="min-w-0">
                                                <p className="text-slate-200 font-medium truncate">
                                                    {s.habitTitle}
                                                </p>
                                                <p className="text-[11px] text-slate-500 truncate">
                                                    {new Date(s.date).toLocaleDateString("en-US", {
                                                        month: "short",
                                                        day: "numeric",
                                                    })}
                                                    {s.note ? ` · ${s.note}` : ""}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="font-mono text-blue-300 shrink-0 ml-3">
                                            {s.durationMinutes}m
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400">
                                Completed timer sessions appear here.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
