import { useState } from "react";
import { Check, X } from "lucide-react";

const STATES = [
    { id: "strong", label: "Strong" },
    { id: "steady", label: "Steady" },
    { id: "okay", label: "Okay" },
    { id: "hard", label: "Hard" },
];

export default function ReflectionModal({ isOpen, onClose, onSave, habitTitle }) {
    const [note, setNote] = useState("");
    const [selectedMood, setSelectedMood] = useState("steady");

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ note: note.trim(), mood: selectedMood });
        setNote("");
        setSelectedMood("steady");
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="t-modal commit-surface-elevated rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl"
            >
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="font-mono text-[11px] text-blue-300 uppercase tracking-wider">
                            Commit check-in
                        </p>
                        <h3 className="font-heading text-xl font-semibold text-white mt-1">
                            {habitTitle}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                        aria-label="Close"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-300 block">
                        How did the session feel?
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                        {STATES.map((s) => (
                            <button
                                key={s.id}
                                type="button"
                                onClick={() => setSelectedMood(s.id)}
                                className={`py-2 rounded-xl text-xs font-medium border t-press cursor-pointer ${
                                    selectedMood === s.id
                                        ? "bg-blue-500/20 border-blue-400/50 text-white"
                                        : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white"
                                }`}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label
                        htmlFor="commit-note"
                        className="text-xs font-medium text-slate-300 block"
                    >
                        Commit note (optional)
                    </label>
                    <textarea
                        id="commit-note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={500}
                        placeholder="What did you ship or learn?"
                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] p-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400 min-h-[88px] resize-none"
                    />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] t-press cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold flex items-center gap-1.5 t-press cursor-pointer"
                    >
                        <Check size={14} />
                        Log commit
                    </button>
                </div>
            </form>
        </div>
    );
}
