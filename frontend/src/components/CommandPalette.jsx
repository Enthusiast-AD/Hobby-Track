import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Calendar,
    Check,
    CornerDownLeft,
    LayoutDashboard,
    LogOut,
    Plus,
    Search,
    Timer,
    TrendingUp,
    User,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { apiRequest, getLocalDate } from "../lib/api";

export default function CommandPalette({ user, onLogout }) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [habits, setHabits] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const navigate = useNavigate();
    const inputRef = useRef(null);
    const listRef = useRef(null);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setIsOpen((prev) => {
                    const next = !prev;
                    if (next) {
                        setSearch("");
                        setSelectedIndex(0);
                    }
                    return next;
                });
            } else if (e.key === "Escape") {
                setIsOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    useEffect(() => {
        if (!isOpen) return undefined;
        let cancelled = false;
        const load = async () => {
            try {
                const list = await apiRequest(`/habits?archived=false&localDate=${getLocalDate()}`);
                if (!cancelled) setHabits(Array.isArray(list) ? list : []);
            } catch {
                // Silent fallback
            }
        };
        load();
        requestAnimationFrame(() => inputRef.current?.focus());
        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    useEffect(() => {
        const activeEl = listRef.current?.querySelector('[data-active="true"]');
        if (activeEl) {
            activeEl.scrollIntoView({ block: "nearest" });
        }
    }, [selectedIndex]);

    if (!user || !isOpen) return null;

    const checkInHabit = async (habit) => {
        if (habit.completedToday) {
            toast.success("Already committed today");
            return;
        }
        try {
            await apiRequest("/activity/log", {
                method: "POST",
                body: {
                    habitId: habit._id,
                    mood: "steady",
                    note: "Quick commit via command menu",
                    localDate: getLocalDate(),
                },
            });
            toast.success(`Committed: ${habit.title}`);
            setIsOpen(false);
            window.dispatchEvent(new CustomEvent("habit-checked-in", { detail: habit._id }));
        } catch (err) {
            toast.error(err.message || "Failed to commit habit");
        }
    };

    const navItems = [
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, action: () => navigate("/dashboard") },
        { id: "focus", label: "Focus timer", icon: Timer, action: () => navigate("/focus") },
        { id: "wrapped", label: "Monthly Wrapped", icon: TrendingUp, action: () => navigate("/wrapped") },
        { id: "profile", label: "Profile & CLI token", icon: User, action: () => navigate("/profile") },
    ];

    const actionItems = [
        {
            id: "new-habit",
            label: "Create new habit",
            icon: Plus,
            action: () => {
                navigate("/dashboard");
                setTimeout(() => window.dispatchEvent(new CustomEvent("open-create-habit")), 60);
            },
        },
        {
            id: "logout",
            label: "Sign out",
            icon: LogOut,
            action: () => {
                onLogout();
                navigate("/login");
            },
        },
    ];

    const q = search.toLowerCase().trim();
    const combinedItems = [
        ...navItems.filter((i) => i.label.toLowerCase().includes(q)).map((i) => ({ ...i, type: "nav" })),
        ...actionItems.filter((i) => i.label.toLowerCase().includes(q)).map((i) => ({ ...i, type: "action" })),
        ...habits
            .filter((h) => h.title.toLowerCase().includes(q))
            .map((h) => ({
                id: h._id,
                label: `Commit: ${h.title}`,
                subtitle: h.completedToday ? "Done today" : `${h.currentStreak || 0}d streak`,
                icon: Calendar,
                completed: h.completedToday,
                type: "habit",
                action: () => checkInHabit(h),
            })),
    ];

    const handleListKeyDown = (e) => {
        if (combinedItems.length === 0) return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelectedIndex((prev) => (prev + 1) % combinedItems.length);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelectedIndex((prev) => (prev - 1 + combinedItems.length) % combinedItems.length);
        } else if (e.key === "Enter") {
            e.preventDefault();
            const chosen = combinedItems[selectedIndex];
            if (chosen) {
                chosen.action();
                setIsOpen(false);
            }
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                onKeyDown={handleListKeyDown}
                className="w-full max-w-xl commit-surface-elevated rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[54vh]"
            >
                <div className="flex items-center gap-3 px-5 h-14 border-b border-white/[0.08]">
                    <Search size={16} className="text-slate-400 shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setSelectedIndex(0);
                        }}
                        placeholder="Type a command or search habits..."
                        className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                    <kbd className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/[0.07] text-slate-400">
                        ESC
                    </kbd>
                </div>

                <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-0.5">
                    {combinedItems.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                            No matching commands or habits.
                        </div>
                    ) : (
                        combinedItems.map((item, idx) => {
                            const Icon = item.icon;
                            const active = idx === selectedIndex;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    data-active={active}
                                    onClick={() => {
                                        item.action();
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left cursor-pointer ${
                                        active
                                            ? "bg-blue-500/20 text-white"
                                            : "text-slate-300 hover:bg-white/[0.05]"
                                    }`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Icon size={15} className={active ? "text-blue-300" : "text-slate-400"} />
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium truncate">{item.label}</p>
                                            {item.subtitle && (
                                                <p className="text-[11px] font-mono text-slate-400">
                                                    {item.subtitle}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        {item.type === "habit" && item.completed && (
                                            <Check size={14} className="text-blue-300" />
                                        )}
                                        {active && <CornerDownLeft size={13} className="text-slate-400" />}
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
