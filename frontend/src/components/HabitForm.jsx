import { useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { Check, CheckSquare, ChevronRight, Globe, Lock, Repeat, Tag, X } from "lucide-react";
import { apiRequest } from "../lib/api";

const MAX_LENGTH = 80;

const CATEGORY_PRESETS = [
    "Engineering",
    "Learning",
    "Fitness",
    "Health",
    "Work",
    "General",
];

const COLOR_PRESETS = [
    { hex: "#3b82f6", name: "Cobalt" },
    { hex: "#60a5fa", name: "Sky" },
    { hex: "#2563eb", name: "Royal" },
    { hex: "#10b981", name: "Emerald" },
    { hex: "#f59e0b", name: "Amber" },
    { hex: "#ef4444", name: "Crimson" },
];

export default function HabitForm({ initialHabit = null, onHabitSaved, onClose }) {
    const isEditing = Boolean(initialHabit);
    const [title, setTitle] = useState(initialHabit?.title || "");
    const [description, setDescription] = useState(initialHabit?.description || "");
    const [type, setType] = useState(initialHabit?.type || "daily");
    const [category, setCategory] = useState(initialHabit?.category || "General");
    const [color, setColor] = useState(initialHabit?.color || "#3b82f6");
    const [isPrivate, setIsPrivate] = useState(Boolean(initialHabit?.isPrivate));
    const [createMore, setCreateMore] = useState(false);
    const [openPopover, setOpenPopover] = useState(null); // null | "category" | "color"
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const titleRef = useRef(null);
    const popoverRef = useRef(null);

    useEffect(() => {
        requestAnimationFrame(() => titleRef.current?.focus());
    }, []);

    useEffect(() => {
        const onOutside = (e) => {
            if (popoverRef.current && !popoverRef.current.contains(e.target)) {
                setOpenPopover(null);
            }
        };
        if (openPopover) {
            document.addEventListener("mousedown", onOutside);
        }
        return () => document.removeEventListener("mousedown", onOutside);
    }, [openPopover]);

    const selectedColorObj =
        COLOR_PRESETS.find((c) => c.hex.toLowerCase() === color.toLowerCase()) ||
        COLOR_PRESETS[0];

    const submitHabit = async () => {
        if (!title.trim()) {
            setError("Enter a habit title");
            titleRef.current?.focus();
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            const payload = {
                title: title.trim(),
                description:
                    description.trim() ||
                    (type === "daily" ? "Repeat every day" : "One-time task"),
                category: category.trim() || "General",
                color,
                isPrivate,
                ...(isEditing ? {} : { type }),
            };

            const data = isEditing
                ? await apiRequest(`/habits/${initialHabit._id}`, {
                      method: "PATCH",
                      body: payload,
                  })
                : await apiRequest("/habits", {
                      method: "POST",
                      body: payload,
                  });

            toast.success(isEditing ? "Habit updated" : "Habit created");
            onHabitSaved(data, { keepOpen: !isEditing && createMore });

            if (!isEditing && createMore) {
                setTitle("");
                setDescription("");
                requestAnimationFrame(() => titleRef.current?.focus());
            }
        } catch (err) {
            toast.error(err.message || "Could not save habit");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        submitHabit();
    };

    const handleKeyDown = (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            submitHabit();
        }
    };

    return (
        <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="text-slate-100">
            {/* Linear Top Chrome */}
            <div className="px-5 py-3 border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="font-mono text-blue-300">Commit</span>
                    <ChevronRight size={12} className="text-slate-600" />
                    <span className="text-slate-200 font-medium">
                        {isEditing ? "Edit habit" : "New habit"}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <kbd className="hidden sm:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400">
                        ESC
                    </kbd>
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                            aria-label="Close modal"
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>
            </div>

            {/* Borderless Composer Body */}
            <div className="px-5 pt-5 pb-3 space-y-2">
                <input
                    ref={titleRef}
                    type="text"
                    maxLength={MAX_LENGTH}
                    value={title}
                    onChange={(e) => {
                        setTitle(e.target.value);
                        if (e.target.value.trim()) setError("");
                    }}
                    placeholder={
                        type === "daily" ? "Habit title" : "One-time task title"
                    }
                    className="w-full bg-transparent font-heading text-xl font-semibold text-white placeholder:text-slate-500 focus:outline-none"
                />

                <textarea
                    rows={2}
                    maxLength={240}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add a daily target, cue, or note..."
                    className="w-full bg-transparent text-sm text-slate-300 placeholder:text-slate-500 focus:outline-none resize-none leading-relaxed"
                />

                {error && <p className="text-xs text-red-400 pt-1">{error}</p>}
            </div>

            {/* Linear Property Chips */}
            <div
                ref={popoverRef}
                className="px-5 pb-4 flex flex-wrap items-center gap-2 relative"
            >
                {/* Cadence Chip */}
                <button
                    type="button"
                    disabled={isEditing}
                    onClick={() =>
                        !isEditing && setType((prev) => (prev === "daily" ? "todo" : "daily"))
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium t-press ${
                        isEditing
                            ? "border-white/[0.08] bg-white/[0.03] text-slate-400 cursor-default"
                            : "border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 cursor-pointer"
                    }`}
                    title={isEditing ? "Cadence is fixed after creation" : "Click to toggle cadence"}
                >
                    {type === "daily" ? (
                        <Repeat size={12} className="text-blue-400" />
                    ) : (
                        <CheckSquare size={12} className="text-blue-400" />
                    )}
                    <span>{type === "daily" ? "Daily habit" : "One-time task"}</span>
                </button>

                {/* Category Chip + Popover */}
                <div className="relative">
                    <button
                        type="button"
                        onClick={() =>
                            setOpenPopover((p) => (p === "category" ? null : "category"))
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 t-press cursor-pointer"
                    >
                        <Tag size={12} className="text-slate-400" />
                        <span>{category || "General"}</span>
                    </button>

                    {openPopover === "category" && (
                        <div className="t-dropdown absolute left-0 top-9 w-56 commit-surface-elevated rounded-xl p-2 shadow-2xl z-30 space-y-2">
                            <input
                                type="text"
                                maxLength={32}
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                placeholder="Custom category..."
                                className="w-full rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                            />
                            <div className="space-y-0.5">
                                {CATEGORY_PRESETS.map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => {
                                            setCategory(cat);
                                            setOpenPopover(null);
                                        }}
                                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                                    >
                                        <span>{cat}</span>
                                        {category === cat && (
                                            <Check size={12} className="text-blue-300" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Color Chip + Popover */}
                <div className="relative">
                    <button
                        type="button"
                        onClick={() =>
                            setOpenPopover((p) => (p === "color" ? null : "color"))
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 t-press cursor-pointer"
                    >
                        <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: color }}
                        />
                        <span>{selectedColorObj.name}</span>
                    </button>

                    {openPopover === "color" && (
                        <div className="t-dropdown absolute left-0 top-9 w-44 commit-surface-elevated rounded-xl p-1.5 shadow-2xl z-30 space-y-0.5">
                            {COLOR_PRESETS.map((c) => (
                                <button
                                    key={c.hex}
                                    type="button"
                                    onClick={() => {
                                        setColor(c.hex);
                                        setOpenPopover(null);
                                    }}
                                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <span
                                            className="w-2.5 h-2.5 rounded-full"
                                            style={{ backgroundColor: c.hex }}
                                        />
                                        {c.name}
                                    </span>
                                    {color.toLowerCase() === c.hex.toLowerCase() && (
                                        <Check size={12} className="text-blue-300" />
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Per-Habit Privacy Chip */}
                <button
                    type="button"
                    onClick={() => setIsPrivate((p) => !p)}
                    title={
                        isPrivate
                            ? "Private habit — title always masked when sharing"
                            : "Shareable habit — follows global Wrapped privacy setting"
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium t-press cursor-pointer ${
                        isPrivate
                            ? "border-blue-400/35 bg-blue-500/15 text-blue-200"
                            : "border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-slate-300"
                    }`}
                >
                    {isPrivate ? (
                        <Lock size={12} className="text-blue-300" />
                    ) : (
                        <Globe size={12} className="text-slate-400" />
                    )}
                    <span>{isPrivate ? "Private" : "Shareable"}</span>
                </button>

                <span className="ml-auto font-mono text-[10px] text-slate-500">
                    {MAX_LENGTH - title.length} chars left
                </span>
            </div>

            {/* Bottom Action Bar */}
            <div className="px-5 py-3.5 border-t border-white/[0.08] bg-white/[0.02] flex items-center justify-between gap-3 rounded-b-2xl">
                {!isEditing ? (
                    <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
                        <button
                            type="button"
                            role="switch"
                            aria-checked={createMore}
                            onClick={() => setCreateMore((p) => !p)}
                            className={`w-7 h-4 rounded-full p-0.5 transition-colors cursor-pointer ${
                                createMore ? "bg-blue-500" : "bg-white/15"
                            }`}
                        >
                            <span
                                className={`block w-3 h-3 rounded-full bg-white transition-transform ${
                                    createMore ? "translate-x-3" : "translate-x-0"
                                }`}
                            />
                        </button>
                        <span>Create more</span>
                    </label>
                ) : (
                    <span className="font-mono text-[11px] text-slate-500">
                        ⌘↵ to save
                    </span>
                )}

                <div className="flex items-center gap-2">
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] t-press cursor-pointer"
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="px-4 py-2 rounded-lg bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press disabled:opacity-50 cursor-pointer"
                    >
                        {isLoading
                            ? "Saving..."
                            : isEditing
                            ? "Save changes"
                            : "Create habit"}
                    </button>
                </div>
            </div>
        </form>
    );
}
