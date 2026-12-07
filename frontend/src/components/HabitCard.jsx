import { Link } from "react-router-dom";
import { Archive, Check, Circle, Clock, Lock, Pencil, Play, RotateCcw, Trash2 } from "lucide-react";
import { TextMorph } from "torph/react";
import Skeleton from "./Skeleton";

function daysSince(dateValue) {
    if (!dateValue) return 1;
    const then = new Date(dateValue);
    const now = new Date();
    then.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    return Math.max(1, Math.floor((now - then) / 86400000) + 1);
}

export function HabitCardSkeleton() {
    return (
        <div className="commit-surface rounded-2xl p-5 min-h-[248px] flex flex-col justify-between">
            <div className="space-y-3">
                <div className="flex justify-between">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-12" />
                </div>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
            </div>
            <div className="space-y-3 pt-4">
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-10 w-full rounded-xl" />
            </div>
        </div>
    );
}

export default function HabitCard({
    habit,
    activeTab,
    isExiting,
    onEdit,
    onArchive,
    onDelete,
    onMarkDone,
    onUndoToday,
}) {
    if (!habit) return null;

    const habitId = habit._id || habit.id;
    const isDaily = habit.type === "daily";
    const isDone = Boolean(habit.completedToday);
    const isArchived = activeTab === "archived";

    const elapsedDays = daysSince(habit.createdAt);
    const completionsCount = habit.completionsCount || 0;
    const successRate = Math.min(100, Math.round((completionsCount / elapsedDays) * 100));
    const currentStreak = habit.currentStreak || 0;
    const maxStreak = habit.maxStreak || 0;
    const accentColor = habit.color || "#3b82f6";

    return (
        <article
            className={`group commit-surface t-hover-lift rounded-2xl p-5 flex flex-col justify-between min-h-[252px] transition-opacity duration-200 ${
                isDone && !isArchived ? "border-blue-400/30" : ""
            } ${isExiting ? "opacity-0 scale-95" : "opacity-100 scale-100"}`}
        >
            <div>
                {/* Top metadata row */}
                <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400 min-w-0">
                        <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: accentColor }}
                        />
                        <span className="truncate">{habit.category || "General"}</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-slate-500">
                            {isDaily ? "Daily" : "Task"}
                        </span>
                        {habit.isPrivate && (
                            <span
                                title="Private habit — always masked when sharing"
                                className="inline-flex items-center text-blue-300/80"
                            >
                                <Lock size={11} />
                            </span>
                        )}
                    </div>

                    {/* Hover quick actions */}
                    <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                        {!isArchived && !isDone && (
                            <Link
                                to="/focus"
                                state={{ habitId }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-300 hover:bg-white/[0.06] t-press"
                                title="Start Focus Timer"
                                aria-label={`Focus timer for ${habit.title}`}
                            >
                                <Play size={14} />
                            </Link>
                        )}
                        {!isArchived && onEdit && (
                            <button
                                type="button"
                                onClick={() => onEdit(habit)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] t-press cursor-pointer"
                                title="Edit habit"
                                aria-label={`Edit ${habit.title}`}
                            >
                                <Pencil size={14} />
                            </button>
                        )}
                        {!isArchived ? (
                            <button
                                type="button"
                                onClick={() => onArchive(habitId)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/[0.06] t-press cursor-pointer"
                                title="Archive"
                                aria-label={`Archive ${habit.title}`}
                            >
                                <Archive size={14} />
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => onArchive(habitId)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-300 hover:bg-white/[0.06] t-press cursor-pointer"
                                    title="Restore"
                                    aria-label={`Restore ${habit.title}`}
                                >
                                    <RotateCcw size={14} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDelete(habitId)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/[0.06] t-press cursor-pointer"
                                    title="Delete permanently"
                                    aria-label={`Delete ${habit.title}`}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Title & description */}
                <h3 className="font-heading text-lg font-semibold text-white leading-snug break-words">
                    {habit.title || "Untitled habit"}
                </h3>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                    {habit.description?.trim()
                        ? habit.description
                        : isDaily
                        ? "Repeat every day"
                        : "One-time task"}
                </p>
            </div>

            {/* Metrics & Progress */}
            <div className="mt-4 pt-4 border-t border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between text-xs">
                    {isDaily ? (
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-mono text-xl font-bold text-white tabular-nums">
                                <TextMorph numbers>{currentStreak}</TextMorph>
                            </span>
                            <span className="text-slate-400">day streak</span>
                        </div>
                    ) : (
                        <span className="font-mono text-xs text-slate-300">
                            {isDone ? "Completed" : "Open"}
                        </span>
                    )}

                    <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                        {habit.totalFocusMinutes > 0 && (
                            <span className="inline-flex items-center gap-1 text-blue-300">
                                <Clock size={11} />
                                {habit.focusHours >= 1
                                    ? `${habit.focusHours}h`
                                    : `${habit.totalFocusMinutes}m`}
                            </span>
                        )}
                        {isDaily && <span>Best {maxStreak}d</span>}
                        {isDaily && <span>{successRate}%</span>}
                    </div>
                </div>

                {isDaily && (
                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                                width: `${successRate}%`,
                                backgroundColor: accentColor,
                            }}
                        />
                    </div>
                )}

                {!isArchived ? (
                    <div className="flex items-center gap-2 pt-1">
                        <button
                            type="button"
                            onClick={() =>
                                isDone && onUndoToday
                                    ? onUndoToday(habitId)
                                    : onMarkDone(habitId)
                            }
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold t-press cursor-pointer ${
                                isDone
                                    ? "bg-blue-500/20 text-blue-200 border border-blue-400/30 hover:bg-blue-500/30"
                                    : "bg-white text-[#04060b] hover:bg-blue-50"
                            }`}
                        >
                            {isDone ? <Check size={14} /> : <Circle size={13} />}
                            <TextMorph>
                                {isDone
                                    ? isDaily
                                        ? "Committed today"
                                        : "Completed"
                                    : isDaily
                                    ? "Commit today"
                                    : "Mark done"}
                            </TextMorph>
                        </button>
                    </div>
                ) : (
                    <div className="py-2 text-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-xs font-medium text-slate-400">
                        Archived
                    </div>
                )}
            </div>
        </article>
    );
}
