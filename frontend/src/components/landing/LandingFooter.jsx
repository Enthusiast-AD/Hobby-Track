import { Link } from "react-router-dom";
import CommitLogo from "../CommitLogo";

export default function LandingFooter() {
    return (
        <footer className="border-t border-slate-200/80 py-10 px-6 text-[#090d16]">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <CommitLogo size={22} lightText={false} />
                    <span className="text-xs text-slate-500">
                        © {new Date().getFullYear()} Commit
                    </span>
                </div>

                <div className="flex items-center gap-6 text-xs font-medium text-slate-600">
                    <a href="#about" className="hover:text-[#090d16] transition-colors">
                        About
                    </a>
                    <Link to="/login" className="hover:text-[#090d16] transition-colors">
                        Log in
                    </Link>
                    <Link to="/signup" className="hover:text-[#090d16] transition-colors">
                        Get started
                    </Link>
                </div>
            </div>
        </footer>
    );
}
