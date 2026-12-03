import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, RotateCcw, Share2 } from "lucide-react";
import { BorderBeam } from "border-beam";
import { TextMorph } from "torph/react";
import { toast } from "react-hot-toast";
import CommitLogo from "./CommitLogo";

const TOTAL_SLIDES = 5;

function MonthHeatmap({ year, monthNumber, dailyCounts = [] }) {
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const countMap = new Map(
        dailyCounts.map((d) => [parseInt(d.date.slice(8, 10), 10), d.count])
    );
    const cells = Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const count = countMap.get(day) || 0;
        let bg = "bg-white/[0.05]";
        if (count >= 5) bg = "bg-[#93c5fd]";
        else if (count >= 3) bg = "bg-[#3b82f6]";
        else if (count === 2) bg = "bg-[#1d4ed8]";
        else if (count === 1) bg = "bg-[#172554]";
        return { day, count, bg };
    });

    return (
        <div className="grid grid-cols-10 sm:grid-cols-11 gap-1.5">
            {cells.map((c) => (
                <div
                    key={c.day}
                    title={`Day ${c.day}: ${c.count} commits`}
                    className={`aspect-square rounded-[4px] ${c.bg} flex items-center justify-center font-mono text-[9px] text-white/60`}
                >
                    {c.day}
                </div>
            ))}
        </div>
    );
}

export default function WrappedViewer(props) {
    const deckKey = `${props.stats?.year || "y"}-${props.stats?.monthNumber || "m"}`;
    return <WrappedViewerInner key={deckKey} {...props} />;
}

function WrappedViewerInner({
    stats,
    loading,
    errorState,
    isPublic = false,
    embedded = false,
    username = "",
    onPrevMonth,
    onNextMonth,
    backTo = "/dashboard",
    backLabel = "Dashboard",
}) {
    const [slide, setSlide] = useState(0);
    const [copiedLink, setCopiedLink] = useState(false);

    const goNext = useCallback(() => {
        setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
    }, []);

    const goPrev = useCallback(() => {
        setSlide((s) => Math.max(0, s - 1));
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "ArrowRight" || e.key === " ") {
                e.preventDefault();
                goNext();
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                goPrev();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [goNext, goPrev]);

    const handleShare = async () => {
        if (!stats) return;
        const shareUrl = `${window.location.origin}/wrapped/share/${username}/${stats.year}/${stats.monthNumber}`;
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopiedLink(true);
            toast.success("Wrapped share link copied");
            setTimeout(() => setCopiedLink(false), 1800);
        } catch {
            toast.error("Could not copy share link");
        }
    };

    const content = (
        <div className={embedded ? "py-2 flex flex-col items-center" : "flex-1 flex flex-col items-center justify-center px-5 py-10"}>
            {embedded && !isPublic && onPrevMonth && onNextMonth && (
                <div className="w-full max-w-xl flex items-center justify-between mb-6">
                    <div>
                        <h1 className="font-heading text-3xl font-bold text-white">
                            Monthly Wrapped
                        </h1>
                        <p className="text-sm text-slate-400 mt-1">
                            Consistency, focus blocks, and top habits by month.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={onPrevMonth}
                            className="p-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white t-press cursor-pointer"
                            aria-label="Previous month"
                        >
                            <ArrowLeft size={14} />
                        </button>
                        <span className="font-mono text-xs text-slate-200 min-w-[110px] text-center">
                            {stats ? `${stats.month} ${stats.year}` : "Loading..."}
                        </span>
                        <button
                            type="button"
                            onClick={onNextMonth}
                            className="p-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white t-press cursor-pointer"
                            aria-label="Next month"
                        >
                            <ArrowRight size={14} />
                        </button>
                    </div>
                </div>
            )}
            {loading ? (
                    <div className="commit-surface rounded-2xl p-10 max-w-md w-full text-center space-y-3">
                        <div className="w-6 h-6 border-2 border-white/20 border-t-blue-400 rounded-full animate-spin mx-auto" />
                        <p className="text-xs font-mono text-slate-400">
                            Compiling monthly summary...
                        </p>
                    </div>
                ) : errorState || !stats?.hasData ? (
                    <div className="commit-surface rounded-2xl p-8 max-w-md w-full text-center space-y-4">
                        <h2 className="font-heading text-2xl font-bold text-white">
                            No activity recorded
                        </h2>
                        <p className="text-sm text-slate-400 leading-relaxed">
                            {errorState ||
                                "Commit a few habits or focus sessions this month to unlock your Monthly Wrapped."}
                        </p>
                        <Link
                            to={backTo}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#04060b] text-xs font-semibold t-press"
                        >
                            Return to {backLabel}
                        </Link>
                    </div>
                ) : (
                    <div className="w-full max-w-xl space-y-6">
                        {/* Segmented Slide Progress */}
                        <div className="flex items-center gap-2">
                            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setSlide(idx)}
                                    aria-label={`Slide ${idx + 1}`}
                                    className="flex-1 py-2 cursor-pointer group"
                                >
                                    <div
                                        className={`h-1 rounded-full transition-colors duration-200 ${
                                            idx === slide
                                                ? "bg-blue-400"
                                                : idx < slide
                                                ? "bg-white/40"
                                                : "bg-white/15 group-hover:bg-white/25"
                                        }`}
                                    />
                                </button>
                            ))}
                        </div>

                        {/* Slide Surface */}
                        <BorderBeam
                            colorVariant="ice"
                            size="md"
                            theme="dark"
                            active={slide === TOTAL_SLIDES - 1}
                            strength={0.6}
                            duration={4.5}
                            borderRadius={20}
                        >
                            <div className="commit-surface-elevated rounded-[20px] p-7 sm:p-9 min-h-[380px] flex flex-col justify-between">
                                {slide === 0 && (
                                    <div className="space-y-6 my-auto">
                                        <div className="font-mono text-xs text-blue-300 uppercase tracking-wider">
                                            {isPublic ? `@${username} · ` : ""}
                                            {stats.month} {stats.year}
                                        </div>
                                        <h1 className="font-heading text-4xl sm:text-5xl font-bold text-white leading-tight">
                                            <TextMorph>{`${stats.total} commits logged.`}</TextMorph>
                                        </h1>
                                        <p className="text-slate-300 text-base leading-relaxed">
                                            You showed up on{" "}
                                            <span className="font-mono text-white font-semibold">
                                                {stats.activeDays}
                                            </span>{" "}
                                            of {stats.totalDaysInMonth} days, reaching a{" "}
                                            <span className="font-mono text-blue-300 font-semibold">
                                                {stats.completionRate}%
                                            </span>{" "}
                                            monthly cadence.
                                        </p>
                                        <div className="pt-2">
                                            <MonthHeatmap
                                                year={stats.year}
                                                monthNumber={stats.monthNumber}
                                                dailyCounts={stats.dailyCounts}
                                            />
                                        </div>
                                    </div>
                                )}

                                {slide === 1 && (
                                    <div className="space-y-6 my-auto">
                                        <div className="font-mono text-xs text-blue-300 uppercase tracking-wider">
                                            Top habits
                                        </div>
                                        <h2 className="font-heading text-3xl font-bold text-white">
                                            {stats.topHabit?.title || "Your active routine"}
                                        </h2>
                                        <p className="text-sm text-slate-400">
                                            Led your month with {stats.topHabit?.count || 0} commits
                                            and a {stats.topHabit?.streak || 0}-day best run.
                                        </p>
                                        <div className="space-y-3 pt-2">
                                            {(stats.topHabits || []).map((h) => {
                                                const maxCount = Math.max(
                                                    1,
                                                    ...(stats.topHabits || []).map((x) => x.count)
                                                );
                                                const pct = Math.round((h.count / maxCount) * 100);
                                                return (
                                                    <div key={h.habitId} className="space-y-1.5">
                                                        <div className="flex justify-between text-xs">
                                                            <span className="text-slate-200 font-medium truncate pr-3">
                                                                {h.title}
                                                            </span>
                                                            <span className="font-mono text-blue-300 shrink-0">
                                                                {h.count} commits
                                                            </span>
                                                        </div>
                                                        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                                            <div
                                                                className="h-full rounded-full"
                                                                style={{
                                                                    width: `${pct}%`,
                                                                    backgroundColor:
                                                                        h.color || "#3b82f6",
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {slide === 2 && (
                                    <div className="space-y-6 my-auto">
                                        <div className="font-mono text-xs text-blue-300 uppercase tracking-wider">
                                            Deep focus & peak window
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                                                <span className="text-xs text-slate-400 block">
                                                    Focus logged
                                                </span>
                                                <span className="font-mono text-3xl font-bold text-white mt-1 block">
                                                    {stats.totalFocusHours}h
                                                </span>
                                            </div>
                                            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                                                <span className="text-xs text-slate-400 block">
                                                    Peak window
                                                </span>
                                                <span className="font-mono text-xl sm:text-2xl font-bold text-blue-300 mt-2 block">
                                                    {stats.productiveTime}
                                                </span>
                                            </div>
                                        </div>

                                        {stats.topFocusHabits && stats.topFocusHabits.length > 0 ? (
                                            <div className="space-y-2">
                                                <p className="text-xs text-slate-400">
                                                    Most focused habits
                                                </p>
                                                {stats.topFocusHabits.map((fh) => (
                                                    <div
                                                        key={fh.habitId}
                                                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs"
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
                                            <p className="text-xs text-slate-400">
                                                Run focus timer sessions on the web or via{" "}
                                                <code className="font-mono text-slate-200">
                                                    commit timer
                                                </code>{" "}
                                                to track deep work hours next month.
                                            </p>
                                        )}
                                    </div>
                                )}

                                {slide === 3 && (
                                    <div className="space-y-5 my-auto">
                                        <div className="font-mono text-xs text-blue-300 uppercase tracking-wider">
                                            Cadence profile
                                        </div>
                                        <h2 className="font-heading text-4xl font-bold text-white">
                                            {stats.persona}
                                        </h2>
                                        <p className="text-base text-slate-300 leading-relaxed max-w-md">
                                            {stats.personaDesc}
                                        </p>
                                        <div className="pt-3 flex flex-wrap gap-6 font-mono text-xs border-t border-white/[0.08]">
                                            <div>
                                                <span className="text-slate-500 block">
                                                    BEST MONTH STREAK
                                                </span>
                                                <span className="text-white font-semibold text-base">
                                                    {stats.longestStreakInMonth} days
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-slate-500 block">
                                                    COMPLETION RATE
                                                </span>
                                                <span className="text-blue-300 font-semibold text-base">
                                                    {stats.completionRate}%
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {slide === 4 && (
                                    <div className="space-y-5">
                                        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                                            <div>
                                                <p className="font-mono text-[11px] text-blue-300 uppercase tracking-wider">
                                                    {stats.month} {stats.year} Summary
                                                </p>
                                                <h2 className="font-heading text-2xl font-bold text-white mt-0.5">
                                                    {stats.persona}
                                                </h2>
                                            </div>
                                            {username && (
                                                <span className="font-mono text-xs text-slate-400">
                                                    @{username}
                                                </span>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                                                <span className="text-[11px] text-slate-400 block">
                                                    Commits
                                                </span>
                                                <span className="font-mono text-xl font-bold text-white">
                                                    {stats.total}
                                                </span>
                                            </div>
                                            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                                                <span className="text-[11px] text-slate-400 block">
                                                    Active days
                                                </span>
                                                <span className="font-mono text-xl font-bold text-white">
                                                    {stats.activeDays}/{stats.totalDaysInMonth}
                                                </span>
                                            </div>
                                            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                                                <span className="text-[11px] text-slate-400 block">
                                                    Focus
                                                </span>
                                                <span className="font-mono text-xl font-bold text-blue-300">
                                                    {stats.totalFocusHours}h
                                                </span>
                                            </div>
                                            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                                                <span className="text-[11px] text-slate-400 block">
                                                    Best run
                                                </span>
                                                <span className="font-mono text-xl font-bold text-white">
                                                    {stats.longestStreakInMonth}d
                                                </span>
                                            </div>
                                        </div>

                                        <MonthHeatmap
                                            year={stats.year}
                                            monthNumber={stats.monthNumber}
                                            dailyCounts={stats.dailyCounts}
                                        />

                                        <div className="flex flex-wrap items-center gap-2.5 pt-2">
                                            {!isPublic && username && (
                                                <button
                                                    type="button"
                                                    onClick={handleShare}
                                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer"
                                                >
                                                    {copiedLink ? (
                                                        <Check size={14} />
                                                    ) : (
                                                        <Share2 size={14} />
                                                    )}
                                                    <TextMorph>
                                                        {copiedLink ? "Link copied" : "Share summary"}
                                                    </TextMorph>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => setSlide(0)}
                                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 t-press cursor-pointer"
                                            >
                                                <RotateCcw size={13} />
                                                Replay
                                            </button>
                                            {isPublic && (
                                                <Link
                                                    to="/signup"
                                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press"
                                                >
                                                    Get started
                                                    <ArrowRight size={13} />
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Bottom Slide Controls */}
                                <div className="pt-6 mt-6 border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
                                    <button
                                        type="button"
                                        onClick={goPrev}
                                        disabled={slide === 0}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/[0.06] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                                    >
                                        <ArrowLeft size={13} />
                                        Prev
                                    </button>
                                    <span className="font-mono text-[11px]">
                                        {slide + 1} / {TOTAL_SLIDES}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={goNext}
                                        disabled={slide === TOTAL_SLIDES - 1}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/[0.06] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                                    >
                                        Next
                                        <ArrowRight size={13} />
                                    </button>
                                </div>
                            </div>
                        </BorderBeam>
                    </div>
                )}
            </div>
    );

    if (embedded) {
        return content;
    }

    return (
        <div className="min-h-screen commit-app-bg text-slate-100 flex flex-col">
            <header className="h-16 border-b border-white/[0.08] bg-[#04060b]/80 backdrop-blur-xl">
                <div className="max-w-4xl mx-auto px-5 h-full flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Link
                            to={backTo}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white t-press"
                        >
                            <ArrowLeft size={14} />
                            {backLabel}
                        </Link>
                        <span className="text-white/15">|</span>
                        <CommitLogo size={22} />
                    </div>
                </div>
            </header>
            {content}
        </div>
    );
}
