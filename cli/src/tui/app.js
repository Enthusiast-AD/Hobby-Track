import { api } from "../api.js";
import { clearAuth, getConfig } from "../config.js";
import {
    enterAltScreen,
    exitAltScreen,
    parseKey,
    renderFrame,
} from "./screen.js";
import { createAuthState, handleAuthKey, renderAuthView } from "./views/AuthView.js";
import {
    createDashboardState,
    handleDashboardKey,
    refreshDashboardData,
    renderDashboardView,
} from "./views/DashboardView.js";
import {
    createTimerState,
    handleTimerKey,
    renderTimerView,
    stopTimerInterval,
} from "./views/TimerView.js";
import {
    createWrappedState,
    handleWrappedKey,
    loadWrappedData,
    renderWrappedView,
} from "./views/WrappedView.js";

export async function runTui({ initialView = "dashboard", timerHabit = null, timerMinutes = 25 } = {}) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
        console.error("Interactive TUI requires a TTY terminal. Use `commit --help` for non-interactive commands.");
        process.exit(1);
    }

    let view = initialView;
    let user = getConfig().user;
    let authState = createAuthState();
    let dashboardState = createDashboardState();
    let timerState = timerHabit ? createTimerState(timerHabit, timerMinutes) : null;
    let wrappedState = createWrappedState();

    const render = () => {
        const cols = process.stdout.columns || 100;
        const rows = process.stdout.rows || 28;
        let frame;
        if (view === "auth") {
            frame = renderAuthView(authState, { cols, rows });
        } else if (view === "timer" && timerState) {
            frame = renderTimerView(timerState, { cols, rows });
        } else if (view === "wrapped") {
            frame = renderWrappedView(wrappedState, { cols, rows });
        } else {
            frame = renderDashboardView(dashboardState, { user, cols, rows });
        }
        renderFrame(frame, rows);
    };

    const cleanup = () => {
        if (timerState) stopTimerInterval(timerState);
        if (process.stdin.isTTY) {
            try {
                process.stdin.setRawMode(false);
            } catch {
                // ignore
            }
        }
        process.stdin.pause();
        exitAltScreen();
    };

    enterAltScreen();
    process.stdin.setRawMode(true);
    process.stdin.resume();

    const onResize = () => render();
    process.stdout.on("resize", onResize);

    const quit = () => {
        process.stdout.off("resize", onResize);
        cleanup();
        process.exit(0);
    };

    // Initial session verification
    const cfg = getConfig();
    if (!cfg.token) {
        view = "auth";
        render();
    } else {
        render();
        try {
            user = await api.getMe();
            if (view === "dashboard") {
                await refreshDashboardData(dashboardState, user);
            } else if (view === "wrapped") {
                await loadWrappedData(wrappedState);
            }
            render();
        } catch (err) {
            if (err.status === 401) {
                clearAuth();
                authState = createAuthState();
                authState.error = "Session expired. Please sign in again.";
                view = "auth";
            } else {
                dashboardState.toast = err.message || "Unable to sync with server";
                dashboardState.loading = false;
            }
            render();
        }
    }

    process.stdin.on("data", async (chunk) => {
        const key = parseKey(chunk);
        if (key.name === "ctrl-c") {
            quit();
            return;
        }

        if (view === "auth") {
            await handleAuthKey(authState, key, {
                onQuit: quit,
                render,
                onSuccess: async (loggedInUser) => {
                    user = loggedInUser;
                    dashboardState = createDashboardState();
                    view = "dashboard";
                    render();
                    try {
                        await refreshDashboardData(dashboardState, user);
                    } catch (err) {
                        dashboardState.toast = err.message;
                    }
                    render();
                },
            });
            return;
        }

        if (view === "timer" && timerState) {
            await handleTimerKey(timerState, key, {
                render,
                onBack: async (didLog) => {
                    timerState = null;
                    view = "dashboard";
                    if (didLog) {
                        dashboardState.toast = "Focus session logged";
                        try {
                            await refreshDashboardData(dashboardState, user);
                        } catch (err) {
                            dashboardState.toast = err.message;
                        }
                    }
                    render();
                },
            });
            return;
        }

        if (view === "wrapped") {
            await handleWrappedKey(wrappedState, key, {
                render,
                onBack: () => {
                    view = "dashboard";
                    render();
                },
            });
            return;
        }

        await handleDashboardKey(dashboardState, key, {
            user,
            render,
            onQuit: quit,
            onLogout: () => {
                clearAuth();
                user = null;
                authState = createAuthState();
                view = "auth";
                render();
            },
            onStartTimer: (habit) => {
                timerState = createTimerState(habit, 25);
                view = "timer";
                render();
            },
            onOpenWrapped: async () => {
                wrappedState = createWrappedState();
                view = "wrapped";
                render();
                await loadWrappedData(wrappedState);
                render();
            },
        });
    });
}
