import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    ArrowRight,
    Calendar,
    Clock,
    Lock,
    Play,
    RotateCcw,
    Trophy,
} from "lucide-react";
import { BorderBeam } from "border-beam";
import { toast } from "react-hot-toast";
import AppShell from "../components/AppShell";
import WrappedViewer from "../components/WrappedViewer";
import { apiRequest, getLocalDate, getTzOffset } from "../lib/api";
import { createWrappedAudioEngine } from "../utils/wrappedAudio";
import {
    getMonthlySchedule,
    getYearlySchedule,
    isWrappedSeen,
    markWrappedSeen,
} from "../utils/wrappedSchedule";

export default function MonthlyWrapped({ user, onLogout, onUserUpdate }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [availability, setAvailability] = useState(null);
    const [loadingAvail, setLoadingAvail] = useState(true);
    const [archiveTab, setArchiveTab] = useState("monthly");
    const [privacy, setPrivacy] = useState(() => ({
        hideHabitNamesOnShare: user?.privacy?.hideHabitNamesOnShare !== false,
        isPublicProfile: user?.privacy?.isPublicProfile !== false,
        allowPublicWrapped: user?.privacy?.allowPublicWrapped !== false,
    }));
    const [updatingPrivacy, setUpdatingPrivacy] = useState(false);

    // Theater state
    const [theaterOpen, setTheaterOpen] = useState(false);
    const [theaterStats, setTheaterStats] = useState(null);
    const [theaterLoading, setTheaterLoading] = useState(false);
    const [theaterError, setTheaterError] = useState("");
    const [theaterUnsealed, setTheaterUnsealed] = useState(false);

    const sharedAudioRef = useRef(null);
    const autoLaunchedRef = useRef(false);

    const getSharedAudio = useCallback(() => {
        if (!sharedAudioRef.current) {
            sharedAudioRef.current = createWrappedAudioEngine();
        }
        return sharedAudioRef.current;
    }, []);

    useEffect(() => {
        return () => {
            if (sharedAudioRef.current) {
                sharedAudioRef.current.dispose();
                sharedAudioRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoadingAvail(true);
            try {
                const [data, privacyRes] = await Promise.all([
                    apiRequest(
                        `/activity/wrapped/availability?localDate=${getLocalDate()}&tzOffset=${getTzOffset()}`
                    ),
                    apiRequest("/users/privacy").catch(() => null),
                ]);
                if (!cancelled) {
                    setAvailability(data);
                    if (privacyRes) {
                        setPrivacy({
                            hideHabitNamesOnShare: privacyRes.hideHabitNamesOnShare !== false,
                            isPublicProfile: privacyRes.isPublicProfile !== false,
                            allowPublicWrapped: privacyRes.allowPublicWrapped !== false,
                        });
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    if (err.message === "UNAUTHORIZED") {
                        onLogout?.();
                    } else {
                        toast.error(err.message || "Could not load Wrapped vault");
                    }
                }
            } finally {
                if (!cancelled) setLoadingAvail(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [onLogout]);

    const openEdition = useCallback(
        async ({ type, year, month, fromUserClick = true }) => {
            if (fromUserClick) {
                const audio = getSharedAudio();
                audio.unlock().catch(() => {});
            }

            setTheaterUnsealed(fromUserClick);
            setTheaterOpen(true);
            setTheaterLoading(true);
            setTheaterError("");
            setTheaterStats(null);

            try {
                const tz = getTzOffset();
                const localDate = getLocalDate();
                const endpoint =
                    type === "yearly"
                        ? `/activity/wrapped/year/${year}?tzOffset=${tz}&localDate=${localDate}`
                        : `/activity/wrapped/${year}/${month}?tzOffset=${tz}&localDate=${localDate}`;

                const data = await apiRequest(endpoint);
                setTheaterStats(data);
                if (data?.hasData && !data?.locked) {
                    markWrappedSeen(type, year, month);
                }
            } catch (err) {
                setTheaterError(err.message || "Failed to load Wrapped edition");
            } finally {
                setTheaterLoading(false);
            }
        },
        [getSharedAudio]
    );

    // Handle ?launch=monthly or ?launch=yearly from Dashboard banner
    useEffect(() => {
        const launch = searchParams.get("launch");
        if (!launch || loadingAvail || !availability || autoLaunchedRef.current) return undefined;
        autoLaunchedRef.current = true;

        const targetDrop =
            launch === "yearly" && !availability.currentYear?.locked
                ? { type: "yearly", year: availability.currentYear.year }
                : launch === "monthly" && !availability.currentMonth?.locked
                ? {
                      type: "monthly",
                      year: availability.currentMonth.year,
                      month: availability.currentMonth.month,
                  }
                : null;

        if (!targetDrop) return undefined;

        const rafId = requestAnimationFrame(() => {
            setSearchParams({}, { replace: true });
            openEdition({
                ...targetDrop,
                fromUserClick: false,
            });
        });

        return () => cancelAnimationFrame(rafId);
    }, [searchParams, setSearchParams, loadingAvail, availability, openEdition]);

    const closeTheater = useCallback(() => {
        setTheaterOpen(false);
        sharedAudioRef.current?.stopAmbient();
    }, []);

    const handleToggleHideHabitNames = useCallback(async () => {
        if (updatingPrivacy) return;
        const previous = privacy;
        const nextVal = !privacy.hideHabitNamesOnShare;
        setPrivacy((prev) => ({ ...prev, hideHabitNamesOnShare: nextVal }));
        setUpdatingPrivacy(true);
        try {
            const res = await apiRequest("/users/privacy", {
                method: "PATCH",
                body: { hideHabitNamesOnShare: nextVal },
            });
            if (res?.privacy) {
                setPrivacy({
                    hideHabitNamesOnShare: res.privacy.hideHabitNamesOnShare !== false,
                    isPublicProfile: res.privacy.isPublicProfile !== false,
                    allowPublicWrapped: res.privacy.allowPublicWrapped !== false,
                });
            }
            if (res?.user && onUserUpdate) {
                onUserUpdate(res.user);
            }
            toast.success(
                nextVal
                    ? "Habit names hidden on share links & PNG"
                    : "Habit names visible on share links & PNG"
            );
        } catch (err) {
            setPrivacy(previous);
            toast.error(err.message || "Could not update privacy setting");
        } finally {
            setUpdatingPrivacy(false);
        }
    }, [privacy, updatingPrivacy, onUserUpdate]);

    const localMonthlyFallback = getMonthlySchedule();
    const localYearlyFallback = getYearlySchedule();

    const currentMonth = availability?.currentMonth || {
        year: localMonthlyFallback.year,
        month: localMonthlyFallback.month,
        monthName: localMonthlyFallback.monthName,
        locked: !localMonthlyFallback.isDropWindow,
        isDropWindow: localMonthlyFallback.isDropWindow,
        daysUntilUnlock: localMonthlyFallback.daysUntilUnlock,
        daysLeftInMonth: localMonthlyFallback.daysLeftInMonth,
        unlockDate: null,
        hasData: false,
        totalCommits: 0,
        activeDays: 0,
    };

    const currentYear = availability?.currentYear || {
        year: localYearlyFallback.year,
        locked: !localYearlyFallback.isDropWindow,
        isDropWindow: localYearlyFallback.isDropWindow,
        daysUntilUnlock: localYearlyFallback.daysUntilUnlock,
        unlockDate: null,
        hasData: false,
        totalCommits: 0,
        activeDays: 0,
    };

    const monthlySeen = isWrappedSeen("monthly", currentMonth.year, currentMonth.month);
    const yearlySeen = isWrappedSeen("yearly", currentYear.year);

    const availableMonths = availability?.availableMonths || [];
    const availableYears = availability?.availableYears || [];

    return (
        <AppShell user={user} onLogout={onLogout}>
            <div className="space-y-8">
                {/* Hub Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-blue-300">
                            Seasonal Telemetry & Ranks
                        </p>
                        <h1 className="font-heading text-3xl font-bold text-white mt-1">
                            Wrapped Vault
                        </h1>
                        <p className="text-sm text-slate-400 mt-1 max-w-xl">
                            Monthly editions unseal during the final 7 days of each month. Yearly editions unseal every December.
                        </p>
                    </div>
                </div>

                {/* Current Season Drop / Seal Cards */}
                {loadingAvail ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {[0, 1].map((i) => (
                            <div
                                key={i}
                                className="commit-surface rounded-2xl p-7 h-60 animate-pulse"
                            />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {/* Current Month Drop Card */}
                        {!currentMonth.locked ? (
                            <BorderBeam
                                colorVariant="ice"
                                size="md"
                                theme="dark"
                                active={!monthlySeen && currentMonth.hasData}
                                strength={0.6}
                                duration={4.5}
                                borderRadius={20}
                                className="w-full block"
                            >
                                <div className="commit-surface-elevated rounded-[20px] p-6 sm:p-7 h-full flex flex-col justify-between gap-5">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-[11px] uppercase tracking-wider text-blue-300">
                                                Monthly Drop · Live Now
                                            </span>
                                            <span className="font-mono text-[11px] text-slate-400">
                                                {currentMonth.daysLeftInMonth === 0
                                                    ? "Final day"
                                                    : `${currentMonth.daysLeftInMonth}d left in month`}
                                            </span>
                                        </div>
                                        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white">
                                            {currentMonth.monthName} {currentMonth.year}
                                        </h2>
                                        <p className="text-sm text-slate-300 leading-relaxed">
                                            {currentMonth.hasData
                                                ? `${currentMonth.totalCommits} commits across ${currentMonth.activeDays} active days ready to unseal.`
                                                : "Log at least one habit commit before the month closes to generate this edition."}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                                        <span className="font-mono text-xs text-slate-400">
                                            {monthlySeen ? "Viewed" : "Unseen edition"}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={!currentMonth.hasData}
                                            onClick={() =>
                                                openEdition({
                                                    type: "monthly",
                                                    year: currentMonth.year,
                                                    month: currentMonth.month,
                                                    fromUserClick: true,
                                                })
                                            }
                                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer disabled:opacity-40 disabled:cursor-default"
                                        >
                                            {monthlySeen ? (
                                                <RotateCcw size={13} />
                                            ) : (
                                                <Play size={13} />
                                            )}
                                            <span>
                                                {monthlySeen
                                                    ? "Replay Monthly"
                                                    : "Unseal Monthly"}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </BorderBeam>
                        ) : (
                            <div className="commit-surface rounded-[20px] p-6 sm:p-7 flex flex-col justify-between gap-5">
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                            <Lock size={12} className="text-blue-400" />
                                            Monthly Vault · Sealed
                                        </span>
                                        <span className="font-mono text-[11px] text-blue-300">
                                            Unlocks in {currentMonth.daysUntilUnlock}d
                                        </span>
                                    </div>
                                    <h2 className="font-heading text-2xl font-bold text-white">
                                        {currentMonth.monthName} {currentMonth.year}
                                    </h2>
                                    <p className="text-sm text-slate-400 leading-relaxed">
                                        Reveals during the final 7 days of {currentMonth.monthName}. Keep building your streak — {currentMonth.totalCommits} commits banked so far.
                                    </p>
                                </div>

                                <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                                    <div className="flex justify-between font-mono text-[11px] text-slate-400">
                                        <span>Month progress</span>
                                        <span>{localMonthlyFallback.progressPct}%</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-blue-500/70"
                                            style={{ width: `${localMonthlyFallback.progressPct}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Current Year Drop Card */}
                        {!currentYear.locked ? (
                            <BorderBeam
                                colorVariant="ice"
                                size="md"
                                theme="dark"
                                active={!yearlySeen && currentYear.hasData}
                                strength={0.65}
                                duration={4.2}
                                borderRadius={20}
                                className="w-full block"
                            >
                                <div className="commit-surface-elevated rounded-[20px] p-6 sm:p-7 h-full flex flex-col justify-between gap-5">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-[11px] uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                                                <Trophy size={12} />
                                                Annual Edition · Unlocked
                                            </span>
                                            <span className="font-mono text-[11px] text-slate-400">
                                                December Showcase
                                            </span>
                                        </div>
                                        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white">
                                            {currentYear.year} Year in Review
                                        </h2>
                                        <p className="text-sm text-slate-300 leading-relaxed">
                                            {currentYear.hasData
                                                ? `${currentYear.totalCommits} commits and ${currentYear.activeDays} active days distilled into your annual recap.`
                                                : `Log your first commit in ${currentYear.year} to generate your Year in Review.`}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                                        <span className="font-mono text-xs text-slate-400">
                                            {yearlySeen ? "Viewed" : "Unseen edition"}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={!currentYear.hasData}
                                            onClick={() =>
                                                openEdition({
                                                    type: "yearly",
                                                    year: currentYear.year,
                                                    fromUserClick: true,
                                                })
                                            }
                                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer disabled:opacity-40 disabled:cursor-default"
                                        >
                                            {yearlySeen ? (
                                                <RotateCcw size={13} />
                                            ) : (
                                                <Play size={13} />
                                            )}
                                            <span>
                                                {yearlySeen
                                                    ? `Replay ${currentYear.year}`
                                                    : `Unseal ${currentYear.year}`}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </BorderBeam>
                        ) : (
                            <div className="commit-surface rounded-[20px] p-6 sm:p-7 flex flex-col justify-between gap-5">
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                            <Lock size={12} className="text-blue-400" />
                                            Yearly Vault · Sealed
                                        </span>
                                        <span className="font-mono text-[11px] text-blue-300">
                                            Unlocks in {currentYear.daysUntilUnlock}d
                                        </span>
                                    </div>
                                    <h2 className="font-heading text-2xl font-bold text-white">
                                        {currentYear.year} Year in Review
                                    </h2>
                                    <p className="text-sm text-slate-400 leading-relaxed">
                                        Opens every December 1 with your full 12-month skyline, longest streak, and annual rank tier ({currentYear.totalCommits} commits logged YTD).
                                    </p>
                                </div>

                                <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                                    <div className="flex justify-between font-mono text-[11px] text-slate-400">
                                        <span>Year progress</span>
                                        <span>{localYearlyFallback.progressPct}%</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-blue-500/70"
                                            style={{ width: `${localYearlyFallback.progressPct}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Past Editions Archive */}
                <section className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="font-heading text-xl font-bold text-white">
                                Past Editions
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Replay any completed month or year in your history.
                            </p>
                        </div>

                        <div className="inline-flex p-1 rounded-xl border border-white/[0.1] bg-white/[0.04] self-start">
                            {[
                                {
                                    id: "monthly",
                                    label: `Monthly (${availableMonths.length})`,
                                },
                                {
                                    id: "yearly",
                                    label: `Yearly (${availableYears.length})`,
                                },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setArchiveTab(tab.id)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium t-press cursor-pointer ${
                                        archiveTab === tab.id
                                            ? "bg-white text-[#04060b] font-semibold"
                                            : "text-slate-400 hover:text-white"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loadingAvail ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {[0, 1, 2].map((i) => (
                                <div
                                    key={i}
                                    className="commit-surface rounded-2xl p-5 h-32 animate-pulse"
                                />
                            ))}
                        </div>
                    ) : archiveTab === "monthly" ? (
                        availableMonths.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {availableMonths.map((item) => {
                                    const seen = isWrappedSeen("monthly", item.year, item.month);
                                    return (
                                        <button
                                            key={`${item.year}-${item.month}`}
                                            type="button"
                                            onClick={() =>
                                                openEdition({
                                                    type: "monthly",
                                                    year: item.year,
                                                    month: item.month,
                                                    fromUserClick: true,
                                                })
                                            }
                                            className="commit-surface t-hover-lift rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-blue-400/35 cursor-pointer group"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-blue-300">
                                                    <Calendar size={12} />
                                                    {item.year}
                                                </span>
                                                <span className="font-mono text-[10px] text-slate-500">
                                                    {seen ? "Rewatch" : "Unsealed"}
                                                </span>
                                            </div>
                                            <div>
                                                <h3 className="font-heading text-lg font-bold text-white group-hover:text-blue-200 transition-colors">
                                                    {item.monthName}
                                                </h3>
                                                <p className="font-mono text-xs text-slate-400 mt-1">
                                                    {item.totalCommits} commits · {item.activeDays} active days
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-white/[0.06]">
                                                <span>Open Story Deck</span>
                                                <ArrowRight
                                                    size={13}
                                                    className="text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-transform"
                                                />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="commit-surface rounded-2xl p-8 text-center space-y-2">
                                <Clock size={18} className="text-slate-400 mx-auto" />
                                <p className="font-heading text-sm font-semibold text-white">
                                    No completed past months yet
                                </p>
                                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                    Completed months appear here permanently as soon as the calendar rolls over.
                                </p>
                            </div>
                        )
                    ) : availableYears.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {availableYears.map((item) => (
                                <button
                                    key={item.year}
                                    type="button"
                                    onClick={() =>
                                        openEdition({
                                            type: "yearly",
                                            year: item.year,
                                            fromUserClick: true,
                                        })
                                    }
                                    className="commit-surface t-hover-lift rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-blue-400/35 cursor-pointer group"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-blue-300">
                                            <Trophy size={12} />
                                            Annual Edition
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="font-heading text-2xl font-bold text-white group-hover:text-blue-200 transition-colors">
                                            {item.year}
                                        </h3>
                                        <p className="font-mono text-xs text-slate-400 mt-1">
                                            {item.totalCommits} commits · {item.activeDays} active days
                                        </p>
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-white/[0.06]">
                                        <span>Open Year in Review</span>
                                        <ArrowRight
                                            size={13}
                                            className="text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-transform"
                                        />
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="commit-surface rounded-2xl p-8 text-center space-y-2">
                            <Trophy size={18} className="text-slate-400 mx-auto" />
                            <p className="font-heading text-sm font-semibold text-white">
                                No completed past years yet
                            </p>
                            <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                Prior annual editions will be archived here after each calendar year concludes.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {theaterOpen && (
                <WrappedViewer
                    stats={theaterStats}
                    loading={theaterLoading}
                    errorState={theaterError}
                    username={user?.username || ""}
                    onClose={closeTheater}
                    initialUnsealed={theaterUnsealed}
                    getSharedAudioEngine={getSharedAudio}
                    privacy={privacy}
                    onToggleHideHabitNames={handleToggleHideHabitNames}
                    updatingPrivacy={updatingPrivacy}
                    backTo="/dashboard"
                    backLabel="Dashboard"
                />
            )}
        </AppShell>
    );
}
