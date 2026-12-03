import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CommitLogo from "../CommitLogo";

export default function LandingNavbar() {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <header
            className={`fixed top-0 inset-x-0 z-50 h-16 transition-colors duration-200 ${
                scrolled
                    ? "bg-[#04060b]/85 backdrop-blur-xl border-b border-white/[0.08]"
                    : "bg-transparent border-b border-transparent"
            }`}
        >
            <div className="max-w-6xl mx-auto px-6 h-full flex items-center justify-between gap-4">
                <Link to="/" className="shrink-0">
                    <CommitLogo size={26} />
                </Link>

                <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-slate-300">
                    <a href="#terminal" className="hover:text-white transition-colors">
                        Terminal TUI
                    </a>
                    <a href="#graph" className="hover:text-white transition-colors">
                        Contribution Graph
                    </a>
                    <a href="#wrapped" className="hover:text-white transition-colors">
                        Monthly Wrapped
                    </a>
                    <a href="#about" className="hover:text-white transition-colors">
                        About
                    </a>
                </nav>

                <div className="flex items-center gap-3 shrink-0">
                    <Link
                        to="/login"
                        className="px-3.5 py-2 text-[13px] font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap"
                    >
                        Log in
                    </Link>
                    <Link
                        to="/signup"
                        className="px-4 py-2 rounded-lg bg-white text-[#04060b] hover:bg-blue-50 text-[13px] font-semibold t-press whitespace-nowrap"
                    >
                        Get started
                    </Link>
                </div>
            </div>
        </header>
    );
}
