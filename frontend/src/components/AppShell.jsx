import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    BarChart3,
    Check,
    Copy,
    HelpCircle,
    LayoutDashboard,
    LogOut,
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
    Plus,
    Search,
    Timer,
    User,
    X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import CommitLogo from "./CommitLogo";
import HowItWorksModal from "./HowItWorksModal";

const NAV_ITEMS = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, kbd: "D" },
    { to: "/focus", label: "Focus Timer", icon: Timer, kbd: "F" },
    { to: "/wrapped", label: "Monthly Wrapped", icon: BarChart3, kbd: "W" },
    { to: "/profile", label: "Profile & CLI", icon: User, kbd: "P" },
];

const SIDEBAR_STORAGE_KEY = "commit:sidebar-collapsed";

export default function AppShell({ user, onLogout, children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
        } catch {
            return false;
        }
    });

    const toggleCollapsed = () => {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
            } catch {
                // ignore storage errors
            }
            return next;
        });
    };

    useEffect(() => {
        const onKeyDown = (e) => {
            const activeEl = document.activeElement;
            const tag = activeEl?.tagName?.toLowerCase();
            const isInput =
                tag === "input" ||
                tag === "textarea" ||
                tag === "select" ||
                activeEl?.isContentEditable;
            if (isInput || e.metaKey || e.ctrlKey || e.altKey) return;

            if (e.key === "[") {
                e.preventDefault();
                toggleCollapsed();
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const openCommandMenu = () => {
        setMobileOpen(false);
        window.dispatchEvent(
            new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true })
        );
    };

    const handleNewHabit = () => {
        setMobileOpen(false);
        if (location.pathname !== "/dashboard") {
            navigate("/dashboard");
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent("open-create-habit"));
            }, 90);
        } else {
            window.dispatchEvent(new CustomEvent("open-create-habit"));
        }
    };

    const handleCopyPublicUrl = async () => {
        if (!user?.username) return;
        try {
            await navigator.clipboard.writeText(
                `${window.location.origin}/u/${user.username}`
            );
            setCopiedLink(true);
            toast.success("Public profile link copied");
            setTimeout(() => setCopiedLink(false), 1600);
        } catch {
            toast.error("Could not copy link");
        }
    };

    const renderSidebarContent = (isCollapsed) => (
        <div
            className={`flex flex-col h-full justify-between ${
                isCollapsed ? "px-2.5 py-4" : "p-4"
            }`}
        >
            <div className="space-y-5">
                {/* Brand & Collapse Toggle */}
                <div
                    className={
                        isCollapsed
                            ? "flex flex-col items-center gap-2 pt-1"
                            : "flex items-center justify-between px-1.5 pt-1"
                    }
                >
                    <Link
                        to="/dashboard"
                        onClick={() => setMobileOpen(false)}
                        title="Commit Dashboard"
                        className="shrink-0"
                    >
                        <CommitLogo size={26} showWordmark={!isCollapsed} />
                    </Link>

                    <button
                        type="button"
                        onClick={toggleCollapsed}
                        className={`hidden md:inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] t-press cursor-pointer ${
                            isCollapsed ? "w-8 h-8" : "p-1.5"
                        }`}
                        title={isCollapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"}
                        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                        aria-expanded={!isCollapsed}
                    >
                        {isCollapsed ? (
                            <PanelLeftOpen size={15} />
                        ) : (
                            <PanelLeftClose size={15} />
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
                        aria-label="Close navigation"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Primary Actions */}
                <div className="space-y-2">
                    <button
                        type="button"
                        onClick={handleNewHabit}
                        title="New habit (N)"
                        aria-label="New habit"
                        className={`flex items-center rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer ${
                            isCollapsed
                                ? "w-10 h-10 mx-auto justify-center"
                                : "w-full justify-between px-3 py-2.5"
                        }`}
                    >
                        {isCollapsed ? (
                            <Plus size={16} />
                        ) : (
                            <>
                                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                                    <Plus size={15} />
                                    New habit
                                </span>
                                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/10 text-[#04060b]/70">
                                    N
                                </kbd>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={openCommandMenu}
                        title="Commands (⌘K)"
                        aria-label="Commands"
                        className={`flex items-center rounded-xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] text-xs text-slate-300 hover:text-white t-press cursor-pointer ${
                            isCollapsed
                                ? "w-10 h-10 mx-auto justify-center"
                                : "w-full justify-between px-3 py-2"
                        }`}
                    >
                        {isCollapsed ? (
                            <Search size={14} className="text-slate-400" />
                        ) : (
                            <>
                                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                                    <Search size={13} className="text-slate-400" />
                                    Commands
                                </span>
                                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.07] text-slate-400">
                                    ⌘K
                                </kbd>
                            </>
                        )}
                    </button>
                </div>

                {/* Navigation */}
                <nav className="space-y-1">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = location.pathname === item.to;
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setMobileOpen(false)}
                                title={isCollapsed ? `${item.label} (${item.kbd})` : undefined}
                                aria-label={item.label}
                                className={`flex items-center rounded-xl text-[13px] font-medium t-press ${
                                    isCollapsed
                                        ? "w-10 h-10 mx-auto justify-center"
                                        : "justify-between px-3 py-2.5"
                                } ${
                                    active
                                        ? "bg-blue-500/15 text-white border border-blue-400/25"
                                        : "text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent"
                                }`}
                            >
                                {isCollapsed ? (
                                    <Icon
                                        size={16}
                                        className={active ? "text-blue-300" : "text-slate-400"}
                                    />
                                ) : (
                                    <>
                                        <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                                            <Icon
                                                size={15}
                                                className={active ? "text-blue-300" : "text-slate-500"}
                                            />
                                            {item.label}
                                        </span>
                                        <kbd className="font-mono text-[10px] text-slate-500">
                                            {item.kbd}
                                        </kbd>
                                    </>
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </div>

            {/* Bottom Utility & Account */}
            <div className="space-y-3 pt-4 border-t border-white/[0.08]">
                <button
                    type="button"
                    onClick={() => {
                        setMobileOpen(false);
                        setGuideOpen(true);
                    }}
                    title={isCollapsed ? "How Commit works" : undefined}
                    aria-label="How Commit works"
                    className={`flex items-center rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.05] t-press cursor-pointer ${
                        isCollapsed
                            ? "w-10 h-10 mx-auto justify-center"
                            : "w-full gap-2.5 px-3 py-2 whitespace-nowrap"
                    }`}
                >
                    <HelpCircle size={15} className="text-slate-500 shrink-0" />
                    {!isCollapsed && <span>How Commit works</span>}
                </button>

                {user &&
                    (isCollapsed ? (
                        <div className="flex flex-col items-center gap-2 pt-1">
                            <img
                                src={
                                    user.avatar ||
                                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                        user.fullName || "C"
                                    )}&background=0a192f&color=e2e8f0`
                                }
                                alt={user.fullName}
                                title={`${user.fullName} (@${user.username || "account"})`}
                                className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                            />
                            {user.username && (
                                <button
                                    type="button"
                                    onClick={handleCopyPublicUrl}
                                    className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white t-press cursor-pointer"
                                    title={copiedLink ? "Copied public URL" : "Copy public profile URL"}
                                    aria-label="Copy public profile URL"
                                >
                                    {copiedLink ? <Check size={13} /> : <Copy size={13} />}
                                </button>
                            )}
                            {onLogout && (
                                <button
                                    type="button"
                                    onClick={onLogout}
                                    className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white/[0.05] hover:bg-red-500/15 text-slate-300 hover:text-red-300 t-press cursor-pointer"
                                    title="Sign out"
                                    aria-label="Sign out"
                                >
                                    <LogOut size={13} />
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 space-y-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                    src={
                                        user.avatar ||
                                        `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                            user.fullName || "C"
                                        )}&background=0a192f&color=e2e8f0`
                                    }
                                    alt={user.fullName}
                                    className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-white truncate">
                                        {user.fullName}
                                    </p>
                                    <p className="font-mono text-[11px] text-blue-300 truncate">
                                        @{user.username || "account"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 pt-1">
                                {user.username && (
                                    <button
                                        type="button"
                                        onClick={handleCopyPublicUrl}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                                        title="Copy public profile URL"
                                    >
                                        {copiedLink ? <Check size={11} /> : <Copy size={11} />}
                                        <span>{copiedLink ? "Copied" : "Public URL"}</span>
                                    </button>
                                )}
                                {onLogout && (
                                    <button
                                        type="button"
                                        onClick={onLogout}
                                        className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-white/[0.05] hover:bg-red-500/15 text-[11px] text-slate-300 hover:text-red-300 cursor-pointer whitespace-nowrap"
                                        title="Sign out"
                                    >
                                        <LogOut size={11} />
                                        <span>Out</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen commit-app-bg text-slate-100 flex flex-col md:flex-row">
            {/* Desktop Persistent Left Sidebar */}
            <aside
                className={`hidden md:block shrink-0 h-screen sticky top-0 border-r border-white/[0.08] bg-[#050811]/92 backdrop-blur-xl z-30 overflow-hidden t-sidebar ${
                    collapsed ? "w-[68px]" : "w-[244px]"
                }`}
            >
                {renderSidebarContent(collapsed)}
            </aside>

            {/* Mobile Top Header */}
            <header className="md:hidden sticky top-0 z-40 h-14 px-4 border-b border-white/[0.08] bg-[#050811]/90 backdrop-blur-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.06]"
                        aria-label="Open navigation"
                    >
                        <Menu size={18} />
                    </button>
                    <Link to="/dashboard">
                        <CommitLogo size={22} />
                    </Link>
                </div>

                <button
                    type="button"
                    onClick={openCommandMenu}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] text-xs text-slate-300"
                >
                    <Search size={13} />
                    <span className="font-mono text-[10px]">⌘K</span>
                </button>
            </header>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div
                    className="md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex"
                    onClick={() => setMobileOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-[260px] h-full bg-[#050811] border-r border-white/[0.1]"
                    >
                        {renderSidebarContent(false)}
                    </div>
                </div>
            )}

            {/* Main Workspace */}
            <main className="flex-1 min-w-0 px-5 sm:px-8 py-8">
                <div className="max-w-5xl mx-auto">{children}</div>
            </main>

            <HowItWorksModal isOpen={guideOpen} onClose={() => setGuideOpen(false)} />
        </div>
    );
}
