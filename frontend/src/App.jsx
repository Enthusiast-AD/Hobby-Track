import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Toaster, toast } from "react-hot-toast";
import { jwtDecode } from "jwt-decode";
import Dashboard from "./pages/Dashboard";
import LandingPage from "./pages/LandingPage";
import FocusMode from "./pages/FocusMode";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import PublicProfile from "./pages/PublicProfile";
import Profile from "./pages/Profile";
import Onboarding from "./pages/Onboarding";
import MonthlyWrapped from "./pages/MonthlyWrapped";
import ShareWrapped from "./pages/ShareWrapped";
import CommandPalette from "./components/CommandPalette";
import ShortcutHelper from "./components/ShortcutHelper";

function AppContent({ user, setUser, handleLogout }) {
    const navigate = useNavigate();

    useEffect(() => {
        if (!user) return undefined;

        const handleKeyDown = (e) => {
            const activeEl = document.activeElement;
            const isInput =
                activeEl?.tagName === "INPUT" ||
                activeEl?.tagName === "TEXTAREA" ||
                activeEl?.tagName === "SELECT" ||
                activeEl?.isContentEditable;
            if (isInput || e.metaKey || e.ctrlKey || e.altKey) return;

            switch (e.key.toLowerCase()) {
                case "d":
                    e.preventDefault();
                    navigate("/dashboard");
                    break;
                case "f":
                    e.preventDefault();
                    navigate("/focus");
                    break;
                case "p":
                    e.preventDefault();
                    navigate("/profile");
                    break;
                case "w":
                    e.preventDefault();
                    navigate("/wrapped");
                    break;
                case "n":
                    e.preventDefault();
                    navigate("/dashboard");
                    setTimeout(() => {
                        window.dispatchEvent(new CustomEvent("open-create-habit"));
                    }, 80);
                    break;
                default:
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [user, navigate]);

    const handleAuthSuccess = (data) => {
        if (!data?.token || !data?.user) return;
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setUser(data.user);
        toast.success("Signed in");
    };

    const handleUserUpdate = (updatedUser) => {
        if (!updatedUser) return;
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setUser(updatedUser);
    };

    return (
        <>
            <CommandPalette user={user} onLogout={handleLogout} />
            {user && <ShortcutHelper />}
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<Navigate to="/#about" replace />} />

                <Route
                    path="/signup"
                    element={
                        !user ? (
                            <SignupPage onLoginSuccess={handleAuthSuccess} />
                        ) : (
                            <Navigate to={user.username ? "/dashboard" : "/onboarding"} />
                        )
                    }
                />

                <Route
                    path="/login"
                    element={
                        !user ? (
                            <LoginPage onLoginSuccess={handleAuthSuccess} />
                        ) : (
                            <Navigate to={user.username ? "/dashboard" : "/onboarding"} />
                        )
                    }
                />

                <Route
                    path="/onboarding"
                    element={
                        user && !user.username ? (
                            <Onboarding
                                onComplete={(updatedUser) => {
                                    setUser(updatedUser);
                                }}
                            />
                        ) : (
                            <Navigate to={user ? "/dashboard" : "/login"} />
                        )
                    }
                />

                <Route
                    path="/dashboard"
                    element={
                        user && user.username ? (
                            <Dashboard user={user} onLogout={handleLogout} />
                        ) : (
                            <Navigate to={user ? "/onboarding" : "/login"} />
                        )
                    }
                />

                <Route
                    path="/focus"
                    element={
                        user ? (
                            <FocusMode user={user} onLogout={handleLogout} />
                        ) : (
                            <Navigate to="/login" />
                        )
                    }
                />

                <Route
                    path="/wrapped"
                    element={
                        user ? (
                            <MonthlyWrapped
                                user={user}
                                onLogout={handleLogout}
                                onUserUpdate={handleUserUpdate}
                            />
                        ) : (
                            <Navigate to="/login" />
                        )
                    }
                />
                <Route
                    path="/wrapped/share/:username/year/:year"
                    element={<ShareWrapped />}
                />
                <Route path="/wrapped/share/:username/:year/:month" element={<ShareWrapped />} />
                <Route path="/u/:username" element={<PublicProfile />} />

                <Route
                    path="/profile"
                    element={
                        user ? (
                            <Profile
                                user={user}
                                onLogout={handleLogout}
                                onTokenRefresh={handleAuthSuccess}
                                onUserUpdate={handleUserUpdate}
                            />
                        ) : (
                            <Navigate to="/login" />
                        )
                    }
                />
            </Routes>
        </>
    );
}

function readInitialUser() {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (!storedUser || !token) return null;

    try {
        const decoded = jwtDecode(token);
        if (decoded.exp && decoded.exp < Date.now() / 1000) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            return null;
        }
        return JSON.parse(storedUser);
    } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return null;
    }
}

export default function App() {
    const [user, setUser] = useState(readInitialUser);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
        toast.success("Signed out");
    };

    return (
        <div className="min-h-screen">
            <Toaster
                position="bottom-right"
                toastOptions={{
                    className: "text-xs font-medium select-none",
                    style: {
                        background: "rgba(10, 15, 28, 0.94)",
                        border: "1px solid rgba(255, 255, 255, 0.12)",
                        color: "#f8fafc",
                        padding: "10px 14px",
                        borderRadius: "12px",
                        backdropFilter: "blur(16px)",
                    },
                }}
            />
            <BrowserRouter>
                <AppContent user={user} setUser={setUser} handleLogout={handleLogout} />
            </BrowserRouter>
        </div>
    );
}
