import { Link } from 'react-router-dom';
import { ArrowLeft, Share2, Activity, Calendar, Moon, Sun } from 'lucide-react';
import { toast } from 'react-hot-toast';
import ContributionGraph from '../components/ContributionGraph';
import { useTheme } from '../context/ThemeContext';

const Profile = ({ user }) => {
    const { theme, toggleTheme, isDark } = useTheme();

    // Ensure user exists before trying to access properties
    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#fff8e1] dark:bg-black text-[#002a20] dark:text-white transition-colors duration-300">
                <div className="animate-pulse">Loading profile...</div>
            </div>
        );
    }

    const joinDate = new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric'
    });

    return (
        <div className="min-h-screen bg-[#f8f4ec] dark:bg-[#050505] text-neutral-900 dark:text-white transition-colors duration-500 overflow-hidden">

            {/* Background glow */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-emerald-500/[0.06] blur-[140px] rounded-full" />
                <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/[0.04] blur-[140px] rounded-full" />
            </div>

            {/* Navbar */}
            <nav className="sticky top-0 z-50 border-b border-black/[0.06] dark:border-white/[0.06] bg-[#f8f4ec]/80 dark:bg-[#050505]/80 backdrop-blur-xl">
                <div className="max-w-6xl mx-auto px-5 h-16 flex justify-between items-center">

                    <Link
                        to="/dashboard"
                        className="text-xl font-semibold tracking-tight"
                    >
                        Commit
                    </Link>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={toggleTheme}
                            className="h-11 w-11 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.05] dark:border-white/[0.06] flex items-center justify-center hover:scale-105 transition-all"
                        >
                            {isDark ? (
                                <Sun size={18} />
                            ) : (
                                <Moon size={18} />
                            )}
                        </button>

                        <Link
                            to="/dashboard"
                            className="px-4 h-11 rounded-2xl bg-black text-white dark:bg-white dark:text-black flex items-center gap-2 text-sm font-medium hover:scale-[1.02] transition-all"
                        >
                            <ArrowLeft size={16} />
                            Dashboard
                        </Link>
                    </div>
                </div>
            </nav>

            <main className="max-w-6xl mx-auto px-5 py-10 relative z-10">

                {/* Hero */}
                <section className="relative overflow-hidden rounded-[36px] border border-black/[0.06] dark:border-white/[0.08] bg-white/80 dark:bg-white/[0.03] backdrop-blur-xl p-8 md:p-10 shadow-[0_10px_40px_rgba(0,0,0,0.04)] dark:shadow-none">

                    <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/[0.04] blur-[120px] rounded-full" />

                    <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">

                        {/* Left */}
                        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">

                            <div className="relative shrink-0">
                                <div className="absolute inset-0 rounded-full bg-emerald-500/20 blur-2xl scale-110" />

                                <img
                                    src={user.avatar}
                                    alt="Profile"
                                    className="relative w-32 h-32 md:w-36 md:h-36 rounded-full object-cover border border-black/[0.06] dark:border-white/[0.08] shadow-2xl"
                                />
                            </div>

                            <div className="text-center md:text-left">
                                <div className="mb-3">
                                    <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">
                                        {user.fullName}
                                    </h1>

                                    <p className="text-neutral-500 dark:text-neutral-400 text-lg mt-1">
                                        @{user.username}
                                    </p>
                                </div>

                                <div className="flex flex-wrap justify-center md:justify-start gap-3">

                                    <div className="h-11 px-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.05] dark:border-white/[0.06] flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
                                        <Calendar size={15} />
                                        Joined {joinDate}
                                    </div>

                                </div>
                            </div>
                        </div>

                        {/* Right actions */}
                        <div className="flex items-center gap-3">

                            <button
                                onClick={async () => {
                                    const url = `${window.location.origin}/u/${user.username}`;

                                    try {
                                        // Mobile native share
                                        if (
                                            navigator.share &&
                                            /Android|iPhone|iPad|iPod/i.test(
                                                navigator.userAgent
                                            )
                                        ) {
                                            await navigator.share({
                                                title: `${user.fullName}'s Profile`,
                                                text: `Check out ${user.fullName}'s Commit profile`,
                                                url,
                                            });

                                            return;
                                        }

                                        // Desktop fallback → clipboard
                                        await navigator.clipboard.writeText(
                                            url
                                        );

                                        toast.success(
                                            "Profile link copied 📋",
                                            {
                                                style: {
                                                    borderRadius: "16px",
                                                    background: "#111",
                                                    color: "#fff",
                                                },
                                            }
                                        );
                                    } catch (error) {
                                        console.error(error);

                                        // Final fallback
                                        try {
                                            const textArea =
                                                document.createElement(
                                                    "textarea"
                                                );

                                            textArea.value = url;
                                            document.body.appendChild(
                                                textArea
                                            );

                                            textArea.select();

                                            document.execCommand(
                                                "copy"
                                            );

                                            document.body.removeChild(
                                                textArea
                                            );

                                            toast.success(
                                                "Profile link copied 📋"
                                            );
                                        } catch {
                                            toast.error(
                                                "Couldn't copy link"
                                            );
                                        }
                                    }
                                }}
                                className="h-12 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                            >
                                <Share2 size={16} />
                                Share Profile
                            </button>
                        </div>
                    </div>
                </section>

                {/* Graph section */}
                <section className="mt-8 relative overflow-hidden rounded-[36px] border border-black/[0.06] dark:border-white/[0.08] bg-white/80 dark:bg-[#0A0A0A] backdrop-blur-xl p-6 md:p-8">

                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-2xl font-semibold tracking-tight">
                                Consistency
                            </h2>

                            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                                Your habit activity over time.
                            </p>
                        </div>

                        <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/10 flex items-center justify-center">
                            <Activity
                                size={20}
                                className="text-emerald-500"
                            />
                        </div>
                    </div>

                    <ContributionGraph
                        userId={user._id}
                        joinedAt={user.createdAt}
                    />
                </section>
            </main>
        </div>
    );
};

export default Profile;
