import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Copy, Terminal } from "lucide-react";
import { BorderBeam } from "border-beam";
import { TextMorph } from "torph/react";
import LandingNavbar from "../components/landing/LandingNavbar";
import LandingFooter from "../components/landing/LandingFooter";
import StageDemo from "../components/landing/StageDemo";
import ContributionGraph from "../components/ContributionGraph";
import { generateDemoContributionStats } from "../utils/dateHelpers";

const TUI_TABS = [
    {
        id: "tui",
        label: "TUI Dashboard",
        command: "commit",
        title: "Full-screen terminal workflow",
        desc: "Browse active habits, inspect your 18-week contribution matrix, and commit check-ins without leaving your shell.",
        lines: [
            "◈ COMMIT · @alex · Today 2/4 · Streak 16d",
            "▸ ● Write 100 lines of code          Engineering   18d",
            "  ● Read 20 pages                    Learning      15d",
            "  ○ Run 5km                          Fitness        9d",
            "  ○ Ship CLI release notes           Work           4d",
            "[c] Commit   [t] Focus Timer   [n] New   [w] Wrapped",
        ],
    },
    {
        id: "timer",
        label: "Focus Timer",
        command: "commit timer 1 -m 25",
        title: "Distraction-free countdown in ASCII",
        desc: "Run 15, 25, 45, or 60 minute focus blocks directly in your terminal. Finished sessions log directly to your graph.",
        lines: [
            "FOCUS TARGET · Write 100 lines of code",
            "█████  █████       █████  █████",
            "    █  █        █      █  █   █",
            "█████  █████       █████  █   █",
            "████████████████████░░░░░░░░░░  68% · 17m elapsed",
            "[Space] Pause   [l] Log now   [r] Reset   [Esc] Back",
        ],
    },
    {
        id: "cli",
        label: "Quick CLI",
        command: 'commit check 1 -n "Merged auth fixes"',
        title: "Scriptable commands for any shell",
        desc: "Create habits, check in with reflection notes, undo mistakes, or inspect Monthly Wrapped from one global binary.",
        lines: [
            "$ npm install -g commit-tui",
            "$ commit login --token eyJhbGciOiJIUz...",
            "Signed in as @alex",
            '$ commit add "Read 20 pages" --category Learning',
            '$ commit check 1 -n "Finished system design chapter"',
            "Committed: Read 20 pages",
        ],
    },
];

export default function LandingPage() {
    const [copiedInstall, setCopiedInstall] = useState(false);
    const [activeTuiTab, setActiveTuiTab] = useState("tui");
    const demoGraph = useMemo(() => generateDemoContributionStats(), []);

    const currentTui =
        TUI_TABS.find((t) => t.id === activeTuiTab) || TUI_TABS[0];

    const copyInstallCmd = async () => {
        try {
            await navigator.clipboard.writeText("npm install -g commit-tui");
            setCopiedInstall(true);
            setTimeout(() => setCopiedInstall(false), 1800);
        } catch {
            // Clipboard blocked
        }
    };

    return (
        <div className="min-h-screen commit-landing-bg">
            <LandingNavbar />

            {/* 1. Hero (Top Black) */}
            <section className="pt-24 pb-16 md:pt-28 md:pb-24 px-6">
                <div className="max-w-5xl mx-auto text-center">
                    <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-[1.06] max-w-3xl mx-auto">
                        Commit to daily habits from your terminal or browser.
                    </h1>

                    <p className="mt-5 text-base md:text-lg text-slate-300 max-w-xl mx-auto leading-relaxed">
                        A fast habit tracker with a global terminal TUI, focus timer, and Linear-grade contribution graph that stays in sync.
                    </p>

                    <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link
                            to="/signup"
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white text-[#04060b] hover:bg-blue-50 text-sm font-semibold t-press whitespace-nowrap"
                        >
                            Get started
                            <ArrowRight size={15} />
                        </Link>

                        <button
                            type="button"
                            onClick={copyInstallCmd}
                            className="inline-flex items-center gap-2.5 px-4 py-3 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-mono text-slate-200 t-press cursor-pointer whitespace-nowrap"
                        >
                            <Terminal size={13} className="text-blue-400" />
                            <span>npm i -g commit-tui</span>
                            <span className="pl-2 border-l border-white/15 text-blue-300 inline-flex items-center gap-1 min-w-[54px] justify-end">
                                {copiedInstall ? <Check size={12} /> : <Copy size={12} />}
                                <TextMorph>{copiedInstall ? "Copied" : "Copy"}</TextMorph>
                            </span>
                        </button>
                    </div>
                </div>

                <div className="max-w-6xl mx-auto mt-14">
                    <StageDemo />
                </div>
            </section>

            {/* 2. Terminal TUI Showcase (Deep Navy -> Cobalt) */}
            <section id="terminal" className="py-20 md:py-28 px-6">
                <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
                    <div className="lg:col-span-5 min-w-0 space-y-5">
                        <h2 className="font-heading text-3xl md:text-4xl font-bold text-white leading-tight">
                            Built to live in your terminal.
                        </h2>
                        <p
                            key={activeTuiTab}
                            className="text-slate-200 text-base leading-relaxed t-panel-enter"
                        >
                            {currentTui.desc}
                        </p>

                        <div className="flex flex-wrap gap-2 pt-2">
                            {TUI_TABS.map((tab) => {
                                const active = tab.id === activeTuiTab;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTuiTab(tab.id)}
                                        className={`px-3.5 py-2 rounded-lg text-xs font-medium t-press cursor-pointer ${
                                            active
                                                ? "bg-white text-[#04060b] font-semibold"
                                                : "bg-white/[0.07] text-slate-200 hover:bg-white/[0.12] border border-white/10"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="lg:col-span-7 min-w-0">
                        <BorderBeam
                            colorVariant="ocean"
                            size="md"
                            theme="dark"
                            strength={0.55}
                            duration={5.2}
                            borderRadius={16}
                            className="w-full block"
                        >
                            <div className="commit-surface-elevated rounded-2xl overflow-hidden w-full">
                                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-3">
                                    <span className="font-mono text-xs text-blue-300 truncate">
                                        <TextMorph>{`$ ${currentTui.command}`}</TextMorph>
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                                        <TextMorph>{currentTui.title}</TextMorph>
                                    </span>
                                </div>

                                <div className="p-5 font-mono text-xs sm:text-[13px] leading-7 text-slate-200 space-y-1 overflow-x-auto">
                                    {currentTui.lines.map((line, idx) => (
                                        <div
                                            key={`${activeTuiTab}-${idx}`}
                                            className={`whitespace-pre ${
                                                idx === 0
                                                    ? "text-blue-300 font-semibold"
                                                    : idx === currentTui.lines.length - 1
                                                    ? "text-slate-400 pt-2 border-t border-white/[0.06] mt-2"
                                                    : "text-slate-200"
                                            }`}
                                        >
                                            {line}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </BorderBeam>
                    </div>
                </div>
            </section>

            {/* 3. Linear-Style Contribution Graph (Mid Blue) */}
            <section id="graph" className="py-20 md:py-24 px-6">
                <div className="max-w-6xl mx-auto">
                    <div className="max-w-2xl mb-10">
                        <h2 className="font-heading text-3xl md:text-4xl font-bold text-white leading-tight">
                            Every check-in recorded on one clear matrix.
                        </h2>
                        <p className="mt-3 text-slate-100/90 text-base leading-relaxed">
                            Hover any day to inspect activity, click a square to read session notes, and track real streaks without visual noise.
                        </p>
                    </div>

                    <div className="commit-surface-elevated rounded-2xl p-6 md:p-8 shadow-2xl">
                        <ContributionGraph demoData={demoGraph} weeks={53} />
                    </div>
                </div>
            </section>

            {/* 4. Monthly Wrapped Preview (Blue -> Light Ice Transition) */}
            <section id="wrapped" className="py-20 md:py-28 px-6 text-[#090d16]">
                <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
                    <div className="lg:col-span-6 order-2 lg:order-1">
                        <div className="commit-surface rounded-2xl p-6 md:p-8 text-white shadow-2xl">
                            <div className="flex items-center justify-between pb-5 border-b border-white/[0.08]">
                                <div>
                                    <p className="font-mono text-[11px] uppercase tracking-wider text-blue-300">
                                        Monthly Summary
                                    </p>
                                    <h3 className="font-heading text-2xl font-bold text-white mt-1">
                                        November Wrapped
                                    </h3>
                                </div>
                                <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-blue-500/15 border border-blue-400/25 text-blue-200">
                                    Steady Builder
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-4 py-6 border-b border-white/[0.08]">
                                <div>
                                    <span className="text-xs text-slate-400 block">Commits</span>
                                    <span className="font-mono text-2xl font-bold text-white">
                                        74
                                    </span>
                                </div>
                                <div>
                                    <span className="text-xs text-slate-400 block">Focus</span>
                                    <span className="font-mono text-2xl font-bold text-blue-300">
                                        18.5h
                                    </span>
                                </div>
                                <div>
                                    <span className="text-xs text-slate-400 block">Active days</span>
                                    <span className="font-mono text-2xl font-bold text-white">
                                        26/30
                                    </span>
                                </div>
                            </div>

                            <div className="pt-5 space-y-3">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-300">Write 100 lines of code</span>
                                    <span className="font-mono text-blue-300">26 commits</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                    <div className="h-full w-[86%] rounded-full bg-blue-500" />
                                </div>
                                <div className="flex items-center justify-between text-xs pt-1">
                                    <span className="text-slate-300">Read 20 pages</span>
                                    <span className="font-mono text-blue-300">21 commits</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                    <div className="h-full w-[70%] rounded-full bg-blue-400" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
                        <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#090d16] leading-tight">
                            Monthly Wrapped without the noise.
                        </h2>
                        <p className="text-slate-700 text-base leading-relaxed">
                            At the end of every month, Commit compiles your active days, peak focus window, longest run, and top habits into a clean summary you can inspect in the terminal or share via link.
                        </p>
                        <div className="grid grid-cols-2 gap-4 pt-2 max-w-md">
                            <div className="commit-surface-light rounded-xl p-4">
                                <p className="font-heading text-sm font-semibold text-[#090d16]">
                                    Public share link
                                </p>
                                <p className="text-xs text-slate-600 mt-1">
                                    Share your monthly stats at a clean URL without exposing private habit notes.
                                </p>
                            </div>
                            <div className="commit-surface-light rounded-xl p-4">
                                <p className="font-heading text-sm font-semibold text-[#090d16]">
                                    Terminal native
                                </p>
                                <p className="text-xs text-slate-600 mt-1">
                                    Run <code className="font-mono text-[#090d16]">commit wrapped</code> or press <code className="font-mono text-[#090d16]">w</code> inside the TUI.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. About Section (Merged cleanly onto Landing Page) */}
            <section id="about" className="py-16 md:py-24 px-6 text-[#090d16]">
                <div className="max-w-6xl mx-auto space-y-10">
                    <div className="max-w-2xl space-y-3">
                        <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#090d16] leading-tight">
                            Built for people who measure progress by showing up.
                        </h2>
                        <p className="text-slate-600 text-base leading-relaxed">
                            Commit applies the clarity of a contribution graph and a keyboard-first terminal workflow to everyday habits and deep work.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-5">
                        <div className="commit-surface-light rounded-2xl p-6 space-y-2.5">
                            <h3 className="font-heading text-base font-semibold text-[#090d16]">
                                Terminal and web in sync
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Create habits, run focus timers, and check in from <code className="font-mono text-[#090d16]">commit-tui</code> or your browser. Everything writes to one timeline.
                            </p>
                        </div>

                        <div className="commit-surface-light rounded-2xl p-6 space-y-2.5">
                            <h3 className="font-heading text-base font-semibold text-[#090d16]">
                                Encrypted by default
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Habit titles are encrypted at rest with AES-256-GCM. Public profiles expose only aggregate contribution counts, keeping notes private.
                            </p>
                        </div>

                        <div className="commit-surface-light rounded-2xl p-6 space-y-2.5">
                            <h3 className="font-heading text-base font-semibold text-[#090d16]">
                                Pause without losing history
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Archive habits whenever priorities shift. Your daily list stays uncluttered while every past commit stays on your matrix.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. Final CTA (Bottom White) */}
            <section className="py-20 md:py-24 px-6 text-[#090d16] border-t border-slate-200/70">
                <div className="max-w-3xl mx-auto text-center space-y-6">
                    <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-[#090d16] leading-tight">
                        Start tracking in one minute.
                    </h2>
                    <p className="text-slate-600 text-base md:text-lg max-w-lg mx-auto">
                        Create an account on the web, connect the terminal package, and commit your first habit today.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                        <Link
                            to="/signup"
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#090d16] text-white hover:bg-slate-800 text-sm font-semibold t-press"
                        >
                            Get started
                            <ArrowRight size={15} />
                        </Link>
                        <code className="px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs text-slate-700">
                            npm install -g commit-tui
                        </code>
                    </div>
                </div>
            </section>

            <LandingFooter />
        </div>
    );
}
