import { Archive, CheckCircle2, Terminal, Timer, Trash2, X } from "lucide-react";

const GUIDE_ITEMS = [
    {
        icon: CheckCircle2,
        title: "Daily habits vs one-time tasks",
        body: "Daily habits reset every midnight in your local timezone and track consecutive streaks. One-time tasks stay completed once finished.",
    },
    {
        icon: Timer,
        title: "Commit & Focus Timer",
        body: "Click Commit today on any card (or press c in the terminal TUI) to light up today's square. Focus timer sessions auto-log duration to your matrix.",
    },
    {
        icon: Archive,
        title: "Archiving pauses without erasing history",
        body: "Archiving removes a habit from your daily checklist and completion goal while keeping all historical commits intact on your contribution matrix.",
    },
    {
        icon: Trash2,
        title: "Deleting removes everything",
        body: "Only archived habits can be deleted permanently. Deleting a habit removes the habit and all of its historical activity logs.",
    },
    {
        icon: Terminal,
        title: "Terminal CLI & Monthly Wrapped",
        body: "Create named CLI tokens in Profile & CLI to sync `npm install -g commit-tui`. View monthly breakdowns and share links anytime in Wrapped.",
    },
];

export default function HowItWorksModal({ isOpen, onClose }) {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="t-modal commit-surface-elevated rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl"
            >
                <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                    <div>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-blue-300">
                            Guide
                        </p>
                        <h2 className="font-heading text-xl font-bold text-white mt-0.5">
                            How Commit works
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                        aria-label="Close guide"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="space-y-3.5 max-h-[65vh] overflow-y-auto pr-1">
                    {GUIDE_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.title}
                                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                            >
                                <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-blue-300 shrink-0 mt-0.5">
                                    <Icon size={15} />
                                </div>
                                <div>
                                    <h3 className="font-heading text-sm font-semibold text-white">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs text-slate-400 leading-relaxed mt-1">
                                        {item.body}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="flex justify-end pt-1">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer"
                    >
                        Got it
                    </button>
                </div>
            </div>
        </div>
    );
}
