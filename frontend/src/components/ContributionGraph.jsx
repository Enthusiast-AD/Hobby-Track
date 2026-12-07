import { useEffect, useMemo, useRef, useState } from "react";
import { Clock, X } from "lucide-react";
import { TextMorph } from "torph/react";
import { apiRequest, getLocalDate } from "../lib/api";
import { buildContributionMatrix } from "../utils/dateHelpers";

const LEVEL_STYLES = {
    0: "bg-white/[0.045] ring-1 ring-inset ring-white/[0.04]",
    1: "bg-[#172554]",
    2: "bg-[#1d4ed8]",
    3: "bg-[#3b82f6]",
    4: "bg-[#93c5fd]",
};

export default function ContributionGraph({
    userId,
    refreshKey = 0,
    isPublic = false,
    joinedAt,
    onStatsLoaded,
    demoData = null,
    showHeaderStats = true,
    weeks = 53,
}) {
    const [rawStats, setRawStats] = useState([]);
    const [frozenDates, setFrozenDates] = useState([]);
    const [streaks, setStreaks] = useState({ current: 0, max: 0 });
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedActivities, setSelectedActivities] = useState([]);
    const [isLoadingActivities, setIsLoadingActivities] = useState(false);
    const [hoveredCell, setHoveredCell] = useState(null);

    const scrollRef = useRef(null);
    const wrapperRef = useRef(null);

    useEffect(() => {
        if (demoData) {
            setRawStats(demoData.stats || []);
            setStreaks(demoData.streaks || { current: 0, max: 0 });
            return;
        }
        if (!userId) return;

        let cancelled = false;
        const fetchStats = async () => {
            try {
                const query = isPublic ? "" : `?localDate=${getLocalDate()}`;
                const result = await apiRequest(`/activity/stats/${userId}${query}`, {
                    auth: !isPublic,
                });
                if (cancelled) return;

                const statsList = result?.stats || [];
                const streaksData = result?.streaks || { current: 0, max: 0 };
                const frozenList = Array.isArray(result?.frozenDates) ? result.frozenDates : [];
                setRawStats(statsList);
                setFrozenDates(frozenList);
                setStreaks(streaksData);

                if (onStatsLoaded) {
                    const total = statsList.reduce((acc, s) => acc + (s.count || 0), 0);
                    const active = statsList.length;
                    const joinedDays = joinedAt
                        ? Math.max(
                              1,
                              Math.min(
                                  365,
                                  Math.ceil((Date.now() - new Date(joinedAt).getTime()) / 86400000)
                              )
                          )
                        : 365;
                    const rate = Math.min(100, Math.round((active / joinedDays) * 100));
                    onStatsLoaded({
                        streaks: streaksData,
                        totalContributions: total,
                        activeDays: active,
                        completionRate: rate,
                        frozenDates: frozenList,
                        streakFreeze: result?.streakFreeze || null,
                    });
                }
            } catch {
                if (!cancelled && onStatsLoaded) {
                    onStatsLoaded({
                        streaks: { current: 0, max: 0 },
                        totalContributions: 0,
                        activeDays: 0,
                        completionRate: 0,
                        frozenDates: [],
                        streakFreeze: null,
                    });
                }
            }
        };

        fetchStats();
        return () => {
            cancelled = true;
        };
    }, [userId, refreshKey, demoData, joinedAt, onStatsLoaded, isPublic]);

    const frozenSet = useMemo(() => new Set(frozenDates), [frozenDates]);

    const { columns, days, months } = useMemo(
        () => buildContributionMatrix(rawStats, weeks),
        [rawStats, weeks]
    );

    const { totalContributions, activeDays } = useMemo(() => {
        let total = 0;
        let active = 0;
        for (const d of days) {
            total += d.count;
            if (d.count > 0) active += 1;
        }
        return { totalContributions: total, activeDays: active };
    }, [days]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
        }
    }, [columns.length]);

    const handleDateClick = async (day) => {
        if (selectedDate === day.date) {
            setSelectedDate(null);
            setSelectedActivities([]);
            return;
        }
        setSelectedDate(day.date);

        if (demoData) {
            setSelectedActivities(
                day.count > 0
                    ? [
                          {
                              _id: "demo-1",
                              habitId: { title: "Write 100 lines of code", color: "#3b82f6" },
                              duration: 45,
                              note: "Shipped CLI keyboard navigation",
                              createdAt: `${day.date}T19:40:00.000Z`,
                          },
                          ...(day.count > 1
                              ? [
                                    {
                                        _id: "demo-2",
                                        habitId: { title: "Read 20 pages", color: "#60a5fa" },
                                        duration: 0,
                                        note: "System design notes",
                                        createdAt: `${day.date}T21:15:00.000Z`,
                                    },
                                ]
                              : []),
                      ]
                    : []
            );
            return;
        }

        if (isPublic || day.count === 0) {
            setSelectedActivities([]);
            return;
        }

        setIsLoadingActivities(true);
        try {
            const list = await apiRequest(`/activity/date/${userId}/${day.date}`);
            setSelectedActivities(Array.isArray(list) ? list : []);
        } catch {
            setSelectedActivities([]);
        } finally {
            setIsLoadingActivities(false);
        }
    };

    const handleCellHover = (e, day) => {
        if (!wrapperRef.current) return;
        const cellRect = e.currentTarget.getBoundingClientRect();
        const wrapRect = wrapperRef.current.getBoundingClientRect();
        const rawX = cellRect.left - wrapRect.left + cellRect.width / 2;
        const clampedX = Math.max(78, Math.min(wrapRect.width - 78, rawX));
        const y = cellRect.top - wrapRect.top;

        setHoveredCell({
            x: clampedX,
            y,
            date: day.date,
            count: day.count,
            frozen: day.count === 0 && frozenSet.has(day.date),
        });
    };

    const formatReadableDate = (dateStr) => {
        const [y, m, d] = dateStr.split("-").map(Number);
        return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
        });
    };

    return (
        <div ref={wrapperRef} className="relative select-none">
            {/* Linear-style top summary bar */}
            {showHeaderStats && (
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-white/[0.07]">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <div>
                            <span className="text-[11px] font-medium text-slate-400 block">
                                Total commits
                            </span>
                            <span className="font-mono text-lg font-semibold text-white tabular-nums">
                                <TextMorph numbers>{totalContributions}</TextMorph>
                            </span>
                        </div>
                        <div className="h-7 w-px bg-white/[0.07] hidden sm:block" />
                        <div>
                            <span className="text-[11px] font-medium text-slate-400 block">
                                Current streak
                            </span>
                            <span className="font-mono text-lg font-semibold text-blue-300 tabular-nums">
                                <TextMorph>{`${streaks.current}d`}</TextMorph>
                            </span>
                        </div>
                        <div className="h-7 w-px bg-white/[0.07] hidden sm:block" />
                        <div>
                            <span className="text-[11px] font-medium text-slate-400 block">
                                Best streak
                            </span>
                            <span className="font-mono text-lg font-semibold text-white tabular-nums">
                                <TextMorph>{`${streaks.max}d`}</TextMorph>
                            </span>
                        </div>
                        <div className="h-7 w-px bg-white/[0.07] hidden sm:block" />
                        <div>
                            <span className="text-[11px] font-medium text-slate-400 block">
                                Active days
                            </span>
                            <span className="font-mono text-lg font-semibold text-white tabular-nums">
                                <TextMorph numbers>{activeDays}</TextMorph>
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span>Less</span>
                        {[0, 1, 2, 3, 4].map((lvl) => (
                            <span
                                key={lvl}
                                className={`w-[11px] h-[11px] rounded-[2.5px] ${LEVEL_STYLES[lvl]}`}
                            />
                        ))}
                        <span>More</span>
                    </div>
                </div>
            )}

            {/* Full-Width Matrix Scroll Area */}
            <div ref={scrollRef} className="overflow-x-auto hide-scrollbar pb-1">
                <div className="w-full min-w-[680px]">
                    {/* Month Labels aligned cleanly to CSS grid columns */}
                    <div
                        className="grid gap-[3px] mb-2 ml-8 text-[11px] font-medium text-slate-400 h-4"
                        style={{
                            gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
                        }}
                    >
                        {months.map((m) => (
                            <span
                                key={`${m.name}-${m.colIndex}`}
                                style={{ gridColumnStart: m.colIndex + 1 }}
                                className="leading-none whitespace-nowrap"
                            >
                                {m.name}
                            </span>
                        ))}
                    </div>

                    <div className="flex items-stretch">
                        {/* Weekday axis */}
                        <div className="w-8 pr-2 grid grid-rows-7 gap-[3px] text-[10px] font-medium text-slate-500 shrink-0">
                            {["", "Mon", "", "Wed", "", "Fri", ""].map((label, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center justify-end leading-none"
                                >
                                    {label}
                                </div>
                            ))}
                        </div>

                        {/* Edge-to-Edge 53 x 7 Matrix */}
                        <div
                            className="flex-1 grid gap-[3px]"
                            style={{
                                gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
                            }}
                        >
                            {columns.map((col, colIdx) => (
                                <div key={colIdx} className="grid grid-rows-7 gap-[3px]">
                                    {col.map((day) => {
                                        const isSelected = selectedDate === day.date;
                                        const isFrozen = day.count === 0 && frozenSet.has(day.date);
                                        const cellStyle = isFrozen
                                            ? "bg-sky-400/15 ring-1 ring-inset ring-sky-300/65"
                                            : LEVEL_STYLES[day.level];
                                        return (
                                            <button
                                                key={day.date}
                                                type="button"
                                                aria-label={
                                                    isFrozen
                                                        ? `${day.date}: Streak freeze recovery pass`
                                                        : `${day.date}: ${day.count} commits`
                                                }
                                                onClick={() => handleDateClick(day)}
                                                onMouseEnter={(e) => handleCellHover(e, day)}
                                                onMouseLeave={() => setHoveredCell(null)}
                                                className={`w-full aspect-square rounded-[2.5px] cursor-pointer transition-transform duration-150 focus:outline-none hover:scale-125 ${cellStyle} ${
                                                    isSelected
                                                        ? "ring-1 ring-white scale-125"
                                                        : ""
                                                }`}
                                            />
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Clamped Floating Tooltip */}
            {hoveredCell && (
                <div
                    className="t-tooltip absolute z-30 pointer-events-none px-3 py-1.5 rounded-lg bg-[#050811] border border-white/15 shadow-xl text-xs whitespace-nowrap"
                    style={{
                        left: `${hoveredCell.x}px`,
                        top: `${hoveredCell.y - 8}px`,
                        transform: "translate(-50%, -100%)",
                    }}
                >
                    <span className="font-mono font-semibold text-white">
                        {hoveredCell.frozen ? (
                            <span className="text-sky-300">Recovery pass</span>
                        ) : (
                            <>
                                {hoveredCell.count}{" "}
                                {hoveredCell.count === 1 ? "commit" : "commits"}
                            </>
                        )}
                    </span>
                    <span className="text-slate-400 ml-2">
                        {formatReadableDate(hoveredCell.date)}
                    </span>
                </div>
            )}

            {/* Day Inspector */}
            {selectedDate && (
                <div className="mt-5 pt-4 border-t border-white/[0.08] t-panel-enter">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                            <span className="font-heading text-sm font-semibold text-white">
                                {formatReadableDate(selectedDate)}
                            </span>
                            {!isPublic && (
                                <span className="font-mono text-xs text-slate-400">
                                    {selectedActivities.length}{" "}
                                    {selectedActivities.length === 1 ? "log" : "logs"}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedDate(null);
                                setSelectedActivities([]);
                            }}
                            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] t-press cursor-pointer"
                            aria-label="Close day details"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    {isPublic ? (
                        <p className="text-xs text-slate-400">
                            Individual commit notes are private on public profiles.
                        </p>
                    ) : isLoadingActivities ? (
                        <div className="py-4 text-xs text-slate-400">Loading day logs...</div>
                    ) : selectedActivities.length === 0 ? (
                        <div className="py-4 text-xs text-slate-400">
                            No commits recorded on this date.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {selectedActivities.map((act) => (
                                <div
                                    key={act._id}
                                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span
                                            className="w-2 h-2 rounded-full shrink-0"
                                            style={{
                                                backgroundColor: act.habitId?.color || "#3b82f6",
                                            }}
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-white truncate">
                                                {act.habitId?.title || "Deleted habit"}
                                            </p>
                                            {act.note && (
                                                <p className="text-xs text-slate-400 truncate mt-0.5">
                                                    {act.note}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-slate-400">
                                        {act.duration > 0 && (
                                            <span className="inline-flex items-center gap-1 text-blue-300">
                                                <Clock size={11} />
                                                {act.duration}m
                                            </span>
                                        )}
                                        <span>
                                            {new Date(act.createdAt).toLocaleTimeString([], {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
