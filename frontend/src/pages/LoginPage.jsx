import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Lock, Mail } from "lucide-react";
import { BorderBeam } from "border-beam";
import { toast } from "react-hot-toast";
import CommitLogo from "../components/CommitLogo";
import GoogleLoginButton from "../components/GoogleLoginButton";
import { apiRequest } from "../lib/api";

export default function LoginPage({ onLoginSuccess }) {
    const [formData, setFormData] = useState({ email: "", password: "" });
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.email.trim() || !formData.password) {
            toast.error("Email and password are required");
            return;
        }
        setSubmitting(true);
        try {
            const data = await apiRequest("/auth/login", {
                method: "POST",
                body: formData,
                auth: false,
            });
            onLoginSuccess(data);
        } catch (err) {
            toast.error(err.message || "Invalid email or password");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen commit-app-bg text-slate-100 flex flex-col justify-center items-center px-5 py-12">
            <div className="w-full max-w-md space-y-6">
                <div className="flex items-center justify-between">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white t-press"
                    >
                        <ArrowLeft size={14} />
                        Home
                    </Link>
                    <CommitLogo size={24} />
                </div>

                <BorderBeam
                    colorVariant="ice"
                    size="md"
                    theme="dark"
                    strength={0.5}
                    duration={5}
                    borderRadius={20}
                >
                    <div className="commit-surface-elevated rounded-[20px] p-7 sm:p-8 space-y-6 shadow-2xl">
                        <div>
                            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white">
                                Sign in to Commit
                            </h1>
                            <p className="text-sm text-slate-400 mt-1">
                                Access your habits, focus sessions, and contribution graph.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="login-email"
                                    className="text-xs font-medium text-slate-300 block"
                                >
                                    Email address
                                </label>
                                <div className="relative">
                                    <Mail
                                        size={15}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                                    />
                                    <input
                                        id="login-email"
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={(e) =>
                                            setFormData({ ...formData, email: e.target.value })
                                        }
                                        placeholder="you@domain.com"
                                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="login-password"
                                    className="text-xs font-medium text-slate-300 block"
                                >
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock
                                        size={15}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                                    />
                                    <input
                                        id="login-password"
                                        type="password"
                                        required
                                        value={formData.password}
                                        onChange={(e) =>
                                            setFormData({ ...formData, password: e.target.value })
                                        }
                                        placeholder="Enter your password"
                                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-3 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-sm font-semibold t-press cursor-pointer disabled:opacity-50"
                            >
                                {submitting ? "Signing in..." : "Sign in"}
                            </button>
                        </form>

                        <div className="relative flex items-center justify-center">
                            <div className="w-full border-t border-white/[0.08]" />
                            <span className="px-3 bg-[#0a0f1c] text-xs text-slate-400 whitespace-nowrap">
                                or
                            </span>
                            <div className="w-full border-t border-white/[0.08]" />
                        </div>

                        <GoogleLoginButton onLoginSuccess={onLoginSuccess} />

                        <p className="text-center text-xs text-slate-400">
                            No account yet?{" "}
                            <Link to="/signup" className="text-blue-300 hover:text-white font-medium">
                                Get started
                            </Link>
                        </p>
                    </div>
                </BorderBeam>
            </div>
        </div>
    );
}
