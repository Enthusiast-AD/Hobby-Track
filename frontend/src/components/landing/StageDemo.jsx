import { useEffect, useMemo, useState } from "react";
import { BorderBeam } from "border-beam";
import { TextMorph } from "torph/react";
import { Check, Terminal } from "lucide-react";
import "./stage-demo.css";

const HEATMAP_LEVELS = [
    [0, 1, 2, 1, 3, 2, 0],
    [1, 2, 3, 2, 1, 4, 2],
    [0, 1, 2, 4, 3, 2, 1],
    [2, 3, 2, 1, 0, 2, 3],
    [1, 2, 4, 3, 2, 1, 0],
    [2, 1, 3, 2, 4, 3, 2],
    [0, 2, 3, 4, 2, 1, 2],
    [1, 3, 2, 1, 2, 3, 4],
    [2, 4, 3, 2, 1, 2, 0],
    [1, 2, 1, 3, 4, 2, 1],
    [0, 2, 3, 2, 1, 3, 2],
    [2, 3, 4, 2, 3, 1, 0],
    [1, 2, 3, 1, 2, 4, 3],
    [2, 1, 2, 3, 4, 2, 1],
    [0, 3, 2, 4, 3, 2, 2],
    [1, 2, 3, 2, 1, 3, 4],
    [2, 3, 1, 2, 4, 3, 2],
    [1, 2, 4, 3, 2, 1, 2],
    [2, 3, 2, 4, 3, 2, 1],
    [0, 2, 3, 2, 4, 3, 2],
    [1, 3, 4, 2, 1, 2, 3],
    [2, 2, 3, 4, 2, 3, 1],
    [1, 4, 3, 2, 3, 2, 0],
    [2, 3, 2, 3, 4, 2, 1],
];

const LEVEL_COLORS = {
    0: "rgba(255, 255, 255, 0.05)",
    1: "#172554",
    2: "#1d4ed8",
    3: "#3b82f6",
    4: "#93c5fd",
};

export default function StageDemo() {
    const prefersReducedMotion = useMemo(() => {
        if (typeof window === "undefined") return false;
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }, []);

    const [committed, setCommitted] = useState(prefersReducedMotion);
    const [pressingCommit, setPressingCommit] = useState(false);
    const [pressingUndo, setPressingUndo] = useState(false);
    const [syncState, setSyncState] = useState(
        prefersReducedMotion ? "Synced" : "Connected"
    );

    useEffect(() => {
        if (prefersReducedMotion) return undefined;

        let cancelled = false;
        const timers = [];
        const schedule = (ms, fn) => {
            const id = setTimeout(() => {
                if (!cancelled) fn();
            }, ms);
            timers.push(id);
        };

        const runCycle = () => {
            setCommitted(false);
            setPressingCommit(false);
            setPressingUndo(false);
            setSyncState("Connected");

            schedule(2100, () => setPressingCommit(true));
            schedule(2400, () => {
                setPressingCommit(false);
                setCommitted(true);
                setSyncState("Syncing...");
            });
            schedule(3000, () => setSyncState("Synced"));
            schedule(9200, () => setPressingUndo(true));
            schedule(9500, () => {
                setPressingUndo(false);
                setCommitted(false);
                setSyncState("Connected");
            });
        };

        runCycle();
        const loopId = setInterval(runCycle, 11400);

        return () => {
            cancelled = true;
            clearInterval(loopId);
            timers.forEach(clearTimeout);
        };
    }, [prefersReducedMotion]);

    const doneCount = committed ? 2 : 1;
    const readStreak = committed ? "15d" : "14d";

    const rows = [
        {
            title: "Write 100 lines of code",
            category: "Engineering",
            streak: "18d",
            done: true,
        },
        {
            title: "Read 20 pages",
            category: "Learning",
            streak: readStreak,
            done: committed,
            focal: true,
        },
        {
            title: "Run 5km",
            category: "Fitness",
            streak: "9d",
            done: false,
        },
    ];

    return (
        <div
            className="stage-grid max-w-6xl mx-auto"
            aria-label="Commit web and terminal product preview"
        >
            {/* Left: Complete Unclipped Web Dashboard */}
            <div className="min-w-0">
                <BorderBeam
                    colorVariant="ice"
                    size="md"
                    theme="dark"
                    strength={0.55}
                    duration={4.8}
                    borderRadius={14}
                    className="w-full h-full block"
                >
                    <div className="stage-window">
                        <div className="stage-chrome">
                            <div className="stage-dots">
                                <span />
                                <span />
                                <span />
                            </div>
                            <div className="stage-url-pill">commit.app/dashboard</div>
                            <div className="font-mono text-[11px] text-blue-300">
                                <TextMorph>{syncState}</TextMorph>
                            </div>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <div className="font-heading text-base font-semibold text-white">
                                        Today
                                    </div>
                                    <div className="text-xs text-slate-400 mt-0.5">
                                        <TextMorph>{`${doneCount} of 3 daily habits committed`}</TextMorph>
                                    </div>
                                </div>

                                <div className="flex items-center gap-5 font-mono text-xs">
                                    <div>
                                        <span className="text-slate-500 block text-[10px]">
                                            STREAK
                                        </span>
                                        <span className="text-blue-300 font-semibold">
                                            <TextMorph>{committed ? "17d" : "16d"}</TextMorph>
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 block text-[10px]">
                                            RATE
                                        </span>
                                        <span className="text-white font-semibold">
                                            <TextMorph>{committed ? "88%" : "85%"}</TextMorph>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-3.5">
                                <div className="flex items-center justify-between mb-2.5 text-[11px] text-slate-400">
                                    <span>Contribution matrix</span>
                                    <span className="font-mono text-slate-300">
                                        <TextMorph>
                                            {committed ? "248 commits" : "247 commits"}
                                        </TextMorph>
                                    </span>
                                </div>
                                <div className="stage-heatmap-grid">
                                    {HEATMAP_LEVELS.map((col, colIdx) => (
                                        <div key={colIdx} className="flex flex-col gap-[3px]">
                                            {col.map((lvl, rowIdx) => {
                                                const isToday =
                                                    colIdx === HEATMAP_LEVELS.length - 1 &&
                                                    rowIdx === 6;
                                                const cellLevel =
                                                    isToday && committed ? 3 : lvl;
                                                return (
                                                    <div
                                                        key={rowIdx}
                                                        className="stage-cell"
                                                        style={{
                                                            backgroundColor:
                                                                LEVEL_COLORS[cellLevel],
                                                            transform:
                                                                isToday && committed
                                                                    ? "scale(1.16)"
                                                                    : "scale(1)",
                                                        }}
                                                    />
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                {rows.map((row) => (
                                    <div
                                        key={row.title}
                                        className={`rounded-xl p-3 border transition-colors duration-200 ${
                                            row.done
                                                ? "bg-blue-500/[0.08] border-blue-400/25"
                                                : "bg-white/[0.02] border-white/[0.07]"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                                            <span>{row.category}</span>
                                            <span className="font-mono text-blue-300">
                                                <TextMorph>{row.streak}</TextMorph>
                                            </span>
                                        </div>
                                        <div className="text-xs font-medium text-white truncate">
                                            {row.title}
                                        </div>
                                        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-mono">
                                            <span
                                                className={`w-3.5 h-3.5 rounded flex items-center justify-center ${
                                                    row.done
                                                        ? "bg-blue-500 text-white"
                                                        : "border border-white/20"
                                                }`}
                                            >
                                                {row.done && <Check size={9} strokeWidth={3} />}
                                            </span>
                                            <span
                                                className={
                                                    row.done ? "text-blue-200" : "text-slate-400"
                                                }
                                            >
                                                <TextMorph>
                                                    {row.done ? "Committed" : "Open"}
                                                </TextMorph>
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </BorderBeam>
            </div>

            {/* Right: Side-by-Side Terminal TUI Window */}
            <div className="min-w-0">
                <div className="stage-terminal">
                    <div className="stage-chrome">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-blue-300">
                            <Terminal size={12} />
                            commit tui
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                            v1.0.0
                        </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between font-mono text-xs">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-slate-400 pb-2 border-b border-white/[0.07]">
                                <span className="text-blue-300">◈ COMMIT · @alex</span>
                                <span>
                                    <TextMorph>{`Today ${doneCount}/3`}</TextMorph>
                                </span>
                            </div>

                            {rows.map((row) => (
                                <div
                                    key={row.title}
                                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg ${
                                        row.focal
                                            ? "bg-blue-500/15 border border-blue-400/30 text-white"
                                            : "text-slate-400"
                                    }`}
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span
                                            className={
                                                row.focal
                                                    ? "text-blue-400"
                                                    : "text-transparent"
                                            }
                                        >
                                            ▸
                                        </span>
                                        <span
                                            className={
                                                row.done ? "text-blue-400" : "text-slate-500"
                                            }
                                        >
                                            {row.done ? "●" : "○"}
                                        </span>
                                        <span className="truncate">{row.title}</span>
                                    </div>
                                    <span className="text-[11px] text-blue-300 ml-2 shrink-0">
                                        {row.streak}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 pt-3 border-t border-white/[0.07] space-y-2.5">
                            <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2 text-[11px] flex items-center justify-between">
                                <span className="text-slate-400">Selected: Read 20 pages</span>
                                <span className="text-blue-300">
                                    <TextMorph>{committed ? "Committed" : "Ready"}</TextMorph>
                                </span>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="stage-kbd" data-pressed={pressingCommit}>
                                        c
                                    </span>
                                    <span>commit</span>
                                    <span className="stage-kbd ml-1.5" data-pressed={pressingUndo}>
                                        u
                                    </span>
                                    <span>undo</span>
                                </span>
                                <span className="text-slate-500">[t] timer · [w] wrapped</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
