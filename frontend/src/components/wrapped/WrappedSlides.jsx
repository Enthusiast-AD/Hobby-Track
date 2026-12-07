import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    Award,
    Check,
    Clock,
    Download,
    EyeOff,
    Flame,
    Layers,
    Moon,
    RotateCcw,
    Share2,
    Shield,
    Sun,
    TrendingDown,
    TrendingUp,
    Zap,
} from "lucide-react";
import { BorderBeam } from "border-beam";
import { TextMorph } from "torph/react";
import CountUpNumber from "./CountUpNumber";
import TierEmblem from "./TierEmblem";

const MILESTONE_ICONS = {
    award: Award,
    clock: Clock,
    flame: Flame,
    layers: Layers,
    moon: Moon,
    shield: Shield,
    sun: Sun,
    zap: Zap,
};

function getCellColorClass(count) {
    if (count >= 5) return "bg-[#93c5fd]";
    if (count >= 3) return "bg-[#3b82f6]";
    if (count === 2) return "bg-[#1d4ed8]";
    if (count === 1) return "bg-[#172554]";
    return "bg-white/[0.05]";
}

function formatShortDate(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
    });
}

function DeltaPill({ diff, pct, unit = "vs last period" }) {
    if (diff === undefined || diff === null) return null;
    const positive = diff >= 0;
    const Icon = positive ? TrendingUp : TrendingDown;
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
                positive
                    ? "border-blue-400/30 bg-blue-500/15 text-blue-200"
                    : "border-white/10 bg-white/[0.04] text-slate-300"
            }`}
        >
            <Icon size={12} />
            <span>
                {positive ? "+" : ""}
                {diff}
                {typeof pct === "number" ? ` (${positive ? "+" : ""}${pct}%)` : ""} {unit}
            </span>
        </span>
    );
}

function MonthHeatmap({ year, monthNumber, dailyCounts = [], compact = false, animate = true }) {
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const countMap = new Map(
        dailyCounts.map((d) => [parseInt(d.date.slice(8, 10), 10), d.count])
    );

    const cells = Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const count = countMap.get(day) || 0;
        return { day, count, bg: getCellColorClass(count) };
    });

    return (
        <div className={`grid grid-cols-10 sm:grid-cols-11 ${compact ? "gap-1" : "gap-1.5"}`}>
            {cells.map((c, idx) => (
                <div
                    key={c.day}
                    title={`Day ${c.day}: ${c.count} commits`}
                    style={animate ? { "--stagger-index": Math.min(10, Math.floor(idx / 3)) } : undefined}
                    className={`aspect-square rounded-[4px] ${c.bg} flex items-center justify-center font-mono ${
                        compact ? "text-[8px]" : "text-[9px]"
                    } ${c.count >= 4 ? "text-[#04060b] font-semibold" : "text-white/60"} ${
                        animate ? "t-wrapped-stagger" : ""
                    }`}
                >
                    {c.day}
                </div>
            ))}
        </div>
    );
}

function YearlyContributionMatrix({ year, dailyCounts = [] }) {
    const columns = useMemo(() => {
        const countMap = new Map(dailyCounts.map((d) => [d.date, d.count]));
        const jan1 = new Date(Date.UTC(year, 0, 1));
        const dec31 = new Date(Date.UTC(year, 11, 31));
        const startOffset = jan1.getUTCDay();
        const cursor = new Date(Date.UTC(year, 0, 1 - startOffset));
        const cols = [];

        while (cursor <= dec31) {
            const col = [];
            for (let row = 0; row < 7; row++) {
                const inYear = cursor.getUTCFullYear() === year;
                const iso = cursor.toISOString().slice(0, 10);
                const count = inYear ? countMap.get(iso) || 0 : -1;
                col.push({ iso, inYear, count });
                cursor.setUTCDate(cursor.getUTCDate() + 1);
            }
            cols.push(col);
        }
        return cols;
    }, [year, dailyCounts]);

    return (
        <div className="overflow-x-auto hide-scrollbar">
            <div
                className="grid gap-[2px] min-w-[460px]"
                style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
            >
                {columns.map((col, cIdx) => (
                    <div key={cIdx} className="grid grid-rows-7 gap-[2px]">
                        {col.map((cell) => (
                            <div
                                key={cell.iso}
                                title={
                                    cell.inYear
                                        ? `${cell.iso}: ${cell.count} commits`
                                        : undefined
                                }
                                className={`aspect-square rounded-[1.5px] ${
                                    cell.inYear ? getCellColorClass(cell.count) : "bg-transparent"
                                }`}
                            />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

function MonthlySkylineChart({
    monthlyBreakdown = [],
    peakMonthNumber = null,
    compact = false,
    animate = true,
}) {
    const maxCount = Math.max(1, ...monthlyBreakdown.map((m) => m.count));

    return (
        <div className={`grid grid-cols-12 items-end ${compact ? "gap-1.5 h-20" : "gap-2 h-36"}`}>
            {monthlyBreakdown.map((m, idx) => {
                const pct = m.count > 0 ? Math.max(10, Math.round((m.count / maxCount) * 100)) : 4;
                const isPeak = peakMonthNumber === m.monthNumber && m.count > 0;
                return (
                    <div
                        key={m.monthNumber}
                        className="h-full flex flex-col items-center justify-end gap-1.5"
                    >
                        {!compact && (
                            <span className="font-mono text-[9px] text-slate-400">
                                {m.count > 0 ? m.count : ""}
                            </span>
                        )}
                        <div className="w-full flex-1 flex items-end">
                            <div
                                style={{
                                    height: `${pct}%`,
                                    "--stagger-index": idx,
                                }}
                                title={`${m.monthName}: ${m.count} commits`}
                                className={`w-full rounded-t-[4px] ${
                                    isPeak
                                        ? "bg-[#93c5fd]"
                                        : m.count > 0
                                        ? "bg-[#2563eb]"
                                        : "bg-white/[0.06]"
                                } ${animate ? "t-wrapped-bar-grow-y" : ""}`}
                            />
                        </div>
                        <span
                            className={`font-mono ${compact ? "text-[9px]" : "text-[10px]"} ${
                                isPeak ? "text-blue-200 font-semibold" : "text-slate-500"
                            }`}
                        >
                            {compact ? m.shortName.slice(0, 1) : m.shortName}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function WeekdayBars({ weekdayCounts = [], busiestDay = "" }) {
    const maxCount = Math.max(1, ...weekdayCounts.map((w) => w.count));

    return (
        <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
            {weekdayCounts.map((w, idx) => {
                const pct = w.count > 0 ? Math.max(12, Math.round((w.count / maxCount) * 100)) : 6;
                const isPeak = w.day === busiestDay && w.count > 0;
                return (
                    <div key={w.day} className="h-full flex flex-col items-center justify-end gap-1.5">
                        <div className="w-full flex-1 flex items-end">
                            <div
                                style={{
                                    height: `${pct}%`,
                                    "--stagger-index": idx,
                                }}
                                className={`w-full rounded-t-[4px] t-wrapped-bar-grow-y ${
                                    isPeak
                                        ? "bg-[#93c5fd]"
                                        : w.count > 0
                                        ? "bg-[#1d4ed8]"
                                        : "bg-white/[0.06]"
                                }`}
                            />
                        </div>
                        <span
                            className={`font-mono text-[10px] ${
                                isPeak ? "text-blue-200 font-semibold" : "text-slate-500"
                            }`}
                        >
                            {w.day}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function MilestonesGrid({ milestones = [] }) {
    if (!milestones.length) return null;
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {milestones.map((m, idx) => {
                const Icon = MILESTONE_ICONS[m.icon] || Award;
                return (
                    <div
                        key={m.id}
                        style={{ "--stagger-index": idx + 2 }}
                        className="t-wrapped-stagger flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5"
                    >
                        <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-blue-300 shrink-0 mt-0.5">
                            <Icon size={15} />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-white truncate">
                                    {m.title}
                                </span>
                            </div>
                            <span className="font-mono text-[11px] text-blue-300 block">
                                {m.metric}
                            </span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function TierSlide({ stats }) {
    const tier = stats.tier || {
        level: 1,
        roman: "I",
        name: "IGNITION",
        tagline: "Signal established.",
        score: 25,
        nextTierName: "CADENCE",
        pointsToNext: 10,
    };

    return (
        <div className="space-y-5 my-auto">
            <div className="t-wrapped-stagger flex flex-col sm:flex-row sm:items-center gap-5">
                <TierEmblem level={tier.level} size={86} />
                <div className="space-y-1.5 min-w-0">
                    <div className="font-mono text-[11px] text-blue-300 uppercase tracking-wider">
                        Consistency Rank · Tier {tier.roman}
                    </div>
                    <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white tracking-tight">
                        {tier.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {tier.tagline}
                    </p>
                </div>
            </div>

            <div
                style={{ "--stagger-index": 1 }}
                className="t-wrapped-stagger rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 space-y-2"
            >
                <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">COMPOSITE SCORE</span>
                    <span className="text-white font-semibold">{tier.score} / 100</span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd] t-wrapped-bar-grow"
                        style={{ width: `${Math.max(4, tier.score)}%` }}
                    />
                </div>
                {tier.nextTierName && (
                    <p className="font-mono text-[10px] text-slate-400">
                        {tier.pointsToNext} pts away from Tier {tier.roman === "I" ? "II" : tier.roman === "II" ? "III" : tier.roman === "III" ? "IV" : "V"} · {tier.nextTierName}
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 block">
                    Earned Milestone Stamps ({stats.milestones?.length || 0})
                </span>
                <MilestonesGrid milestones={stats.milestones} />
            </div>
        </div>
    );
}

function HabitsLeaderboardSlide({ stats, isPublic, username }) {
    const topHabits = stats.topHabits || [];
    const maxCount = Math.max(1, ...topHabits.map((h) => h.count));

    return (
        <div className="space-y-5 my-auto">
            <div className="t-wrapped-stagger flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-blue-300 uppercase tracking-wider">
                    {stats.periodType === "yearly" ? "Signature annual habits" : "Top habits"}
                </span>
                {isPublic && stats.habitNamesHidden && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
                        <Shield size={11} className="text-blue-400" />
                        Names hidden by @{username}
                    </span>
                )}
            </div>
            <div style={{ "--stagger-index": 1 }} className="t-wrapped-stagger space-y-1.5">
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white leading-tight">
                    {stats.topHabit?.title || "Your active routine"}
                </h2>
                <p className="text-sm text-slate-400">
                    Led with{" "}
                    <span className="font-mono text-white font-semibold">
                        {stats.topHabit?.count || 0}
                    </span>{" "}
                    commits and a{" "}
                    <span className="font-mono text-blue-300 font-semibold">
                        {stats.topHabit?.streak || 0}d
                    </span>{" "}
                    all-time best streak.
                </p>
            </div>

            <div className="space-y-3 pt-1">
                {topHabits.map((h, idx) => {
                    const pct = Math.round((h.count / maxCount) * 100);
                    return (
                        <div
                            key={h.habitId}
                            style={{ "--stagger-index": idx + 2 }}
                            className="t-wrapped-stagger space-y-1.5"
                        >
                            <div className="flex justify-between text-xs gap-3">
                                <span className="text-slate-200 font-medium truncate">
                                    <span className="font-mono text-slate-500 mr-2">
                                        0{idx + 1}
                                    </span>
                                    {h.title}
                                </span>
                                <span className="font-mono text-blue-300 shrink-0">
                                    {h.count} commits
                                </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                <div
                                    className="h-full rounded-full t-wrapped-bar-grow"
                                    style={{
                                        width: `${pct}%`,
                                        backgroundColor: h.color || "#3b82f6",
                                        "--stagger-index": idx,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {stats.categoryBreakdown?.length > 0 && (
                <div
                    style={{ "--stagger-index": 7 }}
                    className="t-wrapped-stagger pt-3 border-t border-white/[0.08] flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono"
                >
                    {stats.categoryBreakdown.map((cat) => (
                        <div key={cat.category} className="text-slate-400">
                            <span className="text-white">{cat.category}</span>{" "}
                            <span className="text-blue-300">{cat.pct}%</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function SummaryCardActions({
    isPublic,
    username,
    copiedLink,
    onShare,
    onDownloadCard,
    downloadingCard,
    onReplay,
    privacy,
    onToggleHideHabitNames,
    updatingPrivacy,
}) {
    const hideNames = privacy?.hideHabitNamesOnShare !== false;
    const publicWrappedEnabled = privacy?.allowPublicWrapped !== false;

    return (
        <div className="space-y-3 pt-1">
            {!isPublic && onToggleHideHabitNames && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-300 min-w-0">
                        <EyeOff size={13} className="text-blue-400 shrink-0" />
                        <span className="truncate">
                            Hide habit names on share links &amp; PNG card
                        </span>
                    </div>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={hideNames}
                        aria-label="Hide habit names on share links and PNG card"
                        disabled={updatingPrivacy}
                        onClick={onToggleHideHabitNames}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer disabled:opacity-60 self-end sm:self-center ${
                            hideNames
                                ? "bg-blue-500 border-blue-400"
                                : "bg-white/[0.08] border-white/[0.15]"
                        }`}
                    >
                        <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                hideNames ? "translate-x-[18px]" : "translate-x-0.5"
                            }`}
                        />
                    </button>
                </div>
            )}

            {!isPublic && !publicWrappedEnabled && (
                <p className="font-mono text-[11px] text-slate-400">
                    Public Wrapped links are turned off in Profile → Privacy &amp; Sharing.
                </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
                <button
                    type="button"
                    onClick={onDownloadCard}
                    disabled={downloadingCard}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer disabled:opacity-60"
                >
                    <Download size={14} />
                    <TextMorph>{downloadingCard ? "Rendering..." : "Save PNG card"}</TextMorph>
                </button>

                {!isPublic && username && (
                    <button
                        type="button"
                        onClick={onShare}
                        disabled={!publicWrappedEnabled}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-400/30 bg-blue-500/15 hover:bg-blue-500/25 text-xs font-semibold text-blue-100 t-press cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
                        <TextMorph>{copiedLink ? "Link copied" : "Share link"}</TextMorph>
                    </button>
                )}

                <button
                    type="button"
                    onClick={onReplay}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 t-press cursor-pointer"
                >
                    <RotateCcw size={13} />
                    Replay
                </button>

                {isPublic && (
                    <Link
                        to="/signup"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-white t-press"
                    >
                        Start your graph
                        <ArrowRight size={13} />
                    </Link>
                )}
            </div>
        </div>
    );
}

export default function WrappedSlideContent({
    stats,
    slide,
    isPublic,
    username,
    onTick,
    onShare,
    copiedLink,
    onDownloadCard,
    downloadingCard,
    onReplay,
    privacy = null,
    onToggleHideHabitNames = null,
    updatingPrivacy = false,
}) {
    const isYearly = stats.periodType === "yearly";

    if (!isYearly) {
        // MONTHLY DECK (0..6)
        if (slide === 0) {
            return (
                <div className="space-y-6 my-auto">
                    <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                        {isPublic ? `@${username} · ` : ""}
                        {stats.month} {stats.year}
                    </div>
                    <h1
                        style={{ "--stagger-index": 1 }}
                        className="t-wrapped-stagger font-heading text-4xl sm:text-5xl font-bold text-white leading-tight"
                    >
                        <CountUpNumber
                            value={stats.total}
                            onTick={onTick}
                            className="text-white"
                        />{" "}
                        commits logged.
                    </h1>
                    <p
                        style={{ "--stagger-index": 2 }}
                        className="t-wrapped-stagger text-slate-300 text-base leading-relaxed max-w-md"
                    >
                        You showed up on{" "}
                        <span className="font-mono text-white font-semibold">
                            {stats.activeDays}
                        </span>{" "}
                        of {stats.totalDaysInMonth} days, holding a{" "}
                        <span className="font-mono text-blue-300 font-semibold">
                            {stats.completionRate}%
                        </span>{" "}
                        monthly cadence.
                    </p>
                    {stats.delta && (
                        <div style={{ "--stagger-index": 3 }} className="t-wrapped-stagger pt-1">
                            <DeltaPill
                                diff={stats.delta.totalDiff}
                                pct={stats.delta.totalPctChange}
                                unit="vs last month"
                            />
                        </div>
                    )}
                </div>
            );
        }

        if (slide === 1) {
            return (
                <div className="space-y-5 my-auto">
                    <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                        Calendar footprint
                    </div>
                    <h2
                        style={{ "--stagger-index": 1 }}
                        className="t-wrapped-stagger font-heading text-2xl sm:text-3xl font-bold text-white"
                    >
                        Every day your graph lit up
                    </h2>

                    <div style={{ "--stagger-index": 2 }} className="t-wrapped-stagger">
                        <MonthHeatmap
                            year={stats.year}
                            monthNumber={stats.monthNumber}
                            dailyCounts={stats.dailyCounts}
                        />
                    </div>

                    <div
                        style={{ "--stagger-index": 3 }}
                        className="t-wrapped-stagger grid grid-cols-2 gap-3 pt-1"
                    >
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 block">
                                Peak Day
                            </span>
                            <span className="font-mono text-lg font-bold text-white mt-0.5 block">
                                {stats.peakDay
                                    ? `${formatShortDate(stats.peakDay.date)} · ${stats.peakDay.count}`
                                    : "—"}
                            </span>
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 block">
                                Longest Chain
                            </span>
                            <span className="font-mono text-lg font-bold text-blue-300 mt-0.5 block">
                                {stats.longestStreakInMonth}d run
                            </span>
                            {stats.longestStreakRange?.startDate && (
                                <span className="font-mono text-[10px] text-slate-500 block">
                                    {formatShortDate(stats.longestStreakRange.startDate)} –{" "}
                                    {formatShortDate(stats.longestStreakRange.endDate)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        if (slide === 2) {
            return <HabitsLeaderboardSlide stats={stats} isPublic={isPublic} username={username} />;
        }

        if (slide === 3) {
            return (
                <div className="space-y-5 my-auto">
                    <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                        Deep focus & weekly rhythm
                    </div>
                    <div
                        style={{ "--stagger-index": 1 }}
                        className="t-wrapped-stagger grid grid-cols-2 gap-3.5"
                    >
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                            <span className="text-xs text-slate-400 block">Focus logged</span>
                            <span className="font-mono text-3xl font-bold text-white mt-1 block">
                                <CountUpNumber
                                    value={stats.totalFocusHours}
                                    decimals={stats.totalFocusHours % 1 !== 0 ? 1 : 0}
                                    suffix="h"
                                    onTick={onTick}
                                />
                            </span>
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                            <span className="text-xs text-slate-400 block">Peak window</span>
                            <span className="font-mono text-lg sm:text-xl font-bold text-blue-300 mt-2 block">
                                {stats.productiveTime}
                            </span>
                        </div>
                    </div>

                    {stats.weekdayCounts?.length > 0 && (
                        <div
                            style={{ "--stagger-index": 2 }}
                            className="t-wrapped-stagger rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2"
                        >
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-400">Output by weekday</span>
                                {stats.busiestWeekday?.count > 0 && (
                                    <span className="font-mono text-blue-300">
                                        Peak: {stats.busiestWeekday.full} ({stats.busiestWeekday.count})
                                    </span>
                                )}
                            </div>
                            <WeekdayBars
                                weekdayCounts={stats.weekdayCounts}
                                busiestDay={stats.busiestWeekday?.day}
                            />
                        </div>
                    )}

                    {stats.topFocusHabits && stats.topFocusHabits.length > 0 ? (
                        <div style={{ "--stagger-index": 3 }} className="t-wrapped-stagger space-y-2">
                            {stats.topFocusHabits.slice(0, 2).map((fh) => (
                                <div
                                    key={fh.habitId}
                                    className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs"
                                >
                                    <span className="text-white font-medium truncate">
                                        {fh.title}
                                    </span>
                                    <span className="font-mono text-blue-300 shrink-0 ml-3">
                                        {fh.totalHours}h ({fh.totalMinutes}m)
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p style={{ "--stagger-index": 3 }} className="t-wrapped-stagger text-xs text-slate-400">
                            Run Focus Timer sessions to log deep-work hours into next month&apos;s report.
                        </p>
                    )}
                </div>
            );
        }

        if (slide === 4) {
            return <TierSlide stats={stats} />;
        }

        if (slide === 5) {
            return (
                <div className="space-y-6 my-auto">
                    <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                        Cadence archetype
                    </div>
                    <h2
                        style={{ "--stagger-index": 1 }}
                        className="t-wrapped-stagger font-heading text-4xl sm:text-5xl font-bold text-white leading-tight"
                    >
                        {stats.persona}
                    </h2>
                    <p
                        style={{ "--stagger-index": 2 }}
                        className="t-wrapped-stagger text-base text-slate-300 leading-relaxed max-w-md"
                    >
                        {stats.personaDesc}
                    </p>
                    <div
                        style={{ "--stagger-index": 3 }}
                        className="t-wrapped-stagger pt-4 grid grid-cols-3 gap-4 font-mono text-xs border-t border-white/[0.08]"
                    >
                        <div>
                            <span className="text-slate-500 block">AVG / ACTIVE DAY</span>
                            <span className="text-white font-semibold text-base mt-0.5 block">
                                {stats.averagePerActiveDay}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 block">WEEKEND LOGS</span>
                            <span className="text-blue-300 font-semibold text-base mt-0.5 block">
                                {stats.weekendCommits || 0}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 block">CADENCE</span>
                            <span className="text-white font-semibold text-base mt-0.5 block">
                                {stats.completionRate}%
                            </span>
                        </div>
                    </div>
                </div>
            );
        }

        // Slide 6: Monthly Collectible Finale
        return (
            <div className="space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                    <div>
                        <p className="font-mono text-[11px] text-blue-300 uppercase tracking-wider">
                            {stats.month} {stats.year} · Tier {stats.tier?.roman || "I"} {stats.tier?.name || ""}
                        </p>
                        <h2 className="font-heading text-2xl font-bold text-white mt-0.5">
                            {stats.persona}
                        </h2>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        {username && (
                            <span className="font-mono text-xs text-slate-400">@{username}</span>
                        )}
                        <TierEmblem level={stats.tier?.level || 1} size={46} animate={false} />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                        <span className="text-[11px] text-slate-400 block">Commits</span>
                        <span className="font-mono text-xl font-bold text-white">
                            {stats.total}
                        </span>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                        <span className="text-[11px] text-slate-400 block">Active days</span>
                        <span className="font-mono text-xl font-bold text-white">
                            {stats.activeDays}/{stats.totalDaysInMonth}
                        </span>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                        <span className="text-[11px] text-slate-400 block">Focus</span>
                        <span className="font-mono text-xl font-bold text-blue-300">
                            {stats.totalFocusHours}h
                        </span>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                        <span className="text-[11px] text-slate-400 block">Best run</span>
                        <span className="font-mono text-xl font-bold text-white">
                            {stats.longestStreakInMonth}d
                        </span>
                    </div>
                </div>

                <MonthHeatmap
                    year={stats.year}
                    monthNumber={stats.monthNumber}
                    dailyCounts={stats.dailyCounts}
                    compact
                    animate={false}
                />

                <SummaryCardActions
                    isPublic={isPublic}
                    username={username}
                    copiedLink={copiedLink}
                    onShare={onShare}
                    onDownloadCard={onDownloadCard}
                    downloadingCard={downloadingCard}
                    onReplay={onReplay}
                    privacy={privacy}
                    onToggleHideHabitNames={onToggleHideHabitNames}
                    updatingPrivacy={updatingPrivacy}
                />
            </div>
        );
    }

    // YEARLY DECK (0..7)
    if (slide === 0) {
        return (
            <div className="space-y-6 my-auto">
                <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                    {isPublic ? `@${username} · ` : ""}
                    {stats.year} Year in Review
                </div>
                <h1
                    style={{ "--stagger-index": 1 }}
                    className="t-wrapped-stagger font-heading text-4xl sm:text-5xl font-bold text-white leading-tight"
                >
                    <CountUpNumber value={stats.total} duration={1050} onTick={onTick} /> commits across{" "}
                    {stats.year}.
                </h1>
                <p
                    style={{ "--stagger-index": 2 }}
                    className="t-wrapped-stagger text-slate-300 text-base leading-relaxed max-w-md"
                >
                    Active across{" "}
                    <span className="font-mono text-white font-semibold">
                        {stats.activeMonthsCount}/12
                    </span>{" "}
                    months and{" "}
                    <span className="font-mono text-blue-300 font-semibold">
                        {stats.activeDays}
                    </span>{" "}
                    total days ({stats.completionRate}% of the year).
                </p>
                {stats.delta && (
                    <div style={{ "--stagger-index": 3 }} className="t-wrapped-stagger pt-1">
                        <DeltaPill
                            diff={stats.delta.totalDiff}
                            pct={stats.delta.totalPctChange}
                            unit={`vs ${stats.year - 1}`}
                        />
                    </div>
                )}
            </div>
        );
    }

    if (slide === 1) {
        return (
            <div className="space-y-5 my-auto">
                <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                    12-month skyline
                </div>
                <div style={{ "--stagger-index": 1 }} className="t-wrapped-stagger">
                    <h2 className="font-heading text-3xl font-bold text-white">
                        {stats.peakMonth?.monthName || "Peak month"} led the year
                    </h2>
                    <p className="text-sm text-slate-400 mt-1">
                        Peak velocity hit{" "}
                        <span className="font-mono text-blue-300 font-semibold">
                            {stats.peakMonth?.count || 0} commits
                        </span>{" "}
                        across {stats.peakMonth?.activeDays || 0} active days.
                    </p>
                </div>

                <div
                    style={{ "--stagger-index": 2 }}
                    className="t-wrapped-stagger rounded-xl border border-white/[0.08] bg-white/[0.03] p-4"
                >
                    <MonthlySkylineChart
                        monthlyBreakdown={stats.monthlyBreakdown}
                        peakMonthNumber={stats.peakMonth?.monthNumber}
                    />
                </div>

                {stats.peakDay && (
                    <div
                        style={{ "--stagger-index": 3 }}
                        className="t-wrapped-stagger flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-xs"
                    >
                        <span className="text-slate-400">Single busiest day of {stats.year}</span>
                        <span className="font-mono text-white font-semibold">
                            {formatShortDate(stats.peakDay.date)} · {stats.peakDay.count} commits
                        </span>
                    </div>
                )}
            </div>
        );
    }

    if (slide === 2) {
        return (
            <div className="space-y-5 my-auto">
                <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                    Full-year contribution matrix
                </div>
                <div style={{ "--stagger-index": 1 }} className="t-wrapped-stagger">
                    <h2 className="font-heading text-3xl font-bold text-white">
                        <CountUpNumber value={stats.longestStreakInYear} onTick={onTick} />-day unbroken chain
                    </h2>
                    {stats.longestStreakRange?.startDate && (
                        <p className="text-xs font-mono text-slate-400 mt-1">
                            {formatShortDate(stats.longestStreakRange.startDate)} →{" "}
                            {formatShortDate(stats.longestStreakRange.endDate)}
                        </p>
                    )}
                </div>

                <div
                    style={{ "--stagger-index": 2 }}
                    className="t-wrapped-stagger rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5"
                >
                    <YearlyContributionMatrix year={stats.year} dailyCounts={stats.dailyCounts} />
                </div>

                <div
                    style={{ "--stagger-index": 3 }}
                    className="t-wrapped-stagger grid grid-cols-2 gap-3 text-xs font-mono"
                >
                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                        <span className="text-slate-400 block text-[10px]">ACTIVE DAYS</span>
                        <span className="text-white font-semibold text-base">
                            {stats.activeDays} / {stats.daysInYear}
                        </span>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                        <span className="text-slate-400 block text-[10px]">AVG / ACTIVE DAY</span>
                        <span className="text-blue-300 font-semibold text-base">
                            {stats.averagePerActiveDay} commits
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    if (slide === 3) {
        return <HabitsLeaderboardSlide stats={stats} isPublic={isPublic} username={username} />;
    }

    if (slide === 4) {
        const buckets = stats.timeBuckets || { morning: 0, afternoon: 0, evening: 0, night: 0 };
        return (
            <div className="space-y-5 my-auto">
                <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                    Deep work & clock signature
                </div>
                <div
                    style={{ "--stagger-index": 1 }}
                    className="t-wrapped-stagger grid grid-cols-2 gap-3.5"
                >
                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                        <span className="text-xs text-slate-400 block">Annual focus</span>
                        <span className="font-mono text-3xl font-bold text-white mt-1 block">
                            <CountUpNumber
                                value={stats.totalFocusHours}
                                decimals={stats.totalFocusHours % 1 !== 0 ? 1 : 0}
                                suffix="h"
                                onTick={onTick}
                            />
                        </span>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                        <span className="text-xs text-slate-400 block">Peak window</span>
                        <span className="font-mono text-lg sm:text-xl font-bold text-blue-300 mt-2 block">
                            {stats.productiveTime}
                        </span>
                    </div>
                </div>

                <div
                    style={{ "--stagger-index": 2 }}
                    className="t-wrapped-stagger grid grid-cols-4 gap-2 text-center"
                >
                    {[
                        { label: "Morning", val: buckets.morning },
                        { label: "Afternoon", val: buckets.afternoon },
                        { label: "Evening", val: buckets.evening },
                        { label: "Night", val: buckets.night },
                    ].map((b) => (
                        <div
                            key={b.label}
                            className="rounded-xl border border-white/[0.07] bg-white/[0.03] py-2.5 px-2"
                        >
                            <span className="font-mono text-sm font-bold text-white block">
                                {b.val}
                            </span>
                            <span className="text-[10px] text-slate-400">{b.label}</span>
                        </div>
                    ))}
                </div>

                {stats.weekdayCounts?.length > 0 && (
                    <div
                        style={{ "--stagger-index": 3 }}
                        className="t-wrapped-stagger rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5"
                    >
                        <WeekdayBars
                            weekdayCounts={stats.weekdayCounts}
                            busiestDay={stats.busiestWeekday?.day}
                        />
                    </div>
                )}
            </div>
        );
    }

    if (slide === 5) {
        return <TierSlide stats={stats} />;
    }

    if (slide === 6) {
        return (
            <div className="space-y-6 my-auto">
                <div className="t-wrapped-stagger font-mono text-xs text-blue-300 uppercase tracking-wider">
                    Annual archetype
                </div>
                <h2
                    style={{ "--stagger-index": 1 }}
                    className="t-wrapped-stagger font-heading text-4xl sm:text-5xl font-bold text-white leading-tight"
                >
                    {stats.persona}
                </h2>
                <p
                    style={{ "--stagger-index": 2 }}
                    className="t-wrapped-stagger text-base text-slate-300 leading-relaxed max-w-md"
                >
                    {stats.personaDesc}
                </p>
                <div
                    style={{ "--stagger-index": 3 }}
                    className="t-wrapped-stagger pt-4 grid grid-cols-3 gap-4 font-mono text-xs border-t border-white/[0.08]"
                >
                    <div>
                        <span className="text-slate-500 block">ACTIVE MONTHS</span>
                        <span className="text-white font-semibold text-base mt-0.5 block">
                            {stats.activeMonthsCount}/12
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-500 block">WEEKEND LOGS</span>
                        <span className="text-blue-300 font-semibold text-base mt-0.5 block">
                            {stats.weekendCommits || 0}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-500 block">MILESTONES</span>
                        <span className="text-white font-semibold text-base mt-0.5 block">
                            {stats.milestones?.length || 0} earned
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    // Slide 7: Yearly Collectible Finale
    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                    <p className="font-mono text-[11px] text-blue-300 uppercase tracking-wider">
                        {stats.year} Year in Review · Tier {stats.tier?.roman || "I"}{" "}
                        {stats.tier?.name || ""}
                    </p>
                    <h2 className="font-heading text-2xl font-bold text-white mt-0.5">
                        {stats.persona}
                    </h2>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    {username && (
                        <span className="font-mono text-xs text-slate-400">@{username}</span>
                    )}
                    <TierEmblem level={stats.tier?.level || 1} size={46} animate={false} />
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                    <span className="text-[11px] text-slate-400 block">Commits</span>
                    <span className="font-mono text-xl font-bold text-white">{stats.total}</span>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                    <span className="text-[11px] text-slate-400 block">Active days</span>
                    <span className="font-mono text-xl font-bold text-white">
                        {stats.activeDays}
                    </span>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                    <span className="text-[11px] text-slate-400 block">Focus</span>
                    <span className="font-mono text-xl font-bold text-blue-300">
                        {stats.totalFocusHours}h
                    </span>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                    <span className="text-[11px] text-slate-400 block">Best run</span>
                    <span className="font-mono text-xl font-bold text-white">
                        {stats.longestStreakInYear}d
                    </span>
                </div>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                <MonthlySkylineChart
                    monthlyBreakdown={stats.monthlyBreakdown}
                    peakMonthNumber={stats.peakMonth?.monthNumber}
                    compact
                    animate={false}
                />
            </div>

            <SummaryCardActions
                isPublic={isPublic}
                username={username}
                copiedLink={copiedLink}
                onShare={onShare}
                onDownloadCard={onDownloadCard}
                downloadingCard={downloadingCard}
                onReplay={onReplay}
                privacy={privacy}
                onToggleHideHabitNames={onToggleHideHabitNames}
                updatingPrivacy={updatingPrivacy}
            />
        </div>
    );
}
