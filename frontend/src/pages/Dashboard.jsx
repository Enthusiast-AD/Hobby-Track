import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Archive, ArrowRight, BarChart3, HelpCircle, Plus, Snowflake, X } from "lucide-react";
import { BorderBeam } from "border-beam";
import { TextMorph } from "torph/react";
import AppShell from "../components/AppShell";
import ContributionGraph from "../components/ContributionGraph";
import HabitCard, { HabitCardSkeleton } from "../components/HabitCard";
import HabitForm from "../components/HabitForm";
import ConfirmModal from "../components/ConfirmModal";
import ReflectionModal from "../components/ReflectionModal";
import HowItWorksModal from "../components/HowItWorksModal";
import { apiRequest, getLocalDate } from "../lib/api";
import {
    dismissDropBanner,
    getActiveDropWindow,
    isDropBannerDismissed,
} from "../utils/wrappedSchedule";

export default function Dashboard({ user, onLogout }) {
    const [habits, setHabits] = useState([]);
    const [tabCounts, setTabCounts] = useState({ active: 0, archived: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("active");
    const [exitingHabits, setExitingHabits] = useState(new Set());
    const [refreshKey, setRefreshKey] = useState(0);
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [statsData, setStatsData] = useState(null);

    const [showQuickStart, setShowQuickStart] = useState(
        () => localStorage.getItem("commit_quickstart_dismissed") !== "true"
    );
    const [activeDrop, setActiveDrop] = useState(() => {
        const drop = getActiveDropWindow();
        if (!drop) return null;
        return isDropBannerDismissed(drop.type, drop.year, drop.month) ? null : drop;
    });
    const [guideOpen, setGuideOpen] = useState(false);
    const [freezingYesterday, setFreezingYesterday] = useState(false);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingHabit, setEditingHabit] = useState(null);
    const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedHabitId, setSelectedHabitId] = useState(null);

    const [isReflectionOpen, setIsReflectionOpen] = useState(false);
    const [pendingHabitId, setPendingHabitId] = useState(null);
    const [pendingHabitTitle, setPendingHabitTitle] = useState("");
    const timeoutRef = useRef(null);

    const fetchHabits = useCallback(async () => {
        setIsLoading(true);
        try {
            const localDate = getLocalDate();
            const isArchived = activeTab === "archived";
            const [currentList, otherList] = await Promise.all([
                apiRequest(`/habits?archived=${isArchived}&localDate=${localDate}`),
                apiRequest(`/habits?archived=${!isArchived}&localDate=${localDate}`).catch(
                    () => []
                ),
            ]);
            const cur = Array.isArray(currentList) ? currentList : [];
            const oth = Array.isArray(otherList) ? otherList : [];
            setHabits(cur);
            setTabCounts(
                isArchived
                    ? { active: oth.length, archived: cur.length }
                    : { active: cur.length, archived: oth.length }
            );
        } catch (err) {
            if (err.message === "UNAUTHORIZED") {
                onLogout();
            } else {
                toast.error(err.message || "Failed to load habits");
            }
        } finally {
            setIsLoading(false);
        }
    }, [activeTab, onLogout]);

    useEffect(() => {
        fetchHabits();
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [fetchHabits]);

    useEffect(() => {
        const onGlobalCheckIn = (e) => {
            const checkedId = e.detail;
            setHabits((prev) =>
                prev.map((h) => {
                    if (h._id !== checkedId) return h;
                    const nextStreak = (h.currentStreak || 0) + 1;
                    return {
                        ...h,
                        completedToday: true,
                        currentStreak: nextStreak,
                        maxStreak: Math.max(h.maxStreak || 0, nextStreak),
                        completionsCount: (h.completionsCount || 0) + 1,
                    };
                })
            );
            setRefreshKey((prev) => prev + 1);
        };

        const onGlobalOpenCreate = () => {
            setEditingHabit(null);
            setIsFormOpen(true);
        };

        window.addEventListener("habit-checked-in", onGlobalCheckIn);
        window.addEventListener("open-create-habit", onGlobalOpenCreate);
        return () => {
            window.removeEventListener("habit-checked-in", onGlobalCheckIn);
            window.removeEventListener("open-create-habit", onGlobalOpenCreate);
        };
    }, []);

    useEffect(() => {
        if (!isFormOpen) return undefined;
        const onEsc = (e) => {
            if (e.key === "Escape") setIsFormOpen(false);
        };
        window.addEventListener("keydown", onEsc);
        return () => window.removeEventListener("keydown", onEsc);
    }, [isFormOpen]);

    const animateCardExit = (id) => {
        setExitingHabits((prev) => new Set(prev).add(id));
        timeoutRef.current = setTimeout(() => {
            setHabits((prev) => prev.filter((h) => h._id !== id));
            setExitingHabits((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }, 220);
    };

    const handleArchiveToggle = async () => {
        if (!selectedHabitId) return;
        try {
            await apiRequest(`/habits/${selectedHabitId}/archive`, { method: "PATCH" });
            toast.success(
                activeTab === "active"
                    ? "Habit archived — history preserved"
                    : "Habit restored to active"
            );
            animateCardExit(selectedHabitId);
            setTabCounts((prev) =>
                activeTab === "active"
                    ? { active: Math.max(0, prev.active - 1), archived: prev.archived + 1 }
                    : { active: prev.active + 1, archived: Math.max(0, prev.archived - 1) }
            );
        } catch (err) {
            toast.error(err.message || "Failed to update habit");
        }
    };

    const handleDelete = async () => {
        if (!selectedHabitId) return;
        try {
            await apiRequest(`/habits/${selectedHabitId}`, { method: "DELETE" });
            toast.success("Habit deleted");
            animateCardExit(selectedHabitId);
            setTabCounts((prev) => ({
                ...prev,
                archived: Math.max(0, prev.archived - 1),
            }));
            setRefreshKey((prev) => prev + 1);
        } catch (err) {
            toast.error(err.message || "Failed to delete habit");
        }
    };

    const handleMarkDone = (habitId) => {
        const habit = habits.find((h) => h._id === habitId);
        if (!habit) return;
        setPendingHabitId(habitId);
        setPendingHabitTitle(habit.title);
        setIsReflectionOpen(true);
    };

    const handleUndoToday = async (habitId) => {
        try {
            const res = await apiRequest(
                `/activity/log/${habitId}/today?localDate=${getLocalDate()}`,
                { method: "DELETE" }
            );
            toast.success("Check-in undone");
            setRefreshKey((prev) => prev + 1);
            setHabits((prev) =>
                prev.map((h) =>
                    h._id === habitId
                        ? {
                              ...h,
                              completedToday: false,
                              currentStreak:
                                  res?.habit?.currentStreak ??
                                  Math.max(0, (h.currentStreak || 1) - 1),
                              completionsCount: Math.max(0, (h.completionsCount || 1) - 1),
                          }
                        : h
                )
            );
        } catch (err) {
            toast.error(err.message || "Could not undo check-in");
        }
    };

    const handleReflectionSubmit = async ({ mood, note }) => {
        try {
            await apiRequest("/activity/log", {
                method: "POST",
                body: {
                    habitId: pendingHabitId,
                    mood,
                    note,
                    localDate: getLocalDate(),
                },
            });
            toast.success("Commit logged");
            setRefreshKey((prev) => prev + 1);
            setHabits((prev) =>
                prev.map((h) => {
                    if (h._id !== pendingHabitId) return h;
                    const nextStreak = (h.currentStreak || 0) + 1;
                    return {
                        ...h,
                        completedToday: true,
                        currentStreak: nextStreak,
                        maxStreak: Math.max(h.maxStreak || 0, nextStreak),
                        completionsCount: (h.completionsCount || 0) + 1,
                    };
                })
            );
        } catch (err) {
            toast.error(err.message || "Could not log activity");
        }
    };

    const dismissQuickStart = () => {
        localStorage.setItem("commit_quickstart_dismissed", "true");
        setShowQuickStart(false);
    };

    const handleDismissDropBanner = () => {
        if (!activeDrop) return;
        dismissDropBanner(activeDrop.type, activeDrop.year, activeDrop.month);
        setActiveDrop(null);
    };

    const handleUseStreakFreeze = async () => {
        if (freezingYesterday) return;
        setFreezingYesterday(true);
        try {
            const res = await apiRequest("/activity/streak-freeze", {
                method: "POST",
                body: { localDate: getLocalDate() },
            });
            toast.success(
                `Yesterday protected (${res?.remainingThisMonth ?? 0} passes left this month)`
            );
            setRefreshKey((prev) => prev + 1);
            await fetchHabits();
        } catch (err) {
            toast.error(err.message || "Could not apply recovery pass");
        } finally {
            setFreezingYesterday(false);
        }
    };

    const dailyHabits = habits.filter((h) => h.type === "daily");
    const dailyCount = dailyHabits.length;
    const completedCount = dailyHabits.filter((h) => h.completedToday).length;
    const completionRate = dailyCount > 0 ? Math.round((completedCount / dailyCount) * 100) : 0;

    const categories = [
        "All",
        ...Array.from(new Set(habits.map((h) => h.category || "General"))),
    ];
    const filteredHabits = habits.filter(
        (h) => selectedCategory === "All" || (h.category || "General") === selectedCategory
    );

    return (
        <AppShell user={user} onLogout={onLogout}>
            <div className="space-y-7">
                {/* Top Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="font-heading text-3xl font-bold text-white">
                            Dashboard
                        </h1>
                        <p className="text-sm text-slate-400 mt-1">
                            <TextMorph>
                                {activeTab === "active"
                                    ? `${completedCount} of ${dailyCount} daily habits committed today`
                                    : `${habits.length} paused habits with history preserved`}
                            </TextMorph>
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="inline-flex p-1 rounded-xl border border-white/[0.1] bg-white/[0.04]">
                            {[
                                { id: "active", label: `Active (${tabCounts.active})` },
                                { id: "archived", label: `Archived (${tabCounts.archived})` },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setSelectedCategory("All");
                                    }}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium t-press cursor-pointer ${
                                        activeTab === tab.id
                                            ? "bg-white text-[#04060b] font-semibold"
                                            : "text-slate-400 hover:text-white"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setEditingHabit(null);
                                setIsFormOpen(true);
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer"
                        >
                            <Plus size={15} />
                            <span>New habit</span>
                        </button>
                    </div>
                </div>

                {/* Dismissible Quick-Start Bar */}
                {showQuickStart && activeTab === "active" && (
                    <div className="commit-surface rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-blue-400/20">
                        <div className="flex items-start sm:items-center gap-3 text-xs text-slate-300">
                            <HelpCircle size={16} className="text-blue-400 shrink-0 mt-0.5 sm:mt-0" />
                            <span>
                                New to Commit? Check in daily to fill your matrix, use{" "}
                                <strong className="text-white font-medium">Focus Timer</strong> for deep work, or{" "}
                                <strong className="text-white font-medium">Archive</strong> habits to pause without losing history.
                            </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button
                                type="button"
                                onClick={() => setGuideOpen(true)}
                                className="px-3 py-1.5 rounded-lg bg-blue-500/15 border border-blue-400/25 text-xs font-medium text-blue-200 hover:bg-blue-500/25 cursor-pointer"
                            >
                                How it works
                            </button>
                            <button
                                type="button"
                                onClick={dismissQuickStart}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                                aria-label="Dismiss quick start"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    </div>
                )}

                {/* Active Wrapped Drop Banner (last 7 days of month / December) */}
                {activeDrop && activeTab === "active" && (
                    <BorderBeam
                        colorVariant="ice"
                        size="md"
                        theme="dark"
                        active
                        strength={0.55}
                        duration={4.8}
                        borderRadius={16}
                        className="w-full block"
                    >
                        <div className="commit-surface-elevated rounded-2xl px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start sm:items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-blue-300 shrink-0">
                                    <BarChart3 size={16} />
                                </div>
                                <div>
                                    <p className="font-heading text-sm font-semibold text-white">
                                        {activeDrop.title}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {activeDrop.subtitle}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                <Link
                                    to={`/wrapped?launch=${activeDrop.type}`}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press"
                                >
                                    <span>Unseal Wrapped</span>
                                    <ArrowRight size={13} />
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleDismissDropBanner}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                                    aria-label="Dismiss Wrapped drop banner"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                    </BorderBeam>
                )}

                {/* Streak Freeze / Recovery Pass Banner */}
                {activeTab === "active" && statsData?.streakFreeze?.canRecoverYesterday && (
                    <div className="commit-surface rounded-2xl px-4 py-3.5 sm:px-5 border-sky-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 t-panel-enter">
                        <div className="flex items-start sm:items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
                                <Snowflake size={16} />
                            </div>
                            <div>
                                <p className="font-heading text-sm font-semibold text-white">
                                    Protect your {statsData.streakFreeze.atRiskStreak}-day streak
                                </p>
                                <p className="text-xs text-slate-400">
                                    Yesterday ({statsData.streakFreeze.yesterdayDate}) had no commits. Apply a recovery pass to bridge the gap without faking logs ({statsData.streakFreeze.remainingThisMonth}/{statsData.streakFreeze.allowance} left this month).
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            disabled={freezingYesterday}
                            onClick={handleUseStreakFreeze}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-sky-400/15 border border-sky-300/35 hover:bg-sky-400/25 text-xs font-semibold text-sky-100 t-press cursor-pointer shrink-0 self-end sm:self-center disabled:opacity-60"
                        >
                            <Snowflake size={13} />
                            <span>
                                {freezingYesterday ? "Applying..." : "Use recovery pass"}
                            </span>
                        </button>
                    </div>
                )}

                {/* Precision Metric Row */}
                {activeTab === "active" && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="commit-surface rounded-2xl p-4 flex items-center justify-between">
                            <div>
                                <span className="text-xs text-slate-400 block">Today</span>
                                <span className="font-mono text-2xl font-bold text-white mt-1 block">
                                    <TextMorph>{`${completionRate}%`}</TextMorph>
                                </span>
                                <span className="text-[11px] font-mono text-slate-500">
                                    {completedCount}/{dailyCount} daily
                                </span>
                            </div>
                            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                                <circle
                                    cx="24"
                                    cy="24"
                                    r="19"
                                    stroke="rgba(255,255,255,0.08)"
                                    strokeWidth="4"
                                    fill="none"
                                />
                                <circle
                                    cx="24"
                                    cy="24"
                                    r="19"
                                    stroke="#3b82f6"
                                    strokeWidth="4"
                                    fill="none"
                                    strokeLinecap="round"
                                    strokeDasharray={2 * Math.PI * 19}
                                    strokeDashoffset={
                                        2 * Math.PI * 19 -
                                        (completionRate / 100) * (2 * Math.PI * 19)
                                    }
                                    className="transition-all duration-500"
                                />
                            </svg>
                        </div>

                        <div className="commit-surface rounded-2xl p-4">
                            <span className="text-xs text-slate-400 block">Current streak</span>
                            <span className="font-mono text-2xl font-bold text-blue-300 mt-1 block">
                                <TextMorph>{`${statsData?.streaks?.current || 0}d`}</TextMorph>
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                                {statsData?.streakFreeze
                                    ? statsData.streakFreeze.yesterdayFrozen
                                        ? `Yesterday frozen · ${statsData.streakFreeze.remainingThisMonth}/${statsData.streakFreeze.allowance} left`
                                        : `${statsData.streakFreeze.remainingThisMonth}/${statsData.streakFreeze.allowance} recovery passes`
                                    : "Consecutive days"}
                            </span>
                        </div>

                        <div className="commit-surface rounded-2xl p-4">
                            <span className="text-xs text-slate-400 block">Best streak</span>
                            <span className="font-mono text-2xl font-bold text-white mt-1 block">
                                <TextMorph>{`${statsData?.streaks?.max || 0}d`}</TextMorph>
                            </span>
                            <span className="text-[11px] text-slate-500">Personal record</span>
                        </div>

                        <div className="commit-surface rounded-2xl p-4">
                            <span className="text-xs text-slate-400 block">Active days</span>
                            <span className="font-mono text-2xl font-bold text-white mt-1 block">
                                <TextMorph numbers>{statsData?.activeDays || 0}</TextMorph>
                            </span>
                            <span className="text-[11px] text-slate-500">Last 12 months</span>
                        </div>
                    </div>
                )}

                {/* Archived Explanation Banner */}
                {activeTab === "archived" && (
                    <div className="commit-surface rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 border-blue-400/20">
                        <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-blue-300 shrink-0">
                            <Archive size={16} />
                        </div>
                        <div className="space-y-1">
                            <h2 className="font-heading text-sm font-semibold text-white">
                                Archived habits are paused, not erased
                            </h2>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                Paused habits stay out of your daily goal while keeping all historical commits on your contribution matrix. Restore any habit to resume tracking, or delete permanently to erase its history.
                            </p>
                        </div>
                    </div>
                )}

                {/* Contribution Matrix */}
                {activeTab === "active" && (
                    <div className="commit-surface rounded-2xl p-5 sm:p-6">
                        <ContributionGraph
                            userId={user._id}
                            refreshKey={refreshKey}
                            joinedAt={user.createdAt}
                            onStatsLoaded={setStatsData}
                        />
                    </div>
                )}

                {/* Category Filter */}
                {!isLoading && habits.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-1">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium t-press cursor-pointer whitespace-nowrap ${
                                    selectedCategory === cat
                                        ? "bg-white text-[#04060b] font-semibold"
                                        : "bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] border border-white/[0.08]"
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                )}

                {/* Habits Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {isLoading
                        ? [...Array(6)].map((_, i) => <HabitCardSkeleton key={i} />)
                        : filteredHabits.map((habit) => (
                              <HabitCard
                                  key={habit._id}
                                  habit={habit}
                                  activeTab={activeTab}
                                  isExiting={exitingHabits.has(habit._id)}
                                  onEdit={(h) => {
                                      setEditingHabit(h);
                                      setIsFormOpen(true);
                                  }}
                                  onArchive={(id) => {
                                      setSelectedHabitId(id);
                                      setIsArchiveModalOpen(true);
                                  }}
                                  onDelete={(id) => {
                                      setSelectedHabitId(id);
                                      setIsDeleteModalOpen(true);
                                  }}
                                  onMarkDone={handleMarkDone}
                                  onUndoToday={handleUndoToday}
                              />
                          ))}
                </div>

                {!isLoading && habits.length === 0 && (
                    <div className="commit-surface rounded-2xl p-12 text-center space-y-3">
                        <div className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center mx-auto text-slate-400">
                            {activeTab === "active" ? <Plus size={20} /> : <Archive size={20} />}
                        </div>
                        <p className="font-heading text-lg font-semibold text-white">
                            {activeTab === "active"
                                ? "No active habits yet"
                                : "No archived habits"}
                        </p>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                            {activeTab === "active"
                                ? "Create a habit here or run `commit add` from your terminal."
                                : "When you archive a habit, it appears here so you can restore it anytime."}
                        </p>
                    </div>
                )}
            </div>

            {/* Linear-Style Create / Edit Habit Modal */}
            {isFormOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/70 backdrop-blur-sm"
                    onClick={() => setIsFormOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="t-modal commit-surface-elevated rounded-2xl w-full max-w-xl shadow-2xl overflow-visible"
                    >
                        <HabitForm
                            initialHabit={editingHabit}
                            onClose={() => setIsFormOpen(false)}
                            onHabitSaved={(saved, opts = {}) => {
                                if (editingHabit) {
                                    setHabits((prev) =>
                                        prev.map((h) =>
                                            h._id === saved._id ? { ...h, ...saved } : h
                                        )
                                    );
                                } else if (saved) {
                                    setHabits((prev) => [saved, ...prev]);
                                    setTabCounts((prev) => ({
                                        ...prev,
                                        active: prev.active + 1,
                                    }));
                                } else {
                                    fetchHabits();
                                }

                                if (!opts.keepOpen) {
                                    setIsFormOpen(false);
                                    setEditingHabit(null);
                                }
                            }}
                        />
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={isArchiveModalOpen}
                onClose={() => setIsArchiveModalOpen(false)}
                onConfirm={handleArchiveToggle}
                title={activeTab === "active" ? "Archive habit?" : "Restore habit?"}
                message={
                    activeTab === "active"
                        ? "This pauses the habit from your daily list while preserving all historical commits on your matrix."
                        : "This returns the habit to your active dashboard."
                }
                confirmText={activeTab === "active" ? "Archive" : "Restore"}
            />

            <ConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDelete}
                title="Delete habit permanently?"
                message="This permanently removes the habit and all of its historical activity logs."
                confirmText="Delete"
                danger
            />

            <ReflectionModal
                isOpen={isReflectionOpen}
                onClose={() => setIsReflectionOpen(false)}
                onSave={handleReflectionSubmit}
                habitTitle={pendingHabitTitle}
            />

            <HowItWorksModal isOpen={guideOpen} onClose={() => setGuideOpen(false)} />
        </AppShell>
    );
}
