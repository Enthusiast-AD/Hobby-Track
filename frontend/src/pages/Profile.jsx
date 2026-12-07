import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Check,
    Code2,
    Copy,
    EyeOff,
    Globe,
    KeyRound,
    Share2,
    Shield,
    ShieldAlert,
    Terminal,
    Trash2,
} from "lucide-react";
import { TextMorph } from "torph/react";
import { toast } from "react-hot-toast";
import AppShell from "../components/AppShell";
import ContributionGraph from "../components/ContributionGraph";
import { BASE_URL, apiRequest, getTzOffset } from "../lib/api";

const DEFAULT_PRIVACY = {
    hideHabitNamesOnShare: true,
    isPublicProfile: true,
    allowPublicWrapped: true,
};

function formatShortDate(dateValue) {
    if (!dateValue) return "Never used";
    return new Date(dateValue).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export default function Profile({ user, onLogout, onTokenRefresh, onUserUpdate }) {
    const [milestones, setMilestones] = useState(null);
    const [cliTokens, setCliTokens] = useState([]);
    const [loadingTokens, setLoadingTokens] = useState(true);
    const [tokenName, setTokenName] = useState("");
    const [newCliToken, setNewCliToken] = useState("");
    const [generatingToken, setGeneratingToken] = useState(false);
    const [revokingId, setRevokingId] = useState(null);
    const [revokingAll, setRevokingAll] = useState(false);
    const [copiedCmd, setCopiedCmd] = useState(false);
    const [copiedProfile, setCopiedProfile] = useState(false);
    const [copiedReadmeMd, setCopiedReadmeMd] = useState(false);
    const [copiedSvgUrl, setCopiedSvgUrl] = useState(false);
    const [cardPreviewNonce, setCardPreviewNonce] = useState(0);
    const [privacy, setPrivacy] = useState(() => ({
        hideHabitNamesOnShare: user?.privacy?.hideHabitNamesOnShare !== false,
        isPublicProfile: user?.privacy?.isPublicProfile !== false,
        allowPublicWrapped: user?.privacy?.allowPublicWrapped !== false,
    }));
    const [savingPrivacyKey, setSavingPrivacyKey] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const today = new Date();
                let year = today.getFullYear();
                let month = today.getMonth();
                if (month === 0) {
                    month = 12;
                    year -= 1;
                }
                const tz = getTzOffset();

                const [tokensRes, wrappedPrev, privacyRes] = await Promise.all([
                    apiRequest("/auth/cli-tokens").catch(() => ({ tokens: [] })),
                    apiRequest(`/activity/wrapped/${year}/${month}?tzOffset=${tz}`).catch(
                        () => null
                    ),
                    apiRequest("/users/privacy").catch(() => null),
                ]);

                if (!cancelled) {
                    setCliTokens(Array.isArray(tokensRes?.tokens) ? tokensRes.tokens : []);
                    setLoadingTokens(false);
                    if (privacyRes) {
                        setPrivacy({ ...DEFAULT_PRIVACY, ...privacyRes });
                    }
                }

                let wrappedData = wrappedPrev;
                if (!wrappedData?.hasData) {
                    wrappedData = await apiRequest(
                        `/activity/wrapped/${today.getFullYear()}/${today.getMonth() + 1}?tzOffset=${tz}`
                    ).catch(() => null);
                }

                if (!cancelled && wrappedData?.hasData) {
                    setMilestones(wrappedData);
                }
            } catch {
                if (!cancelled) setLoadingTokens(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleShareProfile = async () => {
        if (!privacy.isPublicProfile) {
            toast.error("Enable Public profile below before sharing");
            return;
        }
        const url = `${window.location.origin}/u/${user.username}`;
        try {
            await navigator.clipboard.writeText(url);
            setCopiedProfile(true);
            toast.success("Public profile link copied");
            setTimeout(() => setCopiedProfile(false), 1800);
        } catch {
            toast.error("Could not copy link");
        }
    };

    const handleTogglePrivacy = async (key) => {
        if (savingPrivacyKey) return;
        const previous = privacy;
        const nextValue = !privacy[key];
        setPrivacy((prev) => ({ ...prev, [key]: nextValue }));
        setSavingPrivacyKey(key);

        try {
            const res = await apiRequest("/users/privacy", {
                method: "PATCH",
                body: { [key]: nextValue },
            });
            if (res?.privacy) {
                setPrivacy({ ...DEFAULT_PRIVACY, ...res.privacy });
            }
            if (res?.user && onUserUpdate) {
                onUserUpdate(res.user);
            }
            if (key === "isPublicProfile") {
                setCardPreviewNonce((n) => n + 1);
            }
            toast.success("Privacy preference saved");
        } catch (err) {
            setPrivacy(previous);
            toast.error(err.message || "Could not update privacy setting");
        } finally {
            setSavingPrivacyKey(null);
        }
    };

    const handleGenerateCliToken = async (e) => {
        e.preventDefault();
        setGeneratingToken(true);
        try {
            const res = await apiRequest("/auth/cli-token", {
                method: "POST",
                body: { name: tokenName.trim() || "CLI Token" },
            });
            setNewCliToken(res.token);
            setTokenName("");
            if (res.tokenMeta) {
                setCliTokens((prev) => [res.tokenMeta, ...prev].slice(0, 10));
            }
            toast.success("CLI token created (valid 90 days)");
        } catch (err) {
            toast.error(err.message || "Failed to generate CLI token");
        } finally {
            setGeneratingToken(false);
        }
    };

    const handleRevokeSingleToken = async (tokenId) => {
        setRevokingId(tokenId);
        try {
            await apiRequest(`/auth/cli-tokens/${tokenId}`, { method: "DELETE" });
            setCliTokens((prev) => prev.filter((t) => t.tokenId !== tokenId));
            toast.success("CLI token revoked");
        } catch (err) {
            toast.error(err.message || "Failed to revoke token");
        } finally {
            setRevokingId(null);
        }
    };

    const handleRevokeAllTokens = async () => {
        setRevokingAll(true);
        try {
            const res = await apiRequest("/auth/revoke-tokens", { method: "POST" });
            if (res?.token && res?.user && onTokenRefresh) {
                onTokenRefresh(res);
            }
            setCliTokens([]);
            setNewCliToken("");
            toast.success("All CLI tokens revoked");
        } catch (err) {
            toast.error(err.message || "Failed to revoke tokens");
        } finally {
            setRevokingAll(false);
        }
    };

    const handleCopyCliCommand = async () => {
        if (!newCliToken) return;
        try {
            await navigator.clipboard.writeText(`commit login --token ${newCliToken}`);
            setCopiedCmd(true);
            toast.success("CLI login command copied");
            setTimeout(() => setCopiedCmd(false), 1800);
        } catch {
            toast.error("Could not copy command");
        }
    };

    const readmeCardUrl = user?.username
        ? `${BASE_URL}/api/v1/users/u/${user.username}/card.svg`
        : "";
    const publicProfileUrl = user?.username
        ? `${window.location.origin}/u/${user.username}`
        : "";
    const readmeMarkdown = readmeCardUrl
        ? `[![Commit Activity](${readmeCardUrl})](${publicProfileUrl})`
        : "";

    const handleCopyReadmeMd = async () => {
        if (!readmeMarkdown) return;
        try {
            await navigator.clipboard.writeText(readmeMarkdown);
            setCopiedReadmeMd(true);
            toast.success("GitHub README Markdown copied");
            setTimeout(() => setCopiedReadmeMd(false), 1800);
        } catch {
            toast.error("Could not copy Markdown");
        }
    };

    const handleCopySvgUrl = async () => {
        if (!readmeCardUrl) return;
        try {
            await navigator.clipboard.writeText(readmeCardUrl);
            setCopiedSvgUrl(true);
            toast.success("SVG card URL copied");
            setTimeout(() => setCopiedSvgUrl(false), 1800);
        } catch {
            toast.error("Could not copy SVG URL");
        }
    };

    const joinDate = user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
          })
        : "";

    return (
        <AppShell user={user} onLogout={onLogout}>
            <div className="space-y-6">
                {/* Profile Header */}
                <section className="commit-surface rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <img
                            src={
                                user.avatar ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                    user.fullName || "C"
                                )}&background=0a192f&color=e2e8f0`
                            }
                            alt={user.fullName}
                            className="w-20 h-20 rounded-full object-cover border border-white/15 shrink-0"
                        />
                        <div>
                            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white">
                                {user.fullName}
                            </h1>
                            <p className="font-mono text-sm text-blue-300 mt-0.5">
                                @{user.username}
                            </p>
                            {joinDate && (
                                <p className="text-xs text-slate-400 mt-1">
                                    Joined {joinDate}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                            to="/wrapped"
                            className="px-4 py-2.5 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 t-press"
                        >
                            View Wrapped
                        </Link>
                        <button
                            type="button"
                            onClick={handleShareProfile}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer"
                        >
                            {copiedProfile ? <Check size={14} /> : <Share2 size={14} />}
                            <TextMorph>
                                {copiedProfile ? "Link copied" : "Share profile"}
                            </TextMorph>
                        </button>
                    </div>
                </section>

                {/* Privacy & Sharing Controls */}
                <section className="commit-surface rounded-2xl p-6 sm:p-8 space-y-5">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Shield size={16} className="text-blue-400" />
                            <h2 className="font-heading text-lg font-semibold text-white">
                                Privacy & Sharing
                            </h2>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                            Control what is visible on public share links and PNG cards. Habit titles stay AES-256-GCM encrypted at rest and are never decrypted on redacted public endpoints.
                        </p>
                    </div>

                    <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                        {[
                            {
                                key: "hideHabitNamesOnShare",
                                icon: EyeOff,
                                title: "Hide habit names when sharing",
                                desc: "Masks personal habit names as Category + Rank (e.g. Engineering · #1) across public Wrapped links and exported PNG cards.",
                            },
                            {
                                key: "isPublicProfile",
                                icon: Globe,
                                title: "Public profile page",
                                desc: `Allow visitors to view your contribution graph and bio at /u/${user.username}. Individual habit logs and titles are never exposed.`,
                            },
                            {
                                key: "allowPublicWrapped",
                                icon: Share2,
                                title: "Public Wrapped share links",
                                desc: "Enable or instantly revoke all /wrapped/share links for your account.",
                            },
                        ].map((item) => {
                            const Icon = item.icon;
                            const checked = Boolean(privacy[item.key]);
                            const busy = savingPrivacyKey === item.key;
                            return (
                                <div
                                    key={item.key}
                                    className="py-4 first:pt-4 last:pb-0 flex items-start sm:items-center justify-between gap-4"
                                >
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-blue-300 shrink-0 mt-0.5 sm:mt-0">
                                            <Icon size={14} />
                                        </div>
                                        <div className="space-y-0.5 min-w-0">
                                            <p className="text-sm font-medium text-white">
                                                {item.title}
                                            </p>
                                            <p className="text-xs text-slate-400 leading-relaxed">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={checked}
                                        aria-label={item.title}
                                        disabled={Boolean(savingPrivacyKey)}
                                        onClick={() => handleTogglePrivacy(item.key)}
                                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer disabled:opacity-60 ${
                                            checked
                                                ? "bg-blue-500 border-blue-400"
                                                : "bg-white/[0.08] border-white/[0.15]"
                                        } ${busy ? "opacity-75" : ""}`}
                                    >
                                        <span
                                            className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                                checked ? "translate-x-6" : "translate-x-1"
                                            }`}
                                        />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* GitHub README SVG Card Studio */}
                {user?.username && (
                    <section className="commit-surface rounded-2xl p-6 sm:p-8 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <Code2 size={16} className="text-blue-400" />
                                    <h2 className="font-heading text-lg font-semibold text-white">
                                        GitHub README Card
                                    </h2>
                                </div>
                                <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                                    Embed your live streaks and 20-week cobalt contribution matrix directly inside your GitHub profile README. Habit names are never exposed.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleCopySvgUrl}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 t-press cursor-pointer"
                                >
                                    {copiedSvgUrl ? <Check size={13} /> : <Copy size={13} />}
                                    <TextMorph>{copiedSvgUrl ? "Copied URL" : "Copy SVG URL"}</TextMorph>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCopyReadmeMd}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer"
                                >
                                    {copiedReadmeMd ? <Check size={13} /> : <Copy size={13} />}
                                    <TextMorph>
                                        {copiedReadmeMd ? "Markdown copied" : "Copy Markdown"}
                                    </TextMorph>
                                </button>
                            </div>
                        </div>

                        <div className="rounded-xl border border-white/[0.08] bg-[#04060b]/80 p-4 flex flex-col lg:flex-row lg:items-center gap-5">
                            <img
                                src={`${readmeCardUrl}?v=${cardPreviewNonce}`}
                                alt={`Commit README card for @${user.username}`}
                                width={495}
                                height={195}
                                className="w-full max-w-[495px] h-auto rounded-xl border border-white/[0.08] shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-2">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 block">
                                    Markdown Snippet
                                </span>
                                <pre className="font-mono text-[11px] text-blue-200 bg-white/[0.03] border border-white/[0.07] rounded-lg p-3 overflow-x-auto leading-relaxed">
                                    {readmeMarkdown}
                                </pre>
                                {!privacy.isPublicProfile && (
                                    <p className="text-[11px] text-slate-400">
                                        Public profile is currently off, so embeds display the Private Profile card until re-enabled.
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* Terminal CLI Access & Active Token List */}
                <section id="cli" className="commit-surface rounded-2xl p-6 sm:p-8 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <Terminal size={16} className="text-blue-400" />
                                <h2 className="font-heading text-lg font-semibold text-white">
                                    Terminal CLI Access
                                </h2>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                                Install <code className="font-mono text-slate-200">npm install -g commit-tui</code> and authenticate with a named 90-day CLI token. Revoke individual devices anytime.
                            </p>
                        </div>

                        {cliTokens.length > 0 && (
                            <button
                                type="button"
                                onClick={handleRevokeAllTokens}
                                disabled={revokingAll}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-red-500/15 hover:border-red-400/30 text-xs font-medium text-slate-300 hover:text-red-300 t-press cursor-pointer shrink-0 disabled:opacity-50"
                            >
                                <ShieldAlert size={13} />
                                {revokingAll ? "Revoking..." : "Revoke all"}
                            </button>
                        )}
                    </div>

                    {/* Create Token Form */}
                    <form
                        onSubmit={handleGenerateCliToken}
                        className="flex flex-col sm:flex-row gap-2.5"
                    >
                        <input
                            type="text"
                            maxLength={40}
                            value={tokenName}
                            onChange={(e) => setTokenName(e.target.value)}
                            placeholder="Token label (e.g. MacBook Pro, Work Linux)"
                            className="flex-1 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                        />
                        <button
                            type="submit"
                            disabled={generatingToken}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#04060b] hover:bg-blue-50 text-xs font-semibold t-press cursor-pointer disabled:opacity-50 shrink-0"
                        >
                            <KeyRound size={14} />
                            {generatingToken ? "Creating..." : "Create CLI token"}
                        </button>
                    </form>

                    {/* Newly Created One-Time Token Box */}
                    {newCliToken && (
                        <div className="rounded-xl border border-blue-400/35 bg-[#050811] p-4 space-y-2.5 t-panel-enter">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-mono text-blue-300">
                                    Copy now — the full token is only shown once:
                                </span>
                                <button
                                    type="button"
                                    onClick={handleCopyCliCommand}
                                    className="inline-flex items-center gap-1.5 text-xs text-white hover:text-blue-300 cursor-pointer"
                                >
                                    {copiedCmd ? <Check size={13} /> : <Copy size={13} />}
                                    <TextMorph>{copiedCmd ? "Copied" : "Copy command"}</TextMorph>
                                </button>
                            </div>
                            <pre className="font-mono text-xs text-slate-200 overflow-x-auto pb-1">
                                {`commit login --token ${newCliToken}`}
                            </pre>
                        </div>
                    )}

                    {/* Persisted Tokens List */}
                    <div className="pt-2 border-t border-white/[0.08] space-y-2.5">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-medium text-slate-300">
                                Active CLI tokens ({cliTokens.length})
                            </h3>
                        </div>

                        {loadingTokens ? (
                            <p className="text-xs text-slate-500">Loading tokens...</p>
                        ) : cliTokens.length === 0 ? (
                            <p className="text-xs text-slate-500">
                                No CLI tokens created yet. Create one above to connect your terminal.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {cliTokens.map((t) => (
                                    <div
                                        key={t.tokenId}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                                    >
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex items-center gap-2.5 flex-wrap">
                                                <span className="text-sm font-medium text-white">
                                                    {t.name}
                                                </span>
                                                <code className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/[0.06] text-blue-300">
                                                    {t.prefix}
                                                </code>
                                            </div>
                                            <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono flex-wrap">
                                                <span>Created {formatShortDate(t.createdAt)}</span>
                                                <span>·</span>
                                                <span>Expires {formatShortDate(t.expiresAt)}</span>
                                                <span>·</span>
                                                <span>
                                                    Last used:{" "}
                                                    {t.lastUsedAt
                                                        ? formatShortDate(t.lastUsedAt)
                                                        : "Never"}
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={revokingId === t.tokenId}
                                            onClick={() => handleRevokeSingleToken(t.tokenId)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-400/25 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-300 t-press cursor-pointer shrink-0 self-start sm:self-center disabled:opacity-50"
                                        >
                                            <Trash2 size={12} />
                                            {revokingId === t.tokenId ? "Revoking..." : "Revoke"}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Monthly Snapshot */}
                {milestones && (
                    <section className="commit-surface rounded-2xl p-6 sm:p-8 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-heading text-lg font-semibold text-white">
                                {milestones.month} snapshot
                            </h2>
                            <span className="font-mono text-xs text-blue-300">
                                {milestones.persona}
                            </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-4">
                                <span className="text-xs text-slate-400 block">Top habit</span>
                                <span className="font-heading text-base font-semibold text-white mt-1 block truncate">
                                    {milestones.topHabit?.title}
                                </span>
                                <span className="font-mono text-xs text-blue-300 mt-1 block">
                                    {milestones.topHabit?.count} commits ·{" "}
                                    {milestones.topHabit?.streak}d streak
                                </span>
                            </div>
                            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-4">
                                <span className="text-xs text-slate-400 block">Consistency</span>
                                <span className="font-mono text-xl font-bold text-white mt-1 block">
                                    {milestones.completionRate}%
                                </span>
                                <span className="text-xs text-slate-400 mt-1 block">
                                    Peak window {milestones.productiveTime}
                                </span>
                            </div>
                            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-4">
                                <span className="text-xs text-slate-400 block">Focus logged</span>
                                <span className="font-mono text-xl font-bold text-blue-300 mt-1 block">
                                    {milestones.totalFocusHours}h
                                </span>
                                <span className="text-xs text-slate-400 mt-1 block">
                                    Across {milestones.total} total check-ins
                                </span>
                            </div>
                        </div>
                    </section>
                )}

                {/* Contribution Graph */}
                <section className="commit-surface rounded-2xl p-6 sm:p-8">
                    <ContributionGraph userId={user._id} joinedAt={user.createdAt} />
                </section>
            </div>
        </AppShell>
    );
}
