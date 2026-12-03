import { useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { toast } from "react-hot-toast";
import CommitLogo from "../components/CommitLogo";
import { apiRequest } from "../lib/api";

const PRESETS = [
    {
        id: "code",
        title: "Write 100 lines of code",
        description: "Build or review code every day",
        category: "Engineering",
        color: "#3b82f6",
    },
    {
        id: "read",
        title: "Read 20 pages",
        description: "Technical books or long-form reading",
        category: "Learning",
        color: "#60a5fa",
    },
    {
        id: "workout",
        title: "Train 45 minutes",
        description: "Strength, running, or mobility",
        category: "Fitness",
        color: "#10b981",
    },
    {
        id: "hydrate",
        title: "Drink 3L water",
        description: "Daily hydration baseline",
        category: "Health",
        color: "#2563eb",
    },
];

export default function Onboarding({ onComplete }) {
    const [step, setStep] = useState(1);
    const [username, setUsername] = useState("");
    const [selectedIds, setSelectedIds] = useState(["code", "read"]);
    const [loading, setLoading] = useState(false);

    const togglePreset = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const handleNext = (e) => {
        e.preventDefault();
        if (!/^[a-z0-9_-]{3,24}$/.test(username.trim())) {
            toast.error("Use 3-24 lowercase letters, numbers, _ or -");
            return;
        }
        setStep(2);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const updatedUser = await apiRequest("/users/onboarding", {
                method: "POST",
                body: { username: username.trim().toLowerCase() },
            });

            const presets = PRESETS.filter((p) => selectedIds.includes(p.id));
            await Promise.all(
                presets.map((p) =>
                    apiRequest("/habits", {
                        method: "POST",
                        body: {
                            title: p.title,
                            description: p.description,
                            type: "daily",
                            category: p.category,
                            color: p.color,
                        },
                    }).catch(() => null)
                )
            );

            localStorage.setItem("user", JSON.stringify(updatedUser));
            toast.success("Account ready");
            onComplete(updatedUser);
        } catch (err) {
            toast.error(err.message || "Could not complete setup");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen commit-app-bg text-slate-100 flex items-center justify-center px-5 py-12">
            <div className="w-full max-w-md space-y-6">
                <div className="flex items-center justify-between">
                    <CommitLogo size={24} />
                    <span className="font-mono text-xs text-slate-400">
                        Step {step} of 2
                    </span>
                </div>

                <div className="commit-surface-elevated rounded-2xl p-7 sm:p-8 space-y-6">
                    {step === 1 ? (
                        <form onSubmit={handleNext} className="space-y-5">
                            <div>
                                <h1 className="font-heading text-2xl font-bold text-white">
                                    Choose your handle
                                </h1>
                                <p className="text-sm text-slate-400 mt-1">
                                    Used for your public contribution profile and Monthly Wrapped links.
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="handle-input"
                                    className="text-xs font-medium text-slate-300 block"
                                >
                                    Username
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                                        @
                                    </span>
                                    <input
                                        id="handle-input"
                                        type="text"
                                        required
                                        value={username}
                                        onChange={(e) =>
                                            setUsername(
                                                e.target.value
                                                    .replace(/[^a-zA-Z0-9_-]/g, "")
                                                    .toLowerCase()
                                            )
                                        }
                                        placeholder="alex"
                                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] pl-8 pr-4 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full py-3 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-sm font-semibold flex items-center justify-center gap-2 t-press cursor-pointer"
                            >
                                Continue
                                <ArrowRight size={15} />
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <h1 className="font-heading text-2xl font-bold text-white">
                                    Seed starter habits
                                </h1>
                                <p className="text-sm text-slate-400 mt-1">
                                    Pick a few defaults or skip and add your own from the terminal or dashboard.
                                </p>
                            </div>

                            <div className="space-y-2.5">
                                {PRESETS.map((p) => {
                                    const active = selectedIds.includes(p.id);
                                    return (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => togglePreset(p.id)}
                                            className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left t-press cursor-pointer ${
                                                active
                                                    ? "bg-blue-500/15 border-blue-400/40"
                                                    : "bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06]"
                                            }`}
                                        >
                                            <div>
                                                <p className="text-sm font-medium text-white">
                                                    {p.title}
                                                </p>
                                                <p className="text-xs text-slate-400 mt-0.5">
                                                    {p.category} · {p.description}
                                                </p>
                                            </div>
                                            <span
                                                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                                    active
                                                        ? "bg-blue-500 text-white"
                                                        : "border border-white/20"
                                                }`}
                                            >
                                                {active && <Check size={12} strokeWidth={3} />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="px-4 py-3 rounded-xl border border-white/[0.12] bg-white/[0.04] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    <ArrowLeft size={14} />
                                    Back
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 py-3 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-sm font-semibold t-press cursor-pointer disabled:opacity-50"
                                >
                                    {loading ? "Setting up..." : "Finish setup"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
