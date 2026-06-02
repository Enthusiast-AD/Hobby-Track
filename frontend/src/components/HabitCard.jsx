import { Link } from 'react-router-dom';
import {
    Archive,
    CalendarDays,
    Check,
    CheckCircle2,
    Circle,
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

const relativeDay = (dateValue,currentStreak, isDone) => {
    let days = daysSince(dateValue);
    if(isDone && days==0){
        days += 1
    }
    if(days==0){
        return `0%`;
    }
    return `${Math.round((currentStreak/days)*100)}%`;
    // if (days === null) return emptyLabel;
    // if (days === 0) return 'Today';
    // if (days === 1) return 'Yesterday';
    // return `${days} days ago`;
};

const totalDays = (dateValue,currentStreak, isDone) =>{
    let days = daysSince(dateValue)
    if(isDone && days==0){
        days += 1
    }
    if(days==0){
        return `0/0`
    }
    return `${currentStreak}/${days}`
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
    const currentStreak = habit.currentStreak || 0;
    const maxStreak = habit.maxStreak || 0;
    const streakProgress = maxStreak > 0 ? Math.min(100, Math.round((currentStreak / maxStreak) * 100)) : 0;

    const state = isArchived
        ? {
            label: 'Archived',
            note: 'Saved, but not active',
            accent: 'bg-yellow-500',
            badge: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-500/20',
            card: 'border-yellow-700/20 bg-yellow-50/50 dark:border-yellow-500/20 dark:bg-yellow-950/10'
        }
        : isDone
            ? {
                label: isDaily ? 'Done today' : 'Finished',
                note: isDaily ? 'Today is counted' : 'This task is complete',
                accent: 'bg-green-500',
                badge: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-500/20',
                card: 'border-green-700/30 bg-[#d4f5dd]/45 dark:border-green-500/20 dark:bg-green-950/20'
            }
            : {
                label: isDaily ? 'Ready today' : 'Open',
                note: isDaily ? 'One check-in keeps the chain alive' : 'Waiting for completion',
                accent: 'bg-[#002a20] dark:bg-white',
                badge: 'bg-[#002a20]/5 text-[#002a20]/70 border-[#002a20]/10 dark:bg-white/5 dark:text-gray-300 dark:border-white/10',
                card: 'border-[#002a20]/10 bg-white/90 dark:border-white/10 dark:bg-[#111]'
            };

    const typeBadge = isDaily
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-500/20'
        : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-500/20';

    return (
        <article
            className={`group relative flex min-h-[344px] border flex-col overflow-hidden rounded-3xl p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#002a20]/5 dark:hover:shadow-black/50 ${state.card} ${isExiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100 animate-in fade-in slide-in-from-bottom-4 duration-500'}`}
        >
            {/* <div className={`absolute inset-x-5 top-0 h-1 rounded-b-full ${state.accent}`} /> */}

            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${typeBadge}`}>
                            {isDaily ? 'Daily' : 'To-do'}
                        </span>
                        {/* <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${state.badge}`}>
                            {state.label}
                        </span> */}
                    </div>

                    <h3 className="break-words text-xl font-bold leading-tight text-[#002a20] dark:text-white">
                        {habit.title || 'Untitled habit'}
                    </h3>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[#002a20]/60 dark:text-gray-400">
                        {habitDescription(habit)}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-2xl border border-[#002a20]/10 bg-white/70 p-1 shadow-sm transition-opacity dark:border-white/10 dark:bg-white/5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    {!isArchived && !isDone && (
                        <Link
                            to="/focus"
                            state={{ habitId }}
                            className="rounded-xl p-2 text-[#002a20]/45 transition-colors hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:text-gray-400 dark:hover:bg-blue-500/10 dark:hover:text-blue-300"
                            title="Start Focus Session"
                            aria-label={`Start focus session for ${habit.title}`}
                        >
                            <Play size={17} />
                        </Link>
                    )}

                    {!isArchived ? (
                        <button
                            type="button"
                            onClick={() => onArchive(habitId)}
                            className="rounded-xl p-2 text-[#002a20]/45 transition-colors hover:bg-yellow-50 hover:text-yellow-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/40 dark:text-gray-400 dark:hover:bg-yellow-500/10 dark:hover:text-yellow-300"
                            title="Archive"
                            aria-label={`Archive ${habit.title}`}
                        >
                            <Archive size={17} />
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => onArchive(habitId)}
                                className="rounded-xl p-2 text-[#002a20]/45 transition-colors hover:bg-green-50 hover:text-green-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/40 dark:text-gray-400 dark:hover:bg-green-500/10 dark:hover:text-green-300"
                                title="Unarchive"
                                aria-label={`Unarchive ${habit.title}`}
                            >
                                <RotateCcw size={17} />
                            </button>
                            <button
                                type="button"
                                onClick={() => onDelete(habitId)}
                                className="rounded-xl p-2 text-[#002a20]/45 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 dark:text-gray-400 dark:hover:bg-red-500/10 dark:hover:text-red-300"
                                title="Delete Permanently"
                                aria-label={`Delete ${habit.title}`}
                            >
                                <Trash2 size={17} />
                            </button>
                        </>
                    )}
                </div>
            </div>

            <div className="mt-5 rounded-3xl  border-[#002a20]/10 bg-[#002a20]/5 p-4 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-[#002a20]/45 dark:text-gray-500">
                            {state.note}
                        </p>
                        {isDaily ? (
                            <p className="mt-2 flex items-end gap-2 text-[#002a20] dark:text-white">
                                <span className="text-4xl font-bold leading-none">{currentStreak}</span>
                                <span className="pb-1 text-sm font-semibold text-[#002a20]/55 dark:text-gray-400">day streak</span>
                            </p>
                        ) : (
                            <p className="mt-2 text-2xl font-bold text-[#002a20] dark:text-white">
                                {isDone ? 'Complete' : 'Ready'}
                            </p>
                        )}
                    </div>
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${isDone && !isArchived ? 'bg-green-600 text-white dark:bg-green-500 dark:text-black' : 'bg-white text-[#002a20]/65 dark:bg-black/20 dark:text-gray-300'}`}>
                        {isDaily ? <Flame size={22} /> : isDone ? <CheckCircle2 size={22} /> : <Sparkles size={22} />}
                    </div>
                </div>

                {isDaily && (
                    <div className="mt-4">
                        <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#002a20]/50 dark:text-gray-500">
                            <span className="flex items-center gap-1.5"><Trophy size={13} /> Best {maxStreak}</span>
                            <span>{maxStreak > 0 ? `${streakProgress}%` : 'New'}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#002a20]/10 dark:bg-white/10">
                            <div
                                className="h-full rounded-full bg-[#002a20] transition-all duration-500 dark:bg-green-400"
                                style={{ width: `${streakProgress}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>
            {isDaily && (
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl  border-[#002a20]/10 bg-white/55 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="font-bold uppercase tracking-wide text-[#002a20]/40 dark:text-gray-500">Total</p>
                    <p className="mt-1 font-semibold text-2xl text-[#002a20] dark:text-gray-200">{totalDays(habit.createdAt, habit.currentStreak, isDone)}</p>
                    {/* <p className="mt-0.5 text-[#002a20]/45 dark:text-gray-500">{formatDate(habit.lastCompletedDate)}</p> */}
                </div>
                <div className="rounded-2xl  border-[#002a20]/10 bg-white/55 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="font-bold uppercase tracking-wide text-[#002a20]/40 dark:text-gray-500">Success Rate</p>
                    <p className="mt-1 font-bold text-2xl text-[#002a20] dark:text-gray-200">{relativeDay(habit.createdAt, habit.currentStreak, isDone)}</p>
                    {/* <p className="mt-0.5 flex items-center gap-1 text-[#002a20]/45 dark:text-gray-500"><CalendarDays size={12} /> {formatDate(habit.createdAt)}</p> */}
                </div>
            </div>
            )}

            <div className="mt-auto pt-5">
                {!isArchived ? (
                    <button
                        type="button"
                        onClick={() => onMarkDone(habitId)}
                        className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002a20]/30 dark:focus-visible:ring-white/30 ${
                            isDone
                                ? 'bg-[#002a20] text-white shadow-lg shadow-[#002a20]/20 hover:bg-[#002a20]/90 dark:bg-green-600 dark:shadow-green-900/20 dark:hover:bg-green-500'
                                : ' border-[#002a20]/10 bg-white text-[#002a20] hover:bg-[#002a20] hover:text-white dark:border-white/10 dark:bg-white/5 dark:text-gray-200 dark:hover:bg-white dark:hover:text-black'
                        }`}
                    >
                        {isDone ? <><Check size={19} /> Completed</> : <><Circle size={18} /> {isDaily ? 'Check In' : 'Mark Done'}</>}
                    </button>
                ) : (
                    <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-yellow-200 bg-yellow-50 py-3.5 text-sm font-bold text-yellow-700 dark:border-yellow-500/20 dark:bg-yellow-900/20 dark:text-yellow-300">
                        <Archive size={17} /> Archived
                    </div>
                )}
            </div>
        </article>
    );
};

export { HabitCardSkeleton };
export default HabitCard;
