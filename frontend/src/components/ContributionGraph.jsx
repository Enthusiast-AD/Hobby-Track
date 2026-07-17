import { useEffect, useState, useRef, useMemo } from "react";
import { generateYearlyData } from "../utils/dateHelpers.js";
import {
    Flame,
    Trophy,
    Calendar,
    CheckCircle2,
    Archive,
    Target,
    X,
} from "lucide-react";

const ContributionGraph = ({ userId, refreshKey, isPublic = false, joinedAt, onStatsLoaded, showStats = true }) => {
    const [data, setData] = useState([]);
    const [streaks, setStreaks] = useState({ current: 0, max: 0 });
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedActivities, setSelectedActivities] = useState([]);
    const [isLoadingActivities, setIsLoadingActivities] = useState(false);
    const [hoveredCell, setHoveredCell] = useState(null);

    const scrollRef = useRef(null);
    const graphWrapperRef = useRef(null); // 👈 ref on the graph container

    useEffect(() => {
        if (!userId) return;

        const fetchData = async () => {
            try {
                const response = await fetch(
                    `${import.meta.env.VITE_API_URL}/api/v1/activity/stats/${userId}`
                );
                if (response.ok) {
                    const result = await response.json();
                    const statsData = result.data.stats || result.data;
                    const streaksData = result.data.streaks || { current: 0, max: 0 };

                    const yearlyData = generateYearlyData(statsData);
                    let joinedDateStr = null;
                    try {
                        if (joinedAt) {
                            joinedDateStr = new Date(joinedAt).toISOString().split('T')[0];
                        }
                    } catch (e) {
                        console.error("Error parsing joinedAt date:", joinedAt, e);
                    }

                    const filtered = joinedDateStr
                        ? yearlyData.filter((day) => day.date >= joinedDateStr)
                        : yearlyData;

                    setData(filtered);
                    setStreaks(streaksData);

                    // Compute stats immediately
                    const total = filtered.reduce((acc, d) => acc + d.count, 0);
                    const active = filtered.filter((d) => d.count > 0).length;
                    const rate = filtered.length > 0 ? Math.round((active / filtered.length) * 100) : 0;

                    if (onStatsLoaded) {
                        onStatsLoaded({
                            streaks: streaksData,
                            totalContributions: total,
                            activeDays: active,
                            completionRate: rate
                        });
                    }
                } else {
                    if (onStatsLoaded) {
                        onStatsLoaded({
                            streaks: { current: 0, max: 0 },
                            totalContributions: 0,
                            activeDays: 0,
                            completionRate: 0
                        });
                    }
                }
            } catch (error) {
                console.error("Error fetching graph:", error);
                if (onStatsLoaded) {
                    onStatsLoaded({
                        streaks: { current: 0, max: 0 },
                        totalContributions: 0,
                        activeDays: 0,
                        completionRate: 0
                    });
                }
            }
        };

        fetchData();
    }, [userId, refreshKey, onStatsLoaded]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
        }
    }, [data]);

    const { totalContributions, activeDays, completionRate } = useMemo(() => {
        const total = data.reduce((acc, d) => acc + d.count, 0);
        const active = data.filter((d) => d.count > 0).length;
        const rate = data.length > 0 ? Math.round((active / data.length) * 100) : 0;
        return { totalContributions: total, activeDays: active, completionRate: rate };
    }, [data]);

    const months = useMemo(() => {
        if (data.length === 0) return [];
        const result = [];
        let lastMonth = -1;
        data.forEach((day, index) => {
            const month = new Date(day.date).getMonth();
            const colIndex = Math.floor(index / 7);
            if (month !== lastMonth) {
                result.push({
                    name: new Date(day.date).toLocaleString("en-US", { month: "short" }),
                    colIndex,
                });
                lastMonth = month;
            }
        });
        return result;
    }, [data]);

    const handleDateClick = async (dateStr, count) => {
        if (selectedDate === dateStr) {
            setSelectedDate(null);
            setSelectedActivities([]);
            return;
        }
        setSelectedDate(dateStr);
        if (count === 0) {
            setSelectedActivities([]);
            return;
        }
        setIsLoadingActivities(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/v1/activity/date/${userId}/${dateStr}`,
                { headers: isPublic ? {} : { Authorization: `Bearer ${token}` } }
            );
            if (response.ok) {
                const result = await response.json();
                setSelectedActivities(result.data);
            }
        } catch (error) {
            console.error("Error fetching activities:", error);
        } finally {
            setIsLoadingActivities(false);
        }
    };

    // ✅ THE FIX: compute tooltip position relative to the graph wrapper element
    const handleCellMouseEnter = (e, day) => {
        if (!graphWrapperRef.current) return;
        const cellRect = e.currentTarget.getBoundingClientRect();
        const wrapperRect = graphWrapperRef.current.getBoundingClientRect();

        setHoveredCell({
            // center of cell relative to wrapper
            x: cellRect.left - wrapperRect.left + cellRect.width / 2,
            // top of cell relative to wrapper (tooltip goes above)
            y: cellRect.top - wrapperRect.top,
            count: day.count,
            date: day.date,
        });
    };

    const colorMap = {
        0: "bg-neutral-200 dark:bg-white/[0.05]",
        1: "bg-emerald-200 dark:bg-emerald-900/30",
        2: "bg-emerald-300 dark:bg-emerald-700/50",
        3: "bg-emerald-500 dark:bg-emerald-500",
        4: "bg-emerald-700 dark:bg-emerald-300",
    };

    const getIntensity = (count) => {
        if (count === 0) return 0;
        if (count <= 2) return 1;
        if (count <= 4) return 2;
        if (count <= 6) return 3;
        return 4;
    };

    return (
        <div className={showStats ? "space-y-6" : ""}>
            {showStats && (
                <div className="mb-2">
                    <p className="text-sm text-[#002a20]/60 dark:text-gray-400">
                        Daily habit completions over the last 12 months.
                    </p>
                </div>
            )}

            {/* Stats */}
            {showStats && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8">

                {/* Hero card */}
                <div className="lg:col-span-5 relative overflow-hidden rounded-[32px] border border-[#002a20]/8 dark:border-white/[0.08] bg-[#fffaf2] dark:bg-[#0B0B0B] p-7 shadow-[0_10px_30px_rgba(0,0,0,0.03)]">

                    {/* Glow */}
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-orange-500/[0.08] blur-[70px] rounded-full" />

                    <div className="relative flex flex-col justify-between h-full">

                        <div className="flex items-start justify-between">

                            <div>
                                <span className="inline-flex items-center rounded-full px-3 py-1 bg-orange-500/10 text-orange-500 text-xs font-medium mb-5">
                                    🔥 Streak
                                </span>

                                <h2 className="text-[72px] leading-none font-semibold tracking-tight text-[#002a20] dark:text-white">
                                    {streaks.current}
                                </h2>

                                <p className="text-neutral-500 dark:text-neutral-400 mt-3 text-sm">
                                    {streaks.current > 0
                                        ? "You're building momentum."
                                        : "Start your first streak today."}
                                </p>
                            </div>

                            <div className="h-16 w-16 rounded-[22px] bg-orange-500/10 border border-orange-500/10 flex items-center justify-center shrink-0">
                                <Flame
                                    size={28}
                                    className="text-orange-500"
                                />
                            </div>
                        </div>

                        {/* subtle progress */}
                        <div className="mt-8">
                            <div className="flex justify-between text-xs text-neutral-500 mb-2">
                                <span>Current progress</span>
                                <span>{streaks.current} days</span>
                            </div>

                            <div className="h-2 rounded-full bg-black/[0.04] dark:bg-white/[0.06] overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-orange-400 to-orange-500"
                                    style={{
                                        width: `${Math.min(
                                            (streaks.current /
                                                Math.max(streaks.max, 1)) *
                                            100,
                                            100
                                        )}%`,
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right stats */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">

                    {[
                        {
                            label: "Best Streak",
                            value: streaks.max,
                            icon: Trophy,
                            color:
                                "bg-yellow-500/10 text-yellow-500",
                            note: "Personal best",
                        },
                        {
                            label: "Total",
                            value: totalContributions,
                            icon: CheckCircle2,
                            color:
                                "bg-emerald-500/10 text-emerald-500",
                            note: "Habit completions",
                        },
                        {
                            label: "Active Days",
                            value: activeDays,
                            icon: Calendar,
                            color:
                                "bg-blue-500/10 text-blue-500",
                            note: "Days with activity",
                        },
                        {
                            label: "Consistency",
                            value: `${completionRate}%`,
                            icon: Target,
                            color:
                                "bg-purple-500/10 text-purple-500",
                            note: "Completion rate",
                        },
                    ].map((item) => {
                        const Icon = item.icon;

                        return (
                            <div
                                key={item.label}
                                className="
            group
            rounded-[28px]
            border
            border-[#002a20]/8
            dark:border-white/[0.08]
            bg-[#fffaf2]
            dark:bg-[#0B0B0B]
            p-5
            transition-all
            duration-300
            hover:-translate-y-1
            hover:shadow-lg
          "
                            >
                                <div className="flex justify-between items-start">

                                    <div>
                                        <p className="text-xs uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                                            {item.label}
                                        </p>

                                        <h3 className="text-4xl font-semibold tracking-tight mt-4 text-[#002a20] dark:text-white">
                                            {item.value}
                                        </h3>

                                        <p className="text-sm text-neutral-500 mt-2">
                                            {item.note}
                                        </p>
                                    </div>

                                    <div
                                        className={`h-12 w-12 rounded-2xl flex items-center justify-center ${item.color}`}
                                    >
                                        <Icon size={20} />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
            )}

            {/* Graph Container — position:relative so tooltip coords are local */}
            <div
                ref={graphWrapperRef}
                className={showStats ? "relative overflow-hidden rounded-[36px] border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#0B0B0B] p-6 md:p-8" : "relative"}
            >
                <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/[0.04] blur-[100px] rounded-full" />

                <div className="relative">
                    {/* Visual fade indicators for overflow scroll */}
                    <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white dark:from-[#0B0B0B] to-transparent pointer-events-none z-10 opacity-30 dark:opacity-40" />
                    <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-[#0B0B0B] to-transparent pointer-events-none z-10 opacity-30 dark:opacity-40" />

                    <div ref={scrollRef} className="overflow-x-auto hide-scrollbar px-4">
                        <div className="min-w-max">
                        {/* Month labels */}
                        <div className="flex text-xs text-neutral-400 mb-4 pl-8 h-4 relative font-medium">
                            {months.map((m, i) => (
                                <span
                                    key={i}
                                    className="absolute"
                                    style={{ left: `${m.colIndex * 22}px` }}
                                >
                                    {m.name}
                                </span>
                            ))}
                        </div>

                        <div className="flex gap-2">
                            {/* Day labels */}
                            <div className="flex flex-col gap-[6px] pr-3">
                                {["", "Mon", "", "Wed", "", "Fri", ""].map((label, i) => (
                                    <div key={i} className="h-4 text-[11px] text-neutral-400 w-8 flex items-center justify-end">
                                        {label}
                                    </div>
                                ))}
                            </div>

                            {/* Grid */}
                            <div
                                className="grid grid-rows-7 gap-[6px]"
                                style={{ gridAutoFlow: "column", gridAutoColumns: "max-content" }}
                            >
                                {data.map((day) => (
                                    <button
                                        key={day.date}
                                        type="button"
                                        aria-label={`${day.date}: ${day.count} contribution${day.count !== 1 ? "s" : ""}`}
                                        onClick={() => handleDateClick(day.date, day.count)}
                                        onMouseEnter={(e) => handleCellMouseEnter(e, day)}
                                        onMouseLeave={() => setHoveredCell(null)}
                                        className={`
                      w-4 h-4 rounded-[5px] transition-all duration-150
                      hover:scale-125 hover:ring-2 hover:ring-emerald-500/30
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/50
                      ${colorMap[getIntensity(day.count)]}
                      ${selectedDate === day.date ? "ring-2 ring-emerald-500 scale-110" : ""}
                    `}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
                </div>

                {/* Legend */}
                <div className="mt-8 flex items-center justify-end gap-2 text-xs text-neutral-500">
                    <span>Less</span>
                    {[0, 1, 2, 3, 4].map((level) => (
                        <div key={level} className={`w-4 h-4 rounded-md ${colorMap[level]}`} />
                    ))}
                    <span>More</span>
                </div>

                {/* ✅ Tooltip — absolutely positioned inside graphWrapperRef */}
                {hoveredCell && (
                    <div
                        className="absolute z-50 pointer-events-none px-3 py-2 rounded-2xl bg-neutral-950 text-white shadow-2xl border border-white/10 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
                        style={{
                            left: hoveredCell.x,
                            top: hoveredCell.y,
                            transform: "translateX(-50%) translateY(calc(-100% - 10px))",
                        }}
                    >
                        <div className="text-sm font-medium whitespace-nowrap">
                            {hoveredCell.count} contribution{hoveredCell.count !== 1 ? "s" : ""}
                        </div>
                        <div className="text-xs text-neutral-400 mt-0.5 whitespace-nowrap">
                            {new Date(hoveredCell.date).toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                            })}
                        </div>
                        <div className="absolute left-1/2 -bottom-1 w-2.5 h-2.5 bg-neutral-950 border-r border-b border-white/10 rotate-45 -translate-x-1/2" />
                    </div>
                )}
            </div>

            {/* Selected Date Details */}
            {selectedDate && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="h-px flex-1 bg-[#002a20]/10 dark:bg-white/10" />
                        <div className="text-center">
                            <div className="font-semibold text-[#002a20] dark:text-white">
                                {new Date(selectedDate).toLocaleDateString("en-US", {
                                    weekday: "long", month: "long", day: "numeric",
                                })}
                            </div>
                            <div className="text-xs text-[#002a20]/50 dark:text-gray-400">
                                {selectedActivities.length} activit{selectedActivities.length === 1 ? "y" : "ies"} completed
                            </div>
                        </div>
                        <div className="h-px flex-1 bg-[#002a20]/10 dark:bg-white/10" />
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={() => { setSelectedDate(null); setSelectedActivities([]); }}
                            className="p-1.5 rounded-lg text-[#002a20]/40 dark:text-gray-500 hover:text-[#002a20] dark:hover:text-white hover:bg-[#002a20]/5 dark:hover:bg-white/10 transition-colors"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    {!isPublic ? (
                        isLoadingActivities ? (
                            <div className="flex justify-center p-8">
                                <div className="w-6 h-6 border-2 border-[#002a20]/20 dark:border-white/20 border-t-[#002a20] dark:border-t-white rounded-full animate-spin" />
                            </div>
                        ) : selectedActivities.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {selectedActivities.map((activity) => (
                                    <div
                                        key={activity._id}
                                        className="bg-white dark:bg-white/5 border border-[#002a20]/5 dark:border-white/5 p-4 rounded-xl flex items-center justify-between hover:border-[#002a20]/20 dark:hover:border-white/20 hover:-translate-y-1 transition-all shadow-sm"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-[#002a20]/5 dark:bg-green-500/20 flex items-center justify-center text-lg shrink-0">
                                                {activity.habitId?.emoji || "📝"}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="font-semibold text-[#002a20] dark:text-white text-sm truncate">
                                                    {activity.habitId?.title || "Deleted Habit"}
                                                </h4>
                                                {activity.note && (
                                                    <p className="text-xs text-[#002a20]/50 dark:text-gray-400 mt-0.5 line-clamp-1">
                                                        {activity.note}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <span className="text-xs font-medium text-[#002a20]/40 dark:text-gray-500 bg-[#002a20]/5 dark:bg-white/5 px-2 py-1 rounded-md shrink-0 ml-2">
                                            {new Date(activity.createdAt).toLocaleTimeString([], {
                                                hour: "2-digit", minute: "2-digit",
                                            })}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-[#002a20]/40 dark:text-gray-500 bg-[#002a20]/5 dark:bg-white/5 rounded-xl border border-dashed border-[#002a20]/10 dark:border-white/10">
                                <Archive className="mx-auto mb-2 opacity-50" size={24} />
                                <p className="text-sm">Nothing logged on this day.</p>
                                <p className="text-xs mt-1 opacity-70">Keep the streak alive tomorrow!</p>
                            </div>
                        )
                    ) : (
                        <div className="text-center py-4 text-[#002a20]/40 dark:text-gray-500">
                            <p className="text-sm">Detailed activity view is private.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ContributionGraph;