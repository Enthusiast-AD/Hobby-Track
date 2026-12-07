import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Lock, Shield } from "lucide-react";
import CommitLogo from "../components/CommitLogo";
import ContributionGraph from "../components/ContributionGraph";
import Skeleton from "../components/Skeleton";
import { apiRequest } from "../lib/api";

export default function PublicProfile() {
    const { username } = useParams();
    return <PublicProfileInner key={username || "u"} username={username} />;
}

function PublicProfileInner({ username }) {
    const [profileUser, setProfileUser] = useState(null);
    const [isPrivate, setIsPrivate] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const user = await apiRequest(
                    `/users/u/${encodeURIComponent(username)}`,
                    { auth: false }
                );
                if (!cancelled) setProfileUser(user);
            } catch (err) {
                if (!cancelled) {
                    setProfileUser(null);
                    if (err?.status === 403) {
                        setIsPrivate(true);
                    }
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [username]);

    return (
        <div className="min-h-screen commit-app-bg text-slate-100 flex flex-col">
            <header className="h-16 border-b border-white/[0.08] bg-[#04060b]/80 backdrop-blur-xl">
                <div className="max-w-5xl mx-auto px-5 h-full flex items-center justify-between">
                    <Link to="/">
                        <CommitLogo size={24} />
                    </Link>
                    <Link
                        to="/signup"
                        className="px-4 py-2 rounded-lg bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press"
                    >
                        Get started
                    </Link>
                </div>
            </header>

            <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-10">
                {loading ? (
                    <div className="space-y-6">
                        <Skeleton className="h-28 w-full rounded-2xl" />
                        <Skeleton className="h-72 w-full rounded-2xl" />
                    </div>
                ) : isPrivate ? (
                    <div className="commit-surface-elevated rounded-2xl p-10 text-center space-y-4 max-w-md mx-auto mt-12">
                        <div className="w-12 h-12 rounded-2xl border border-blue-400/25 bg-blue-500/10 text-blue-300 flex items-center justify-center mx-auto">
                            <Lock size={20} />
                        </div>
                        <div className="space-y-1.5">
                            <h1 className="font-heading text-2xl font-bold text-white">
                                Private profile
                            </h1>
                            <p className="text-sm text-slate-400 leading-relaxed">
                                @{username} keeps their Commit profile and activity matrix private.
                            </p>
                        </div>
                        <Link
                            to="/"
                            className="inline-block px-4 py-2 rounded-lg bg-white text-[#04060b] text-xs font-semibold t-press"
                        >
                            Back home
                        </Link>
                    </div>
                ) : !profileUser ? (
                    <div className="commit-surface rounded-2xl p-10 text-center space-y-3 max-w-md mx-auto mt-12">
                        <h1 className="font-heading text-2xl font-bold text-white">
                            Profile not found
                        </h1>
                        <p className="text-sm text-slate-400">
                            No Commit user matches @{username}.
                        </p>
                        <Link
                            to="/"
                            className="inline-block px-4 py-2 rounded-lg bg-white text-[#04060b] text-xs font-semibold"
                        >
                            Back home
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="commit-surface rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                            <div className="flex items-center gap-5">
                                <img
                                    src={
                                        profileUser.avatar ||
                                        `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                            profileUser.fullName || "C"
                                        )}&background=0a192f&color=e2e8f0`
                                    }
                                    alt={profileUser.fullName}
                                    className="w-20 h-20 rounded-full object-cover border border-white/15 shrink-0"
                                />
                                <div>
                                    <h1 className="font-heading text-3xl font-bold text-white">
                                        {profileUser.fullName}
                                    </h1>
                                    <p className="font-mono text-sm text-blue-300 mt-0.5">
                                        @{profileUser.username}
                                    </p>
                                    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400 mt-2">
                                        <Shield size={11} className="text-blue-400" />
                                        Public cadence telemetry · habit names &amp; notes stay private
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="commit-surface rounded-2xl p-6 sm:p-8">
                            <ContributionGraph
                                userId={profileUser._id}
                                isPublic
                                joinedAt={profileUser.createdAt}
                            />
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
