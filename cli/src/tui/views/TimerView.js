import { api } from "../../api.js";
import { renderBigTime, renderProgressBar } from "../ascii.js";
import { drawBox, palette } from "../screen.js";

export function createTimerState(habit, minutes = 25) {
    const initialSeconds = Math.max(60, Math.round(minutes) * 60);
    return {
        habit,
        initialSeconds,
        remainingSeconds: initialSeconds,
        running: false,
        completed: false,
        targetEndMs: null,
        status: "Ready to focus",
        intervalId: null,
    };
}

export function stopTimerInterval(state) {
    if (state.intervalId) {
        clearInterval(state.intervalId);
        state.intervalId = null;
    }
}

export function renderTimerView(state, { cols, rows }) {
    const boxWidth = Math.min(64, Math.max(46, cols - 4));
    const innerWidth = boxWidth - 4;
    const bigDigits = renderBigTime(state.remainingSeconds);

    const progress =
        state.initialSeconds > 0
            ? (state.initialSeconds - state.remainingSeconds) / state.initialSeconds
            : 0;

    const presets = [15, 25, 45, 60]
        .map((m) =>
            Math.round(state.initialSeconds / 60) === m
                ? palette.cobalt.bold(`[${m}m]`)
                : palette.muted(` ${m}m `)
        )
        .join("  ");

    const lines = [
        "",
        "  " + palette.muted("FOCUS TARGET"),
        "  " + palette.white.bold(state.habit?.title || "Focus Session"),
        "",
    ];

    const digitWidth = bigDigits[0]?.length || 30;
    const leftPad = " ".repeat(Math.max(2, Math.floor((innerWidth - digitWidth) / 2)));
    for (const row of bigDigits) {
        lines.push(leftPad + (state.running ? palette.ice.bold(row) : palette.white(row)));
    }

    lines.push("");
    lines.push(
        "  " +
            renderProgressBar(progress, Math.max(16, innerWidth - 10)) +
            "  " +
            palette.ice(`${Math.round(progress * 100)}%`)
    );
    lines.push("");
    lines.push("  " + presets + palette.muted("   (+ / - 5m)"));
    lines.push("");
    lines.push(
        "  " +
            (state.running
                ? palette.emerald("● " + state.status)
                : state.completed
                ? palette.emerald.bold("✓ " + state.status)
                : palette.ice("○ " + state.status))
    );
    lines.push("");

    const box = drawBox({
        title: "Focus Timer",
        rightTitle: `${Math.round(state.initialSeconds / 60)}m session`,
        lines,
        width: boxWidth,
        focused: state.running,
    });

    const footer =
        "  " +
        palette.muted("[Space] Start/Pause  [1-4] Presets  [+/-] 5m  [l] Log Now  [r] Reset  [Esc] Back");

    const topPad = Math.max(1, Math.floor((rows - box.length - 3) / 2));
    const margin = " ".repeat(Math.max(0, Math.floor((cols - boxWidth) / 2)));

    const frame = [];
    for (let i = 0; i < topPad; i++) frame.push("");
    for (const line of box) frame.push(margin + line);
    frame.push("");
    frame.push(margin + footer);
    return frame;
}

export async function completeAndLogTimer(state, elapsedMinutes, render) {
    stopTimerInterval(state);
    state.running = false;
    state.targetEndMs = null;
    state.completed = true;
    state.status = "Logging focus session...";
    render();

    const mins = Math.max(1, Math.round(elapsedMinutes));
    try {
        await api.logActivity({
            habitId: state.habit._id,
            duration: mins,
            note: `CLI Focus Session (${mins}m)`,
        });
        process.stdout.write("\x07");
        state.status = `Logged ${mins}m focus session.`;
    } catch (err) {
        state.status = err.message || "Failed to log session.";
    }
    render();
}

export async function handleTimerKey(state, key, { onBack, render }) {
    const ch = key.name === "char" ? key.char : "";

    if (key.name === "escape" || ch === "q") {
        stopTimerInterval(state);
        onBack(state.completed);
        return;
    }

    if (key.name === "space") {
        if (state.running) {
            stopTimerInterval(state);
            state.remainingSeconds = Math.max(
                0,
                Math.ceil((state.targetEndMs - Date.now()) / 1000)
            );
            state.running = false;
            state.targetEndMs = null;
            state.status = "Paused";
            render();
        } else {
            if (state.remainingSeconds <= 0) {
                state.remainingSeconds = state.initialSeconds;
            }
            state.completed = false;
            state.running = true;
            state.targetEndMs = Date.now() + state.remainingSeconds * 1000;
            state.status = "Focusing...";
            stopTimerInterval(state);
            state.intervalId = setInterval(async () => {
                const rem = Math.max(0, Math.ceil((state.targetEndMs - Date.now()) / 1000));
                state.remainingSeconds = rem;
                if (rem <= 0) {
                    await completeAndLogTimer(state, state.initialSeconds / 60, render);
                } else {
                    render();
                }
            }, 250);
            render();
        }
        return;
    }

    if (ch === "r") {
        stopTimerInterval(state);
        state.running = false;
        state.completed = false;
        state.targetEndMs = null;
        state.remainingSeconds = state.initialSeconds;
        state.status = "Reset";
        render();
        return;
    }

    if (ch === "l") {
        const elapsed = Math.max(
            1,
            Math.round((state.initialSeconds - state.remainingSeconds) / 60)
        );
        await completeAndLogTimer(state, elapsed, render);
        return;
    }

    if (!state.running) {
        const presetMap = { "1": 15, "2": 25, "3": 45, "4": 60 };
        if (presetMap[ch]) {
            state.initialSeconds = presetMap[ch] * 60;
            state.remainingSeconds = state.initialSeconds;
            state.completed = false;
            state.status = `Preset set to ${presetMap[ch]}m`;
            render();
            return;
        }
        if (ch === "+" || ch === "=") {
            state.initialSeconds = Math.min(180 * 60, state.initialSeconds + 300);
            state.remainingSeconds = state.initialSeconds;
            render();
            return;
        }
        if (ch === "-") {
            state.initialSeconds = Math.max(60, state.initialSeconds - 300);
            state.remainingSeconds = state.initialSeconds;
            render();
        }
    }
}
