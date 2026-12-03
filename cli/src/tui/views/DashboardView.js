import { api } from "../../api.js";
import { getConfig } from "../../config.js";
import { renderContributionGraph, renderProgressBar } from "../ascii.js";
import {
    drawBox,
    joinColumns,
    padRight,
    palette,
    truncateVisible,
} from "../screen.js";

export function createDashboardState() {
    return {
        habits: [],
        statsData: null,
        selectedIndex: 0,
        showArchived: false,
        loading: true,
        modal: null, // null | { type: "commit"|"create"|"delete", ... }
        toast: "",
    };
}

export async function refreshDashboardData(state, user) {
    state.loading = true;
    try {
        const [habits, statsRes] = await Promise.all([
            api.getHabits({ archived: state.showArchived }),
            user?._id ? api.getStats(user._id) : Promise.resolve(null),
        ]);
        state.habits = Array.isArray(habits) ? habits : [];
        state.statsData = statsRes || null;
        if (state.selectedIndex >= state.habits.length) {
            state.selectedIndex = Math.max(0, state.habits.length - 1);
        }
    } finally {
        state.loading = false;
    }
}

export function renderDashboardView(state, { user, cols, rows }) {
    const config = getConfig();
    const dailyHabits = state.habits.filter((h) => h.type === "daily");
    const doneCount = dailyHabits.filter((h) => h.completedToday).length;
    const streaks = state.statsData?.streaks || { current: 0, max: 0 };
    const totalCommits = state.statsData?.totalContributions || 0;
    const activeDays = state.statsData?.activeDays || 0;

    const headerLeft =
        palette.cobalt.bold("◈ COMMIT") +
        palette.muted("  ·  ") +
        palette.white(`@${user?.username || user?.fullName || "dev"}`) +
        palette.muted(`  ·  ${config.apiUrl}`);
    const headerRight =
        palette.ice(`Today ${doneCount}/${dailyHabits.length}`) +
        palette.muted("  ·  ") +
        palette.white(`Streak ${streaks.current}d`);

    const headerBar =
        padRight(headerLeft, Math.max(10, cols - 30)) + headerRight;

    const bodyHeight = Math.max(14, rows - 5);
    const useSplit = cols >= 92;

    // Build Left Pane: Habits List
    const leftWidth = useSplit ? Math.min(46, Math.floor(cols * 0.43)) : cols - 2;
    const leftInner = leftWidth - 4;
    const listLines = [];

    if (state.loading && state.habits.length === 0) {
        listLines.push("");
        listLines.push("  " + palette.muted("Loading habits..."));
    } else if (state.habits.length === 0) {
        listLines.push("");
        listLines.push(
            "  " +
                palette.muted(
                    state.showArchived
                        ? "No archived habits."
                        : "No active habits yet."
                )
        );
        listLines.push("  " + palette.ice("Press [n] to create your first habit."));
    } else {
        const visibleRows = Math.max(5, bodyHeight - 4);
        let start = 0;
        if (state.selectedIndex >= visibleRows) {
            start = state.selectedIndex - visibleRows + 1;
        }
        const slice = state.habits.slice(start, start + visibleRows);

        slice.forEach((habit, idx) => {
            const realIndex = start + idx;
            const isSelected = realIndex === state.selectedIndex;
            const pointer = isSelected ? palette.cobalt("▸ ") : "  ";
            const statusDot = habit.completedToday
                ? palette.emerald("●")
                : palette.muted("○");
            const streakStr =
                habit.type === "daily"
                    ? `${habit.currentStreak || 0}d`
                    : habit.completedToday
                    ? "done"
                    : "todo";
            const cat = (habit.category || "General").slice(0, 8);
            const titleMax = Math.max(10, leftInner - 18);
            const titleText = truncateVisible(habit.title || "Untitled", titleMax);
            const lineLeft = `${pointer}${statusDot} ${
                isSelected ? palette.white.bold(titleText) : palette.silver(titleText)
            }`;
            const metaRight = palette.muted(`${cat} `) + palette.ice(streakStr);
            const gap = Math.max(
                1,
                leftInner -
                    (2 + 2 + titleText.length) -
                    (cat.length + 1 + streakStr.length)
            );
            listLines.push(lineLeft + " ".repeat(gap) + metaRight);
        });
    }

    const leftBox = drawBox({
        title: state.showArchived ? "Archived Habits" : "Habits",
        rightTitle: `[Tab] ${state.showArchived ? "Active" : "Archive"}`,
        lines: listLines,
        width: leftWidth,
        height: useSplit ? bodyHeight : Math.min(12, Math.max(7, listLines.length + 3)),
        focused: !state.modal,
    });

    // Build Right Pane: Selected Habit + Cobalt Contribution Graph
    const rightWidth = useSplit ? cols - leftWidth - 1 : cols - 2;
    const selected = state.habits[state.selectedIndex];
    const rightLines = [];

    if (selected) {
        const statusText = selected.completedToday
            ? palette.emerald.bold("Committed today")
            : palette.ice("Open today");
        rightLines.push(
            "  " +
                palette.white.bold(truncateVisible(selected.title, rightWidth - 12)) +
                "  " +
                statusText
        );
        rightLines.push(
            "  " +
                palette.muted(
                    `${selected.type === "daily" ? "Daily" : "Task"} · ${
                        selected.category || "General"
                    } · Streak ${selected.currentStreak || 0}d (Best ${
                        selected.maxStreak || 0
                    }d) · ${selected.focusHours || 0}h focus`
                )
        );
    } else {
        rightLines.push("  " + palette.white.bold("Overview"));
        rightLines.push("  " + palette.muted("Select or create a habit to start committing."));
    }

    rightLines.push("");
    const weeksFit = Math.max(10, Math.min(22, Math.floor((rightWidth - 10) / 2)));
    const graphLines = renderContributionGraph(state.statsData?.stats || [], weeksFit);
    for (const gl of graphLines) {
        rightLines.push("  " + gl);
    }

    rightLines.push("");
    const completionPct =
        dailyHabits.length > 0 ? doneCount / dailyHabits.length : 0;
    rightLines.push(
        "  " +
            palette.muted("Today ") +
            renderProgressBar(completionPct, Math.min(20, Math.max(10, rightWidth - 36))) +
            " " +
            palette.white(`${Math.round(completionPct * 100)}%`)
    );
    rightLines.push(
        "  " +
            palette.muted("Total ") +
            palette.white.bold(String(totalCommits)) +
            palette.muted(" commits   ") +
            palette.muted("Active ") +
            palette.white.bold(String(activeDays)) +
            palette.muted(" days   ") +
            palette.muted("Best ") +
            palette.white.bold(`${streaks.max}d`)
    );

    const rightBox = drawBox({
        title: "Consistency Graph",
        rightTitle: "Cobalt Matrix",
        lines: rightLines,
        width: rightWidth,
        height: useSplit ? bodyHeight : Math.max(12, bodyHeight - leftBox.length),
        focused: false,
    });

    const mainSection = useSplit
        ? joinColumns(leftBox, rightBox, 1)
        : [...leftBox, ...rightBox];

    // Modal overlay if active
    const frame = [headerBar, palette.border("─".repeat(cols)), ...mainSection];

    if (state.modal) {
        const modalLines = renderModalOverlay(state.modal, Math.min(58, cols - 6));
        const startRow = Math.max(3, Math.floor((frame.length - modalLines.length) / 2));
        const leftPad = " ".repeat(
            Math.max(0, Math.floor((cols - Math.min(58, cols - 6)) / 2))
        );
        modalLines.forEach((mLine, idx) => {
            if (startRow + idx < frame.length) {
                frame[startRow + idx] = leftPad + mLine;
            }
        });
    }

    const statusLine = state.toast
        ? "  " + palette.ice(state.toast)
        : "  " +
          palette.muted(
              "[↑↓/jk] Select  [c] Commit  [u] Undo  [t] Timer  [n] New  [w] Wrapped  [a] Archive  [d] Del  [q] Quit"
          );

    while (frame.length < rows - 1) frame.push("");
    frame[rows - 1] = statusLine;
    return frame;
}

function renderModalOverlay(modal, width) {
    const lines = [""];
    if (modal.type === "commit") {
        lines.push("  " + palette.white.bold("Commit: " + modal.habit.title));
        lines.push("  " + palette.muted("Optional reflection note (leave empty to log immediately):"));
        lines.push("");
        lines.push("  " + palette.cobalt("▸ ") + palette.white(modal.note) + palette.cobalt("█"));
        lines.push("");
        lines.push("  " + palette.muted("[Enter] Log commit   [Esc] Cancel"));
    } else if (modal.type === "create") {
        const f = modal.fieldIndex;
        lines.push("  " + palette.white.bold("Create New Habit"));
        lines.push("");
        lines.push(
            (f === 0 ? palette.cobalt("▸ ") : "  ") +
                palette.ice("Title:    ") +
                palette.white(modal.title) +
                (f === 0 ? palette.cobalt("█") : "")
        );
        lines.push(
            (f === 1 ? palette.cobalt("▸ ") : "  ") +
                palette.ice("Type:     ") +
                (modal.habitType === "daily"
                    ? palette.white.bold("[Daily]") + palette.muted("  Task")
                    : palette.muted("Daily  ") + palette.white.bold("[Task]"))
        );
        lines.push(
            (f === 2 ? palette.cobalt("▸ ") : "  ") +
                palette.ice("Category: ") +
                palette.white(modal.category || "General") +
                (f === 2 ? palette.cobalt("█") : "")
        );
        lines.push("");
        lines.push("  " + palette.muted("[Tab/↑↓] Field   [Space] Toggle Type   [Enter] Save   [Esc] Cancel"));
    } else if (modal.type === "delete") {
        lines.push("  " + palette.danger.bold("Delete habit permanently?"));
        lines.push("  " + palette.white(modal.habit.title));
        lines.push("");
        lines.push("  " + palette.muted("Press [y] to confirm or [n]/[Esc] to cancel."));
    }
    lines.push("");

    return drawBox({
        title:
            modal.type === "commit"
                ? "Check In"
                : modal.type === "create"
                ? "New Habit"
                : "Confirm Delete",
        lines,
        width,
        focused: true,
    });
}

export async function handleDashboardKey(
    state,
    key,
    { user, onStartTimer, onOpenWrapped, onLogout, onQuit, render }
) {
    if (state.modal) {
        await handleModalKey(state, key, { user, render });
        return;
    }

    const ch = key.name === "char" ? key.char : "";

    if (ch === "q" || key.name === "escape") {
        onQuit();
        return;
    }

    if (key.name === "up" || ch === "k") {
        if (state.habits.length > 0) {
            state.selectedIndex =
                (state.selectedIndex - 1 + state.habits.length) % state.habits.length;
            state.toast = "";
            render();
        }
        return;
    }

    if (key.name === "down" || ch === "j") {
        if (state.habits.length > 0) {
            state.selectedIndex = (state.selectedIndex + 1) % state.habits.length;
            state.toast = "";
            render();
        }
        return;
    }

    if (key.name === "tab") {
        state.showArchived = !state.showArchived;
        state.selectedIndex = 0;
        state.toast = "Refreshing...";
        render();
        try {
            await refreshDashboardData(state, user);
            state.toast = state.showArchived ? "Showing archived habits" : "Showing active habits";
        } catch (err) {
            state.toast = err.message;
        }
        render();
        return;
    }

    if (ch === "r") {
        state.toast = "Syncing...";
        render();
        try {
            await refreshDashboardData(state, user);
            state.toast = "Synced with server";
        } catch (err) {
            state.toast = err.message;
        }
        render();
        return;
    }

    if (ch === "n") {
        state.modal = {
            type: "create",
            fieldIndex: 0,
            title: "",
            habitType: "daily",
            category: "General",
        };
        render();
        return;
    }

    if (ch === "w") {
        onOpenWrapped();
        return;
    }

    if (ch === "L") {
        onLogout();
        return;
    }

    const selected = state.habits[state.selectedIndex];
    if (!selected) return;

    if ((ch === "c" || key.name === "enter") && !state.showArchived) {
        if (selected.completedToday) {
            state.toast = "Already committed today. Press [u] to undo.";
            render();
            return;
        }
        state.modal = { type: "commit", habit: selected, note: "" };
        render();
        return;
    }

    if (ch === "u" && !state.showArchived) {
        if (!selected.completedToday) {
            state.toast = "Habit is not committed today.";
            render();
            return;
        }
        state.toast = "Undoing today's commit...";
        render();
        try {
            await api.undoToday(selected._id);
            await refreshDashboardData(state, user);
            state.toast = `Undid check-in for ${selected.title}`;
        } catch (err) {
            state.toast = err.message;
        }
        render();
        return;
    }

    if (ch === "t" && !state.showArchived) {
        onStartTimer(selected);
        return;
    }

    if (ch === "a") {
        state.toast = state.showArchived ? "Unarchiving..." : "Archiving...";
        render();
        try {
            await api.toggleArchiveHabit(selected._id);
            await refreshDashboardData(state, user);
            state.toast = state.showArchived ? "Habit restored" : "Habit archived";
        } catch (err) {
            state.toast = err.message;
        }
        render();
        return;
    }

    if (ch === "d") {
        state.modal = { type: "delete", habit: selected };
        render();
    }
}

async function handleModalKey(state, key, { user, render }) {
    const modal = state.modal;

    if (key.name === "escape") {
        state.modal = null;
        render();
        return;
    }

    if (modal.type === "commit") {
        if (key.name === "enter") {
            const habit = modal.habit;
            const note = modal.note.trim();
            state.modal = null;
            state.toast = "Logging commit...";
            render();
            try {
                await api.logActivity({ habitId: habit._id, note });
                await refreshDashboardData(state, user);
                state.toast = `Committed: ${habit.title}`;
            } catch (err) {
                state.toast = err.message;
            }
            render();
            return;
        }
        if (key.name === "backspace") {
            modal.note = modal.note.slice(0, -1);
            render();
            return;
        }
        if (key.name === "char" && key.char) {
            modal.note += key.char;
            render();
        } else if (key.name === "space") {
            modal.note += " ";
            render();
        }
        return;
    }

    if (modal.type === "create") {
        if (key.name === "tab" || key.name === "down") {
            modal.fieldIndex = (modal.fieldIndex + 1) % 3;
            render();
            return;
        }
        if (key.name === "up") {
            modal.fieldIndex = (modal.fieldIndex + 2) % 3;
            render();
            return;
        }
        if (modal.fieldIndex === 1 && (key.name === "space" || key.name === "left" || key.name === "right")) {
            modal.habitType = modal.habitType === "daily" ? "todo" : "daily";
            render();
            return;
        }
        if (key.name === "backspace") {
            if (modal.fieldIndex === 0) modal.title = modal.title.slice(0, -1);
            else if (modal.fieldIndex === 2) modal.category = modal.category.slice(0, -1);
            render();
            return;
        }
        if (key.name === "enter") {
            if (!modal.title.trim()) {
                state.toast = "Title is required.";
                render();
                return;
            }
            const payload = {
                title: modal.title.trim(),
                type: modal.habitType,
                category: modal.category.trim() || "General",
                description: modal.habitType === "daily" ? "Repeat every day" : "One-time task",
            };
            state.modal = null;
            state.toast = "Creating habit...";
            render();
            try {
                await api.createHabit(payload);
                await refreshDashboardData(state, user);
                state.toast = `Created: ${payload.title}`;
            } catch (err) {
                state.toast = err.message;
            }
            render();
            return;
        }
        const text = key.name === "space" ? " " : key.name === "char" ? key.char : "";
        if (text) {
            if (modal.fieldIndex === 0) modal.title += text;
            else if (modal.fieldIndex === 2) modal.category += text;
            render();
        }
        return;
    }

    if (modal.type === "delete") {
        const ch = key.name === "char" ? key.char.toLowerCase() : "";
        if (ch === "n") {
            state.modal = null;
            render();
            return;
        }
        if (ch === "y" || key.name === "enter") {
            const habit = modal.habit;
            state.modal = null;
            state.toast = "Deleting habit...";
            render();
            try {
                await api.deleteHabit(habit._id);
                await refreshDashboardData(state, user);
                state.toast = `Deleted ${habit.title}`;
            } catch (err) {
                state.toast = err.message;
            }
            render();
        }
    }
}
