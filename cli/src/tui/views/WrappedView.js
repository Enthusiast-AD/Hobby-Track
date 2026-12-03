import { api } from "../../api.js";
import { renderProgressBar } from "../ascii.js";
import { drawBox, padRight, palette, truncateVisible } from "../screen.js";

export function createWrappedState() {
    const now = new Date();
    return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        data: null,
        loading: true,
        error: "",
    };
}

export async function loadWrappedData(state) {
    state.loading = true;
    state.error = "";
    try {
        state.data = await api.getWrapped(state.year, state.month);
    } catch (err) {
        state.error = err.message || "Failed to load Monthly Wrapped.";
    } finally {
        state.loading = false;
    }
}

export function renderWrappedView(state, { cols, rows }) {
    const boxWidth = Math.min(76, Math.max(50, cols - 4));
    const innerWidth = boxWidth - 4;
    const monthLabel = new Date(Date.UTC(state.year, state.month - 1, 1)).toLocaleString(
        "en-US",
        { month: "long", year: "numeric", timeZone: "UTC" }
    );

    const lines = [""];

    if (state.loading) {
        lines.push("  " + palette.muted(`Loading ${monthLabel} Wrapped...`));
    } else if (state.error) {
        lines.push("  " + palette.danger(state.error));
    } else if (!state.data?.hasData) {
        lines.push("  " + palette.white.bold(monthLabel));
        lines.push("");
        lines.push("  " + palette.muted("No activity logged for this month yet."));
    } else {
        const d = state.data;
        lines.push(
            "  " +
                palette.white.bold(`${d.month} ${d.year}`) +
                palette.muted("  ·  ") +
                palette.ice.bold(d.persona)
        );
        lines.push("  " + palette.muted(truncateVisible(d.personaDesc || "", innerWidth - 4)));
        lines.push("");

        lines.push(
            "  " +
                padRight(palette.muted("Commits: ") + palette.white.bold(String(d.total)), 22) +
                padRight(
                    palette.muted("Active Days: ") +
                        palette.white.bold(`${d.activeDays}/${d.totalDaysInMonth}`),
                    24
                ) +
                palette.muted("Focus: ") +
                palette.white.bold(`${d.totalFocusHours}h`)
        );
        lines.push(
            "  " +
                padRight(
                    palette.muted("Best Streak: ") + palette.white.bold(`${d.longestStreakInMonth}d`),
                    22
                ) +
                padRight(
                    palette.muted("Peak Hours: ") + palette.white.bold(d.productiveTime),
                    24
                ) +
                palette.muted("Rate: ") +
                palette.ice.bold(`${d.completionRate}%`)
        );

        lines.push("");
        lines.push("  " + palette.ice.bold("Top Habits"));
        const maxCount = Math.max(1, ...(d.topHabits || []).map((h) => h.count));
        (d.topHabits || []).slice(0, 4).forEach((h) => {
            const label = padRight(truncateVisible(h.title, 20), 21);
            const bar = renderProgressBar(h.count / maxCount, 18);
            lines.push("  " + palette.white(label) + " " + bar + " " + palette.muted(`${h.count}`));
        });

        lines.push("");
        // Compact daily activity strip for the month
        const activeSet = new Map((d.dailyCounts || []).map((x) => [Number(x.date.slice(8, 10)), x.count]));
        let strip = "  " + palette.muted("Days  ");
        for (let day = 1; day <= d.totalDaysInMonth; day++) {
            const c = activeSet.get(day) || 0;
            strip += c === 0 ? palette.muted("·") : c <= 2 ? palette.cobalt("▪") : palette.ice("█");
        }
        lines.push(strip);
    }

    lines.push("");

    const box = drawBox({
        title: "Monthly Wrapped",
        rightTitle: monthLabel,
        lines,
        width: boxWidth,
        focused: true,
    });

    const footer = "  " + palette.muted("[←/→] Switch Month   [r] Refresh   [Esc/q] Back to Dashboard");
    const topPad = Math.max(1, Math.floor((rows - box.length - 3) / 2));
    const margin = " ".repeat(Math.max(0, Math.floor((cols - boxWidth) / 2)));

    const frame = [];
    for (let i = 0; i < topPad; i++) frame.push("");
    for (const line of box) frame.push(margin + line);
    frame.push("");
    frame.push(margin + footer);
    return frame;
}

export async function handleWrappedKey(state, key, { onBack, render }) {
    const ch = key.name === "char" ? key.char : "";

    if (key.name === "escape" || ch === "q") {
        onBack();
        return;
    }

    if (key.name === "left" || ch === "h") {
        if (state.month === 1) {
            state.month = 12;
            state.year -= 1;
        } else {
            state.month -= 1;
        }
        render();
        await loadWrappedData(state);
        render();
        return;
    }

    if (key.name === "right" || ch === "l") {
        if (state.month === 12) {
            state.month = 1;
            state.year += 1;
        } else {
            state.month += 1;
        }
        render();
        await loadWrappedData(state);
        render();
        return;
    }

    if (ch === "r") {
        await loadWrappedData(state);
        render();
    }
}
