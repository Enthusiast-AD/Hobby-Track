import { useEffect, useRef, useState } from "react";
import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
    { keys: ["⌘", "K"], label: "Command menu" },
    { keys: ["D"], label: "Dashboard" },
    { keys: ["F"], label: "Focus timer" },
    { keys: ["W"], label: "Monthly Wrapped" },
    { keys: ["P"], label: "Profile & CLI" },
    { keys: ["N"], label: "New habit" },
    { keys: ["?"], label: "Toggle help" },
];

export default function ShortcutHelper() {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const onKey = (e) => {
            const tag = document.activeElement?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable) {
                return;
            }
            if (e.key === "?") {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            } else if (e.key === "Escape") {
                setIsOpen(false);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    useEffect(() => {
        const onOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener("mousedown", onOutside);
        return () => document.removeEventListener("mousedown", onOutside);
    }, [isOpen]);

    return (
        <div className="hidden md:block fixed bottom-5 right-5 z-40" ref={ref}>
            {isOpen && (
                <div
                    data-origin="bottom-right"
                    className="t-dropdown absolute bottom-12 right-0 w-60 commit-surface-elevated rounded-xl p-3.5 shadow-2xl space-y-2.5"
                >
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                            Shortcuts
                        </span>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-slate-400 hover:text-white cursor-pointer"
                            aria-label="Close shortcuts"
                        >
                            <X size={13} />
                        </button>
                    </div>
                    <div className="space-y-1.5">
                        {SHORTCUTS.map((s) => (
                            <div key={s.label} className="flex items-center justify-between text-xs">
                                <span className="text-slate-300">{s.label}</span>
                                <div className="flex items-center gap-1">
                                    {s.keys.map((k) => (
                                        <kbd
                                            key={k}
                                            className="px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/[0.1] font-mono text-[10px] text-slate-200"
                                        >
                                            {k}
                                        </kbd>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-9 h-9 rounded-full commit-surface flex items-center justify-center text-slate-300 hover:text-white hover:border-white/25 t-press cursor-pointer"
                title="Keyboard shortcuts (?)"
                aria-label="Keyboard shortcuts"
            >
                <Keyboard size={16} />
            </button>
        </div>
    );
}
