import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Lock,
    Pause,
    Play,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";
import { BorderBeam } from "border-beam";
import { toast } from "react-hot-toast";
import CommitLogo from "./CommitLogo";
import TierEmblem from "./wrapped/TierEmblem";
import WrappedSlideContent from "./wrapped/WrappedSlides";
import { createWrappedAudioEngine } from "../utils/wrappedAudio";
import { exportWrappedCardPng } from "../utils/wrappedCardExport";
import { getTotalWrappedSlides } from "../utils/wrappedSchedule";

const SLIDE_DURATION_MS = 6800;

export default function WrappedViewer(props) {
    const deckKey = `${props.stats?.periodType || "m"}-${props.stats?.year || "y"}-${
        props.stats?.monthNumber || "all"
    }`;
    return <WrappedViewerInner key={deckKey} {...props} />;
}

function WrappedViewerInner({
    stats,
    loading,
    errorState,
    errorStatus = 0,
    isPublic = false,
    username = "",
    onClose = null,
    initialUnsealed = false,
    getSharedAudioEngine = null,
    privacy = null,
    onToggleHideHabitNames = null,
    updatingPrivacy = false,
    backTo = "/dashboard",
    backLabel = "Dashboard",
}) {
    const totalSlides = getTotalWrappedSlides(stats);
    const [slide, setSlide] = useState(0);
    const [direction, setDirection] = useState("next");
    const [unsealed, setUnsealed] = useState(initialUnsealed);
    const [paused, setPaused] = useState(false);
    const [muted, setMuted] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [downloadingCard, setDownloadingCard] = useState(false);

    const ownedAudioRef = useRef(null);
    const activeBarRef = useRef(null);
    const pointerDownRef = useRef(null);
    const holdTimeoutRef = useRef(null);
    const heldPauseRef = useRef(false);
    const slideStartElapsedRef = useRef(0);

    const getAudio = useCallback(() => {
        if (getSharedAudioEngine) return getSharedAudioEngine();
        if (!ownedAudioRef.current) {
            ownedAudioRef.current = createWrappedAudioEngine();
        }
        return ownedAudioRef.current;
    }, [getSharedAudioEngine]);

    // Clean up owned audio engine on unmount (or stop ambient if shared)
    useEffect(() => {
        if (initialUnsealed && stats?.hasData && !stats?.locked) {
            const audio = getAudio();
            audio.unlock().then(() => {
                audio.playUnseal();
                audio.startAmbient();
            });
        }
        return () => {
            if (getSharedAudioEngine) {
                getSharedAudioEngine().stopAmbient();
            } else if (ownedAudioRef.current) {
                ownedAudioRef.current.dispose();
                ownedAudioRef.current = null;
            }
        };
    }, [initialUnsealed, stats?.hasData, stats?.locked, getAudio, getSharedAudioEngine]);

    const goNext = useCallback(() => {
        setDirection("next");
        slideStartElapsedRef.current = 0;
        setSlide((s) => Math.min(totalSlides - 1, s + 1));
    }, [totalSlides]);

    const goPrev = useCallback(() => {
        setDirection("prev");
        slideStartElapsedRef.current = 0;
        setSlide((s) => Math.max(0, s - 1));
    }, []);

    const jumpToSlide = useCallback(
        (idx) => {
            setDirection(idx >= slide ? "next" : "prev");
            slideStartElapsedRef.current = 0;
            setSlide(Math.max(0, Math.min(totalSlides - 1, idx)));
        },
        [slide, totalSlides]
    );

    const handleReplay = useCallback(() => {
        setDirection("prev");
        slideStartElapsedRef.current = 0;
        setPaused(false);
        setSlide(0);
        const audio = getAudio();
        audio.unlock().then(() => audio.playUnseal());
    }, [getAudio]);

    const handleUnsealClick = async () => {
        const audio = getAudio();
        await audio.unlock();
        audio.playUnseal();
        audio.startAmbient();
        slideStartElapsedRef.current = 0;
        setUnsealed(true);
    };

    const handleToggleMute = useCallback(() => {
        const audio = getAudio();
        const nextMuted = !muted;
        audio.setMuted(nextMuted);
        setMuted(nextMuted);
    }, [getAudio, muted]);

    // Audio choreography per slide
    useEffect(() => {
        if (!unsealed || !stats?.hasData || stats?.locked) return undefined;
        const audio = getAudio();
        const isFinale = slide === totalSlides - 1;
        const tierSlideIndex = stats.periodType === "yearly" ? 5 : 4;

        audio.updateAmbientForSlide(slide, isFinale);

        if (slide > 0) {
            audio.playSlideTransition(slide, totalSlides);
        }

        const milestoneTimers = [];
        if (slide === tierSlideIndex) {
            const tierTimer = setTimeout(() => {
                audio.playTierReveal(stats.tier?.level || 2);
            }, 140);
            milestoneTimers.push(tierTimer);

            const count = Math.min(4, stats.milestones?.length || 0);
            for (let i = 0; i < count; i++) {
                const t = setTimeout(() => {
                    audio.playMilestonePop(i);
                }, 420 + i * 110);
                milestoneTimers.push(t);
            }
        }

        return () => {
            milestoneTimers.forEach((t) => clearTimeout(t));
        };
    }, [slide, unsealed, stats, totalSlides, getAudio]);

    // Lock body scroll when rendered as a full-screen modal theater
    useEffect(() => {
        if (!onClose) return undefined;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [onClose]);

    // Gently duck soundtrack when story is paused
    useEffect(() => {
        if (!unsealed) return;
        getAudio().setDucking?.(paused);
    }, [paused, unsealed, getAudio]);

    // Smooth 60fps auto-advance story bar (no React state per frame)
    useEffect(() => {
        if (!unsealed || paused || !stats?.hasData || stats?.locked) return undefined;
        const isFinale = slide >= totalSlides - 1;
        if (isFinale) {
            if (activeBarRef.current) {
                activeBarRef.current.style.transform = "scaleX(1)";
            }
            return undefined;
        }

        const reducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (reducedMotion) {
            if (activeBarRef.current) {
                activeBarRef.current.style.transform = "scaleX(1)";
            }
            return undefined;
        }

        let rafId = 0;
        const startTime = performance.now() - slideStartElapsedRef.current;

        const tick = (now) => {
            const elapsed = now - startTime;
            slideStartElapsedRef.current = elapsed;
            const ratio = Math.min(1, elapsed / SLIDE_DURATION_MS);

            if (activeBarRef.current) {
                activeBarRef.current.style.transform = `scaleX(${ratio})`;
            }

            if (ratio >= 1) {
                slideStartElapsedRef.current = 0;
                setDirection("next");
                setSlide((s) => Math.min(totalSlides - 1, s + 1));
                return;
            }
            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [slide, unsealed, paused, stats?.hasData, stats?.locked, totalSlides]);

    // Keyboard controls
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape" && onClose) {
                e.preventDefault();
                onClose();
                return;
            }
            if (!unsealed) return;
            if (e.key === "ArrowRight" || e.key === " ") {
                e.preventDefault();
                goNext();
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                goPrev();
            } else if (e.key.toLowerCase() === "p") {
                e.preventDefault();
                setPaused((prev) => !prev);
            } else if (e.key.toLowerCase() === "m") {
                e.preventDefault();
                handleToggleMute();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [unsealed, onClose, goNext, goPrev, handleToggleMute]);

    // Pointer tap zones & hold-to-pause on card stage
    const handleStagePointerDown = (e) => {
        if (!unsealed || e.target.closest("button, a")) return;
        pointerDownRef.current = { x: e.clientX, time: performance.now() };
        heldPauseRef.current = false;
        holdTimeoutRef.current = setTimeout(() => {
            heldPauseRef.current = true;
            setPaused(true);
        }, 180);
    };

    const handleStagePointerUp = (e) => {
        if (holdTimeoutRef.current) {
            clearTimeout(holdTimeoutRef.current);
            holdTimeoutRef.current = null;
        }
        if (heldPauseRef.current) {
            heldPauseRef.current = false;
            setPaused(false);
            pointerDownRef.current = null;
            return;
        }
        const down = pointerDownRef.current;
        pointerDownRef.current = null;
        if (!down || !unsealed || e.target.closest("button, a")) return;

        const elapsed = performance.now() - down.time;
        if (elapsed > 260) return;

        const rect = e.currentTarget.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        if (relX < 0.26) {
            goPrev();
        } else if (relX > 0.74) {
            goNext();
        }
    };

    const handleStagePointerCancel = () => {
        if (holdTimeoutRef.current) {
            clearTimeout(holdTimeoutRef.current);
            holdTimeoutRef.current = null;
        }
        if (heldPauseRef.current) {
            heldPauseRef.current = false;
            setPaused(false);
        }
        pointerDownRef.current = null;
    };

    const handleShare = async () => {
        if (!stats || !username) return;
        if (!isPublic && privacy?.allowPublicWrapped === false) {
            toast.error("Enable Public Wrapped links in Profile → Privacy first");
            return;
        }
        const shareUrl =
            stats.periodType === "yearly"
                ? `${window.location.origin}/wrapped/share/${username}/year/${stats.year}`
                : `${window.location.origin}/wrapped/share/${username}/${stats.year}/${stats.monthNumber}`;
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopiedLink(true);
            toast.success("Wrapped share link copied");
            setTimeout(() => setCopiedLink(false), 1800);
        } catch {
            toast.error("Could not copy share link");
        }
    };

    const handleDownloadCard = async () => {
        if (!stats || downloadingCard) return;
        setDownloadingCard(true);
        try {
            const hideHabitNames = Boolean(
                stats.habitNamesHidden || (!isPublic && privacy?.hideHabitNamesOnShare !== false)
            );
            const ok = await exportWrappedCardPng({ stats, username, hideHabitNames });
            if (ok) {
                toast.success("Wrapped card saved as PNG");
            } else {
                toast.error("Could not export PNG card");
            }
        } catch {
            toast.error("Could not export PNG card");
        } finally {
            setDownloadingCard(false);
        }
    };

    const handleTickSound = useCallback(() => {
        getAudio().playTick();
    }, [getAudio]);

    const periodTitle = stats
        ? stats.periodType === "yearly"
            ? `${stats.year} Year in Review`
            : `${stats.month} ${stats.year}`
        : "Wrapped";

    const isOverlay = Boolean(onClose);
    const containerClass = isOverlay
        ? "t-wrapped-backdrop commit-theater-overlay text-slate-100 flex flex-col"
        : "min-h-screen commit-app-bg text-slate-100 flex flex-col";

    const theaterMarkup = (
        <div
            className={containerClass}
            role={isOverlay ? "dialog" : undefined}
            aria-modal={isOverlay ? "true" : undefined}
        >
            {/* Top Theater Control Bar */}
            <header className="h-14 shrink-0 border-b border-white/[0.08] bg-[#04060b]/80 backdrop-blur-xl">
                <div className="max-w-3xl mx-auto px-5 h-full flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                        {onClose ? (
                            <button
                                type="button"
                                onClick={onClose}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white t-press cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                Back to Vault
                            </button>
                        ) : (
                            <Link
                                to={backTo}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white t-press"
                            >
                                <ArrowLeft size={14} />
                                {backLabel}
                            </Link>
                        )}
                        <span className="text-white/15">|</span>
                        <CommitLogo size={20} />
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {unsealed && stats?.hasData && !stats?.locked && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setPaused((p) => !p)}
                                    aria-label={paused ? "Resume story" : "Pause story"}
                                    title={paused ? "Resume (P)" : "Pause (P)"}
                                    className="w-8 h-8 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white flex items-center justify-center t-press cursor-pointer"
                                >
                                    {paused ? <Play size={13} /> : <Pause size={13} />}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleToggleMute}
                                    aria-label={muted ? "Unmute audio" : "Mute audio"}
                                    title={muted ? "Unmute (M)" : "Mute (M)"}
                                    className="w-8 h-8 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white flex items-center justify-center t-press cursor-pointer"
                                >
                                    {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                                </button>
                            </>
                        )}
                        {onClose && (
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close Wrapped"
                                className="w-8 h-8 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white flex items-center justify-center t-press cursor-pointer"
                            >
                                <X size={15} />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Theater Stage */}
            <div className="flex-1 flex flex-col items-center justify-center px-5 py-4 sm:py-6">
                {loading ? (
                    <div className="commit-surface rounded-2xl p-10 max-w-md w-full text-center space-y-3">
                        <div className="w-6 h-6 border-2 border-white/20 border-t-blue-400 rounded-full animate-spin mx-auto" />
                        <p className="text-xs font-mono text-slate-400">
                            Compiling telemetry...
                        </p>
                    </div>
                ) : stats?.locked ? (
                    <div className="commit-surface-elevated rounded-2xl p-8 max-w-md w-full text-center space-y-4">
                        <div className="w-12 h-12 rounded-2xl border border-blue-400/25 bg-blue-500/10 text-blue-300 flex items-center justify-center mx-auto">
                            <Lock size={20} />
                        </div>
                        <div className="space-y-1.5">
                            <p className="font-mono text-[11px] uppercase tracking-wider text-blue-300">
                                {periodTitle}
                            </p>
                            <h2 className="font-heading text-2xl font-bold text-white">
                                This edition is sealed
                            </h2>
                            <p className="text-sm text-slate-400 leading-relaxed">
                                {stats.periodType === "yearly"
                                    ? `Yearly Wrapped unlocks on December 1 (${stats.daysUntilUnlock} days remaining).`
                                    : `Monthly Wrapped unlocks in the final week of the month (${stats.daysUntilUnlock} days remaining).`}
                            </p>
                        </div>
                        {onClose ? (
                            <button
                                type="button"
                                onClick={onClose}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#04060b] text-xs font-semibold t-press cursor-pointer"
                            >
                                Back to Vault
                            </button>
                        ) : (
                            <Link
                                to={backTo}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#04060b] text-xs font-semibold t-press"
                            >
                                Return to {backLabel}
                            </Link>
                        )}
                    </div>
                ) : errorState || !stats?.hasData ? (
                    <div className="commit-surface rounded-2xl p-8 max-w-md w-full text-center space-y-4">
                        {errorStatus === 403 && (
                            <div className="w-12 h-12 rounded-2xl border border-blue-400/25 bg-blue-500/10 text-blue-300 flex items-center justify-center mx-auto">
                                <Lock size={20} />
                            </div>
                        )}
                        <h2 className="font-heading text-2xl font-bold text-white">
                            {errorStatus === 403 ? "Sharing disabled" : "No activity recorded"}
                        </h2>
                        <p className="text-sm text-slate-400 leading-relaxed">
                            {errorState ||
                                "Commit a few habits or focus sessions to unlock this Wrapped edition."}
                        </p>
                        {onClose ? (
                            <button
                                type="button"
                                onClick={onClose}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#04060b] text-xs font-semibold t-press cursor-pointer"
                            >
                                Back to Vault
                            </button>
                        ) : (
                            <Link
                                to={backTo}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#04060b] text-xs font-semibold t-press"
                            >
                                Return to {backLabel}
                            </Link>
                        )}
                    </div>
                ) : !unsealed ? (
                    /* Unseal Gate Curtain (for public share links / direct entry) */
                    <div className="w-full max-w-md">
                        <BorderBeam
                            colorVariant="ice"
                            size="md"
                            theme="dark"
                            active
                            strength={0.65}
                            duration={4.2}
                            borderRadius={24}
                            className="w-full block"
                        >
                            <div className="commit-surface-elevated rounded-[24px] p-8 sm:p-10 text-center space-y-6">
                                <TierEmblem level={stats.tier?.level || 2} size={90} />
                                <div className="space-y-2">
                                    <p className="font-mono text-xs uppercase tracking-wider text-blue-300">
                                        {isPublic ? `@${username} · ` : ""}
                                        {periodTitle}
                                    </p>
                                    <h1 className="font-heading text-3xl font-bold text-white">
                                        {stats.periodType === "yearly"
                                            ? "Year in Review Ready"
                                            : "Monthly Drop Ready"}
                                    </h1>
                                    <p className="text-sm text-slate-400 leading-relaxed">
                                        Unseal to start the interactive recap with studio audio and rank telemetry.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleUnsealClick}
                                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-sm font-semibold t-press cursor-pointer"
                                >
                                    <span>Unseal Wrapped</span>
                                    <ArrowRight size={15} />
                                </button>
                            </div>
                        </BorderBeam>
                    </div>
                ) : (
                    /* Active Story Deck */
                    <div className="w-full max-w-xl space-y-5">
                        {/* Auto-progress Segmented Bars */}
                        <div className="flex items-center gap-1.5">
                            {Array.from({ length: totalSlides }).map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => jumpToSlide(idx)}
                                    aria-label={`Slide ${idx + 1} of ${totalSlides}`}
                                    className="flex-1 py-2 cursor-pointer group"
                                >
                                    <div className="h-1 rounded-full bg-white/15 overflow-hidden group-hover:bg-white/25 transition-colors">
                                        {idx < slide ? (
                                            <div className="h-full w-full bg-blue-400/80" />
                                        ) : idx === slide ? (
                                            <div
                                                ref={activeBarRef}
                                                className="h-full w-full bg-[#93c5fd] origin-left"
                                                style={{
                                                    transform:
                                                        slide === totalSlides - 1
                                                            ? "scaleX(1)"
                                                            : "scaleX(0)",
                                                }}
                                            />
                                        ) : null}
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Story Stage Card */}
                        <BorderBeam
                            colorVariant="ice"
                            size="md"
                            theme="dark"
                            active={slide === totalSlides - 1}
                            strength={0.65}
                            duration={4.5}
                            borderRadius={22}
                            className="w-full block"
                        >
                            <div
                                onPointerDown={handleStagePointerDown}
                                onPointerUp={handleStagePointerUp}
                                onPointerCancel={handleStagePointerCancel}
                                className="commit-surface-elevated rounded-[22px] p-6 sm:p-8 min-h-[400px] flex flex-col justify-between select-none"
                            >
                                <div
                                    key={slide}
                                    className={`flex-1 flex flex-col justify-center ${
                                        direction === "prev"
                                            ? "t-wrapped-slide-prev"
                                            : "t-wrapped-slide-next"
                                    }`}
                                >
                                    <WrappedSlideContent
                                        stats={stats}
                                        slide={slide}
                                        isPublic={isPublic}
                                        username={username}
                                        onTick={handleTickSound}
                                        onShare={handleShare}
                                        copiedLink={copiedLink}
                                        onDownloadCard={handleDownloadCard}
                                        downloadingCard={downloadingCard}
                                        onReplay={handleReplay}
                                        privacy={privacy}
                                        onToggleHideHabitNames={onToggleHideHabitNames}
                                        updatingPrivacy={updatingPrivacy}
                                    />
                                </div>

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
                                    <span className="font-mono text-[11px] flex items-center gap-2">
                                        <span>
                                            {slide + 1} / {totalSlides}
                                        </span>
                                        {paused && slide < totalSlides - 1 && (
                                            <span className="text-blue-300">PAUSED</span>
                                        )}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={goNext}
                                        disabled={slide === totalSlides - 1}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/[0.06] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                                    >
                                        Next
                                        <ArrowRight size={13} />
                                    </button>
                                </div>
                            </div>
                        </BorderBeam>

                        <p className="text-center font-mono text-[11px] text-slate-500">
                            Hold stage to pause · Tap edges or use ← / → · [M] audio
                        </p>
                    </div>
                )}
            </div>
        </div>
    );

    if (isOverlay && typeof document !== "undefined") {
        return createPortal(theaterMarkup, document.body);
    }

    return theaterMarkup;
}
