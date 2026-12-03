import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Lock, Mail, User } from "lucide-react";
import { BorderBeam } from "border-beam";
import { toast } from "react-hot-toast";
import CommitLogo from "../components/CommitLogo";
import GoogleLoginButton from "../components/GoogleLoginButton";
import { apiRequest } from "../lib/api";

export default function SignupPage({ onLoginSuccess }) {
    const [formData, setFormData] = useState({ name: "", email: "", password: "" });
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name.trim() || !formData.email.trim() || formData.password.length < 8) {
            toast.error("Enter your name, valid email, and an 8+ character password");
            return;
        }
        setSubmitting(true);
        try {
            const data = await apiRequest("/auth/signup", {
                method: "POST",
                body: {
                    fullName: formData.name.trim(),
                    email: formData.email.trim(),
                    password: formData.password,
                },
                auth: false,
            });
            onLoginSuccess(data);
        } catch (err) {
            toast.error(err.message || "Could not create account");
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
                                Create your account
                            </h1>
                            <p className="text-sm text-slate-400 mt-1">
                                Sync habits across the Commit terminal TUI and web app.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="signup-name"
                                    className="text-xs font-medium text-slate-300 block"
                                >
                                    Full name
                                </label>
                                <div className="relative">
                                    <User
                                        size={15}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                                    />
                                    <input
                                        id="signup-name"
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, name: e.target.value })
                                        }
                                        placeholder="Alex Rivera"
                                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="signup-email"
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
                                        id="signup-email"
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
                                    htmlFor="signup-password"
                                    className="text-xs font-medium text-slate-300 block"
                                >
                                    Password (8+ characters)
                                </label>
                                <div className="relative">
                                    <Lock
                                        size={15}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                                    />
                                    <input
                                        id="signup-password"
                                        type="password"
                                        required
                                        minLength={8}
                                        value={formData.password}
                                        onChange={(e) =>
                                            setFormData({ ...formData, password: e.target.value })
                                        }
                                        placeholder="Create a strong password"
                                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-3 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-sm font-semibold t-press cursor-pointer disabled:opacity-50"
                            >
                                {submitting ? "Creating account..." : "Get started"}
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
                            Already have an account?{" "}
                            <Link to="/login" className="text-blue-300 hover:text-white font-medium">
                                Log in
                            </Link>
                        </p>
                    </div>
                </BorderBeam>
            </div>
        </div>
    );
}
