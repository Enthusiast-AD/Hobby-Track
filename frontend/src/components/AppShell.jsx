import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    BarChart3,
    Check,
    Copy,
    HelpCircle,
    LayoutDashboard,
    LogOut,
    Menu,
    Plus,
    Search,
    Timer,
    User,
    X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import CommitLogo, { CommitMark } from "./CommitLogo";
import HowItWorksModal from "./HowItWorksModal";
import { getActiveUnseenDrop } from "../utils/wrappedSchedule";

const NAV_ITEMS = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, kbd: "D" },
    { to: "/focus", label: "Focus Timer", icon: Timer, kbd: "F" },
    { to: "/wrapped", label: "Wrapped", icon: BarChart3, kbd: "W" },
    { to: "/profile", label: "Profile & CLI", icon: User, kbd: "P" },
];

const SIDEBAR_STORAGE_KEY = "commit:sidebar-collapsed";
const SIDEBAR_DURATION_MS = 240;
const SIDEBAR_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

function SidebarToggleIcon() {
    return (
        <svg
            width="15"
            height="15"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="overflow-visible"
        >
            <rect
                x="1.75"
                y="2.5"
                width="12.5"
                height="11"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="1.35"
            />
            <rect
                x="2.4"
                y="3.15"
                width="3.85"
                height="9.7"
                rx="1.6"
                fill="currentColor"
                className="sidebar-toggle-pane"
            />
            <line
                x1="6.25"
                y1="2.8"
                x2="6.25"
                y2="13.2"
                stroke="currentColor"
                strokeWidth="1.35"
                className="sidebar-toggle-divider"
            />
            <path
                d="M10.75 5.85L8.65 8L10.75 10.15"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sidebar-toggle-chevron"
            />
        </svg>
    );
}

function RailTooltip({ label, kbd, className = "left-[52px]" }) {
    return (
        <span
            role="tooltip"
            className={`sidebar-tooltip absolute ${className} top-1/2 z-50 inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-white/[0.14] bg-[#0b1222]/96 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.5)]`}
        >
            <span>{label}</span>
            {kbd && (
                <kbd className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    {kbd}
                </kbd>
            )}
        </span>
    );
}

export default function AppShell({ user, onLogout, children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [hasUnseenDrop, setHasUnseenDrop] = useState(() => Boolean(getActiveUnseenDrop()));
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
        } catch {
            return false;
        }
    });

    const mainContentRef = useRef(null);
    const prevLeftRef = useRef(null);
    const mainAnimRef = useRef(null);

    const toggleCollapsed = useCallback(() => {
        const el = mainContentRef.current;
        if (el && window.matchMedia("(min-width: 768px)").matches) {
            prevLeftRef.current = el.getBoundingClientRect().left;
        } else {
            prevLeftRef.current = null;
        }

        setCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
            } catch {
                // ignore storage errors
            }
            return next;
        });
    }, []);

    // Single-pass FLIP animation on main content: 1 layout pass total, 0 per-frame reflows.
    useLayoutEffect(() => {
        const prevLeft = prevLeftRef.current;
        prevLeftRef.current = null;
        const el = mainContentRef.current;
        if (prevLeft === null || !el) return;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            mainAnimRef.current?.cancel();
            mainAnimRef.current = null;
            return;
        }

        mainAnimRef.current?.cancel();
        mainAnimRef.current = null;

        const nextLeft = el.getBoundingClientRect().left;
        const deltaX = prevLeft - nextLeft;
        if (Math.abs(deltaX) < 0.5) return;

        const anim = el.animate(
            [
                { transform: `translate3d(${deltaX}px, 0, 0)` },
                { transform: "translate3d(0, 0, 0)" },
            ],
            {
                duration: SIDEBAR_DURATION_MS,
                easing: SIDEBAR_EASING,
            }
        );
        mainAnimRef.current = anim;
        anim.onfinish = () => {
            if (mainAnimRef.current === anim) {
                mainAnimRef.current = null;
            }
        };
    }, [collapsed]);

    useEffect(() => {
        const onSeenUpdate = () => {
            setHasUnseenDrop(Boolean(getActiveUnseenDrop()));
        };
        window.addEventListener("wrapped-seen-updated", onSeenUpdate);
        return () => {
            mainAnimRef.current?.cancel();
            window.removeEventListener("wrapped-seen-updated", onSeenUpdate);
        };
    }, []);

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
    }, [toggleCollapsed]);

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
        if (user?.privacy?.isPublicProfile === false) {
            toast.error("Public profile is turned off in Profile → Privacy");
            return;
        }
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

    const avatarSrc = user
        ? user.avatar ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(
              user.fullName || "C"
          )}&background=0a192f&color=e2e8f0`
        : "";

    const renderSidebarContent = ({ isCollapsed, isMobile }) => {
        const showTooltips = isCollapsed && !isMobile;

        return (
            <div className="flex h-full flex-col justify-between px-[14px] py-4">
                <div className="space-y-5">
                    {/* Brand Header — icon stays locked on the 34px axis */}
                    <div className="flex h-10 items-center justify-between">
                        <div className="relative group">
                            <Link
                                to="/dashboard"
                                onClick={() => setMobileOpen(false)}
                                aria-label="Commit Dashboard"
                                className="sidebar-rail-item flex h-10 items-center overflow-hidden rounded-xl"
                            >
                                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center">
                                    <CommitMark size={26} />
                                </span>
                                <span className="sidebar-label whitespace-nowrap pl-0.5 font-heading text-[17px] font-semibold tracking-[-0.025em] text-white">
                                    Commit
                                </span>
                            </Link>
                            {showTooltips && <RailTooltip label="Commit Dashboard" />}
                        </div>

                        {isMobile && (
                            <button
                                type="button"
                                onClick={() => setMobileOpen(false)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white"
                                aria-label="Close navigation"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    {/* Primary Actions */}
                    <div className="space-y-2">
                        <div className="relative group">
                            <button
                                type="button"
                                onClick={handleNewHabit}
                                aria-label="New habit"
                                className="sidebar-rail-item flex h-10 items-center rounded-xl border border-transparent bg-white text-xs font-semibold text-[#04060b] hover:bg-blue-50 t-press cursor-pointer"
                            >
                                <span className="flex h-full w-full items-center overflow-hidden rounded-[inherit]">
                                    <span className="inline-flex h-full w-[38px] shrink-0 items-center justify-center">
                                        <Plus size={16} strokeWidth={2.25} />
                                    </span>
                                    <span className="sidebar-label flex min-w-0 flex-1 items-center justify-between whitespace-nowrap pr-3">
                                        <span>New habit</span>
                                        <kbd className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[10px] text-[#04060b]/70">
                                            N
                                        </kbd>
                                    </span>
                                </span>
                            </button>
                            {showTooltips && <RailTooltip label="New habit" kbd="N" />}
                        </div>

                        <div className="relative group">
                            <button
                                type="button"
                                onClick={openCommandMenu}
                                aria-label="Commands"
                                className="sidebar-rail-item flex h-10 items-center rounded-xl border border-white/[0.1] bg-white/[0.03] text-xs text-slate-300 hover:bg-white/[0.07] hover:text-white t-press cursor-pointer"
                            >
                                <span className="flex h-full w-full items-center overflow-hidden rounded-[inherit]">
                                    <span className="inline-flex h-full w-[38px] shrink-0 items-center justify-center">
                                        <Search size={15} className="text-slate-400" />
                                    </span>
                                    <span className="sidebar-label flex min-w-0 flex-1 items-center justify-between whitespace-nowrap pr-3">
                                        <span>Commands</span>
                                        <kbd className="rounded bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                                            ⌘K
                                        </kbd>
                                    </span>
                                </span>
                            </button>
                            {showTooltips && <RailTooltip label="Commands" kbd="⌘K" />}
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="space-y-1">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const active = location.pathname === item.to;
                            return (
                                <div key={item.to} className="relative group">
                                    <Link
                                        to={item.to}
                                        onClick={() => setMobileOpen(false)}
                                        aria-label={item.label}
                                        aria-current={active ? "page" : undefined}
                                        className={`sidebar-rail-item flex h-10 items-center rounded-xl border text-[13px] font-medium t-press ${
                                            active
                                                ? "border-blue-400/25 bg-blue-500/15 text-white"
                                                : "border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white"
                                        }`}
                                    >
                                        <span className="flex h-full w-full items-center overflow-hidden rounded-[inherit]">
                                            <span className="relative inline-flex h-full w-[38px] shrink-0 items-center justify-center">
                                                <Icon
                                                    size={16}
                                                    className={
                                                        active
                                                            ? "text-blue-300"
                                                            : "text-slate-400 transition-colors group-hover:text-slate-200"
                                                    }
                                                />
                                                {item.to === "/wrapped" && hasUnseenDrop && (
                                                    <span
                                                        aria-hidden="true"
                                                        className="t-wrapped-pulse-dot absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-blue-400"
                                                    />
                                                )}
                                            </span>
                                            <span className="sidebar-label flex min-w-0 flex-1 items-center justify-between whitespace-nowrap pr-3">
                                                <span className="flex items-center gap-2">
                                                    <span>{item.label}</span>
                                                    {item.to === "/wrapped" && hasUnseenDrop && (
                                                        <span className="font-mono text-[9px] uppercase tracking-wider text-blue-300">
                                                            Live
                                                        </span>
                                                    )}
                                                </span>
                                                <kbd className="font-mono text-[10px] text-slate-500">
                                                    {item.kbd}
                                                </kbd>
                                            </span>
                                        </span>
                                    </Link>
                                    {showTooltips && (
                                        <RailTooltip label={item.label} kbd={item.kbd} />
                                    )}
                                </div>
                            );
                        })}
                    </nav>
                </div>

                {/* Bottom Utility & Account — unified rows, zero vertical/horizontal jump */}
                <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
                    <div className="relative group">
                        <button
                            type="button"
                            onClick={() => {
                                setMobileOpen(false);
                                setGuideOpen(true);
                            }}
                            aria-label="How Commit works"
                            className="sidebar-rail-item flex h-9 items-center rounded-xl border border-transparent text-xs font-medium text-slate-400 hover:bg-white/[0.05] hover:text-white t-press cursor-pointer"
                        >
                            <span className="flex h-full w-full items-center overflow-hidden rounded-[inherit]">
                                <span className="inline-flex h-full w-[38px] shrink-0 items-center justify-center">
                                    <HelpCircle size={15} className="text-slate-400" />
                                </span>
                                <span className="sidebar-label whitespace-nowrap pr-3">
                                    How Commit works
                                </span>
                            </span>
                        </button>
                        {showTooltips && <RailTooltip label="How Commit works" />}
                    </div>

                    {user && (
                        <>
                            <div className="relative group">
                                <Link
                                    to="/profile"
                                    onClick={() => setMobileOpen(false)}
                                    aria-label={`${user.fullName} profile`}
                                    className="sidebar-rail-item flex h-11 items-center rounded-xl border border-white/[0.08] bg-white/[0.03] hover:border-white/[0.14] hover:bg-white/[0.06] t-press"
                                >
                                    <span className="flex h-full w-full items-center overflow-hidden rounded-[inherit]">
                                        <span className="inline-flex h-full w-[38px] shrink-0 items-center justify-center">
                                            <img
                                                src={avatarSrc}
                                                alt={user.fullName}
                                                className="h-7 w-7 rounded-full border border-white/15 object-cover"
                                            />
                                        </span>
                                        <span className="sidebar-label min-w-0 flex-1 pr-3">
                                            <span className="block truncate text-xs font-semibold leading-tight text-white">
                                                {user.fullName}
                                            </span>
                                            <span className="block truncate font-mono text-[10.5px] leading-tight text-blue-300/90">
                                                @{user.username || "account"}
                                            </span>
                                        </span>
                                    </span>
                                </Link>
                                {showTooltips && (
                                    <RailTooltip
                                        label={`${user.fullName} (@${user.username || "account"})`}
                                    />
                                )}
                            </div>

                            {user.username && (
                                <div className="relative group">
                                    <button
                                        type="button"
                                        onClick={handleCopyPublicUrl}
                                        aria-label="Copy public profile URL"
                                        className="sidebar-rail-item flex h-9 items-center rounded-xl border border-transparent text-xs font-medium text-slate-400 hover:bg-white/[0.06] hover:text-white t-press cursor-pointer"
                                    >
                                        <span className="flex h-full w-full items-center overflow-hidden rounded-[inherit]">
                                            <span className="inline-flex h-full w-[38px] shrink-0 items-center justify-center">
                                                {copiedLink ? (
                                                    <Check size={14} className="text-blue-300" />
                                                ) : (
                                                    <Copy size={14} className="text-slate-400" />
                                                )}
                                            </span>
                                            <span className="sidebar-label whitespace-nowrap pr-3">
                                                {copiedLink ? "Copied public URL" : "Public URL"}
                                            </span>
                                        </span>
                                    </button>
                                    {showTooltips && (
                                        <RailTooltip
                                            label={
                                                copiedLink
                                                    ? "Copied public URL"
                                                    : "Copy public profile URL"
                                            }
                                        />
                                    )}
                                </div>
                            )}

                            {onLogout && (
                                <div className="relative group">
                                    <button
                                        type="button"
                                        onClick={onLogout}
                                        aria-label="Sign out"
                                        className="sidebar-rail-item flex h-9 items-center rounded-xl border border-transparent text-xs font-medium text-slate-400 hover:bg-red-500/12 hover:text-red-300 t-press cursor-pointer"
                                    >
                                        <span className="flex h-full w-full items-center overflow-hidden rounded-[inherit]">
                                            <span className="inline-flex h-full w-[38px] shrink-0 items-center justify-center">
                                                <LogOut size={14} />
                                            </span>
                                            <span className="sidebar-label whitespace-nowrap pr-3">
                                                Sign out
                                            </span>
                                        </span>
                                    </button>
                                    {showTooltips && <RailTooltip label="Sign out" />}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen commit-app-bg text-slate-100 flex flex-col">
            {/* Desktop Fixed Collapsible Sidebar — pure GPU slide, zero main-thread layout thrash */}
            <aside
                data-collapsed={collapsed ? "true" : "false"}
                className={`sidebar-desktop hidden md:block fixed top-0 left-0 bottom-0 z-30 overflow-visible ${
                    collapsed ? "w-[68px]" : "w-[244px]"
                }`}
            >
                {/* Sliding obsidian backdrop + right hairline border */}
                <div
                    aria-hidden="true"
                    className="sidebar-surface pointer-events-none absolute top-0 bottom-0 left-0 z-0 w-[244px] border-r border-white/[0.08] bg-[#050811]/[0.96]"
                >
                    <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-blue-300/15 via-white/[0.04] to-transparent" />
                </div>

                {/* Sidebar content pinned on a stationary vertical rail */}
                <div className="relative z-10 h-full w-full">
                    {renderSidebarContent({ isCollapsed: collapsed, isMobile: false })}
                </div>

                {/* Edge-mounted animated toggle button riding the sliding right border */}
                <div className="sidebar-surface pointer-events-none absolute top-0 bottom-0 left-0 z-20 w-[244px]">
                    <button
                        type="button"
                        onClick={toggleCollapsed}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        aria-expanded={!collapsed}
                        className="sidebar-toggle-btn pointer-events-auto absolute top-[22px] -right-[14px] inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.14] bg-[#090f1e] text-slate-300 shadow-[0_4px_14px_rgba(0,0,0,0.5)] hover:border-blue-400/45 hover:bg-[#0e182e] hover:text-blue-200 t-press cursor-pointer"
                    >
                        <SidebarToggleIcon />
                        <RailTooltip
                            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                            kbd="["
                            className="left-[38px]"
                        />
                    </button>
                </div>
            </aside>

            {/* Mobile Top Header */}
            <header className="md:hidden sticky top-0 z-40 h-14 px-4 border-b border-white/[0.08] bg-[#050811]/92 backdrop-blur-lg flex items-center justify-between">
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
                    className="t-drawer-backdrop md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex"
                    onClick={() => setMobileOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="t-drawer-panel w-[260px] h-full bg-[#050811] border-r border-white/[0.1]"
                    >
                        {renderSidebarContent({ isCollapsed: false, isMobile: true })}
                    </div>
                </div>
            )}

            {/* Main Workspace */}
            <main
                className={`flex-1 min-w-0 overflow-x-clip ${
                    collapsed ? "md:pl-[68px]" : "md:pl-[244px]"
                }`}
            >
                <div className="px-5 sm:px-8 py-8">
                    <div ref={mainContentRef} className="max-w-5xl mx-auto">
                        {children}
                    </div>
                </div>
            </main>

            <HowItWorksModal isOpen={guideOpen} onClose={() => setGuideOpen(false)} />
        </div>
    );
}
