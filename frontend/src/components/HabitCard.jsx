import { Link } from 'react-router-dom';
import {
    Archive,
    CalendarDays,
    Check,
    CheckCircle2,
    Circle,
    Clock,
    Flame,
    Play,
    RotateCcw,
    Sparkles,
    Trash2,
    Trophy
} from 'lucide-react';
import Skeleton from './Skeleton';

const dateFormatter = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
});

const formatDate = (dateValue) => {
    if (!dateValue) return 'Never';
    return dateFormatter.format(new Date(dateValue));
};

const daysSince = (dateValue) => {
    if (!dateValue) return null;

    const then = new Date(dateValue);
    const now = new Date();
    then.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);

    return Math.max(0, Math.floor((now - then) / 86400000));
};

const relativeDay = (dateValue, completionsCount, isDone) => {
    let days = daysSince(dateValue);
    if(isDone && days==0){
        days += 1
    }
    if(days==0){
        return `0%`;
    }
    const count = completionsCount || 0;
    return `${Math.round((count/days)*100)}%`;
};

const totalDays = (dateValue, completionsCount, isDone) =>{
    let days = daysSince(dateValue)
    if(isDone && days==0){
        days += 1
    }
    if(days==0){
        return `0/0`
    }
    const count = completionsCount || 0;
    return `${count}/${days}`
}

const habitDescription = (habit) => {
    if (habit.description?.trim()) return habit.description;
    return habit.type === 'daily' ? 'Repeat every day' : 'One-time task';
};

const HabitCardSkeleton = () => (
    <div className="relative min-h-[344px] overflow-hidden rounded-3xl border border-[#002a20]/10 bg-white/80 p-5 shadow-sm dark:border-white/10 dark:bg-[#111]">
        {/* <Skeleton className="absolute inset-x-5 top-0 h-1 rounded-b-full" /> */}
        <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-3">
                <div className="flex gap-2">
                    <Skeleton className="h-6 w-16 rounded-full" />
                    {/* <Skeleton className="h-6 w-20 rounded-full" /> */}
                </div>
                <Skeleton className="h-7 w-4/5" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
            </div>
            <Skeleton className="h-10 w-10 rounded-2xl" />
        </div>
        <Skeleton className="mt-5 h-24 w-full rounded-3xl" />
        <div className="mt-4 grid grid-cols-2 gap-3">
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-16 rounded-2xl" />
        </div>
        <Skeleton className="mt-5 h-12 w-full rounded-2xl" />
    </div>
);

const HabitCard = ({
    habit,
    activeTab,
    isExiting,
    onArchive,
    onDelete,
    onMarkDone
}) => {
    if (!habit) return null;

    const habitId = habit._id || habit.id;
    const isDaily = habit.type === 'daily';
    const isDone = Boolean(habit.completedToday);
    const isArchived = activeTab === 'archived';
    const days = daysSince(habit.createdAt) || 1;
    const completionsCount = habit.completionsCount || 0;
    const successRate = Math.min(100, Math.round((completionsCount / days) * 100));
    const currentStreak = habit.currentStreak || 0;
    const maxStreak = habit.maxStreak || 0;

    const state = isArchived
        ? {
            label: 'Archived',
            note: 'Saved, but not active',
            accent: 'bg-yellow-500',
            badge: 'bg-yellow-50 text-yellow-700 border-yellow-250/20 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-500/20',
            card: 'border-yellow-700/10 bg-yellow-50/10 dark:border-yellow-500/10 dark:bg-yellow-950/5'
        }
        : isDone
            ? {
                label: isDaily ? 'Done today' : 'Finished',
                note: isDaily ? 'Today is counted' : 'This task is complete',
                accent: 'bg-green-500',
                badge: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-500/20',
                card: 'border-[#10b981]/20 bg-gradient-to-b from-[#10b981]/[0.02] to-transparent dark:from-[#10b981]/[0.01]'
            }
            : {
                label: isDaily ? 'Ready today' : 'Open',
                note: isDaily ? 'One check-in keeps the chain alive' : 'Waiting for completion',
                accent: 'bg-[#002a20] dark:bg-white',
                badge: 'bg-[#002a20]/5 text-[#002a20]/70 border-[#002a20]/10 dark:bg-white/5 dark:text-gray-300 dark:border-white/10',
                card: 'border-black/[0.06] dark:border-white/[0.06] bg-white/90 dark:bg-[#0c0c0c]/90'
            };

    const typeBadge = isDaily
        ? 'bg-emerald-50 text-emerald-700 border-emerald-250/30 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-500/20'
        : 'bg-blue-50 text-blue-700 border-blue-250/30 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-500/20';

    return (
        <article
            className={`group relative flex min-h-[344px] border flex-col overflow-hidden rounded-3xl p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/[0.02] dark:hover:shadow-black/20 ${state.card} ${isExiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100 animate-in fade-in slide-in-from-bottom-4 duration-500'}`}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                    <div className="mb-3.5 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${typeBadge}`}>
                            {isDaily ? 'Daily' : 'To-do'}
                        </span>
                        <span 
                            className="rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                            style={{ 
                                color: habit.color || '#10b981', 
                                borderColor: `${habit.color || '#10b981'}25`,
                                backgroundColor: `${habit.color || '#10b981'}08`
                            }}
                        >
                            {habit.category || 'General'}
                        </span>
                        {habit.totalFocusMinutes > 0 && (
                            <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1 shadow-2xs">
                                <Clock size={10} className="inline text-emerald-600 dark:text-emerald-400" />
                                {habit.focusHours >= 1 ? `${habit.focusHours}h invested` : `${habit.totalFocusMinutes}m focus`}
                            </span>
                        )}
                    </div>

                    <h3 className="break-words text-xl font-bold leading-tight text-[#002a20] dark:text-white">
                        {habit.title || 'Untitled habit'}
                    </h3>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-[#002a20]/60 dark:text-gray-400">
                        {habitDescription(habit)}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-xl border border-black/[0.05] dark:border-white/[0.05] bg-white/80 p-1 shadow-sm transition-opacity dark:bg-black/40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    {!isArchived && !isDone && (
                        <Link
                            to="/focus"
                            state={{ habitId }}
                            className="rounded-lg p-2 text-[#002a20]/45 dark:text-neutral-400 transition-colors hover:bg-blue-500/10 hover:text-blue-500 focus-visible:outline-none"
                            title="Start Focus Session"
                            aria-label={`Start focus session for ${habit.title}`}
                        >
                            <Play size={15} />
                        </Link>
                    )}

                    {!isArchived ? (
                        <button
                            type="button"
                            onClick={() => onArchive(habitId)}
                            className="rounded-lg p-2 text-[#002a20]/45 dark:text-neutral-400 transition-colors hover:bg-yellow-500/10 hover:text-yellow-600 focus-visible:outline-none"
                            title="Archive"
                            aria-label={`Archive ${habit.title}`}
                        >
                            <Archive size={15} />
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => onArchive(habitId)}
                                className="rounded-lg p-2 text-[#002a20]/45 dark:text-neutral-400 transition-colors hover:bg-green-500/10 hover:text-green-500 focus-visible:outline-none"
                                title="Unarchive"
                                aria-label={`Unarchive ${habit.title}`}
                            >
                                <RotateCcw size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => onDelete(habitId)}
                                className="rounded-lg p-2 text-[#002a20]/45 dark:text-neutral-400 transition-colors hover:bg-red-500/10 hover:text-red-550 focus-visible:outline-none"
                                title="Delete Permanently"
                                aria-label={`Delete ${habit.title}`}
                            >
                                <Trash2 size={15} />
                            </button>
                        </>
                    )}
                </div>
            </div>

            <div className="mt-5 rounded-2xl border border-black/[0.04] dark:border-white/[0.04] bg-black/[0.015] dark:bg-white/[0.015] p-4">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#002a20]/45 dark:text-gray-500">
                            {state.note}
                        </p>
                        {isDaily ? (
                            <p className="mt-2 flex items-end gap-2 text-[#002a20] dark:text-white">
                                <span className="text-3xl font-black leading-none">{currentStreak}</span>
                                <span className="pb-0.5 text-xs font-semibold text-[#002a20]/55 dark:text-gray-400">day streak</span>
                            </p>
                        ) : (
                            <p className="mt-2 text-xl font-bold text-[#002a20] dark:text-white">
                                {isDone ? 'Complete' : 'Ready'}
                            </p>
                        )}
                    </div>
                    <div 
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${isDone && !isArchived ? 'text-white shadow-sm' : 'bg-white border border-black/[0.05] dark:border-transparent text-[#002a20]/65 dark:bg-white/5 dark:text-gray-300'}`}
                        style={isDone && !isArchived ? { backgroundColor: habit.color || '#10b981' } : {}}
                    >
                        {isDaily ? <Flame size={20} /> : isDone ? <CheckCircle2 size={20} /> : <Sparkles size={20} />}
                    </div>
                </div>

                {isDaily && (
                    <div className="mt-4">
                        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#002a20]/45 dark:text-gray-500">
                            <span className="flex items-center gap-1"><Trophy size={12} /> Best Streak: {maxStreak}d</span>
                            <span>{successRate}% Consistency</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/10">
                            <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${successRate}%`, backgroundColor: habit.color || '#10b981' }}
                            />
                        </div>
                    </div>
                )}
            </div>
            {isDaily && (
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl border border-black/[0.03] dark:border-white/[0.03] bg-black/[0.005] dark:bg-white/[0.005] p-3">
                    <p className="font-bold uppercase tracking-wider text-[9px] text-[#002a20]/45 dark:text-gray-500">Total</p>
                    <p className="mt-1 font-bold text-xl text-[#002a20] dark:text-gray-200">{totalDays(habit.createdAt, habit.completionsCount, isDone)}</p>
                </div>
                <div className="rounded-2xl border border-black/[0.03] dark:border-white/[0.03] bg-black/[0.005] dark:bg-white/[0.005] p-3">
                    <p className="font-bold uppercase tracking-wider text-[9px] text-[#002a20]/45 dark:text-gray-500">Success Rate</p>
                    <p className="mt-1 font-bold text-xl text-[#002a20] dark:text-gray-200">{relativeDay(habit.createdAt, habit.completionsCount, isDone)}</p>
                </div>
            </div>
            )}

            <div className="mt-auto pt-5">
                {!isArchived ? (
                    <button
                        type="button"
                        onClick={() => onMarkDone(habitId)}
                        style={isDone ? { backgroundColor: habit.color || '#10b981', color: '#ffffff' } : {}}
                        className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                            isDone
                                ? 'shadow-sm text-white'
                                : 'border border-[#002a20]/10 bg-white text-[#002a20] hover:bg-[#002a20] hover:text-white dark:border-white/10 dark:bg-white/5 dark:text-gray-200 dark:hover:bg-white dark:hover:text-black'
                        }`}
                    >
                        {isDone ? <><Check size={17} /> Completed</> : <><Circle size={16} /> {isDaily ? 'Check In' : 'Mark Done'}</>}
                    </button>
                ) : (
                    <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-yellow-200 bg-yellow-50 py-3 text-sm font-bold text-yellow-700 dark:border-yellow-500/20 dark:bg-yellow-900/20 dark:text-yellow-300">
                        <Archive size={15} /> Archived
                    </div>
                )}
            </div>
        </article>
    );
};

export { HabitCardSkeleton };
export default HabitCard;
