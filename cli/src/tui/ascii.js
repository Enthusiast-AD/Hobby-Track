import chalk from "chalk";

const DIGITS = {
    "0": ["█████", "█   █", "█   █", "█   █", "█████"],
    "1": ["  ██ ", " ███ ", "  ██ ", "  ██ ", "█████"],
    "2": ["█████", "    █", "█████", "█    ", "█████"],
    "3": ["█████", "    █", "█████", "    █", "█████"],
    "4": ["█   █", "█   █", "█████", "    █", "    █"],
    "5": ["█████", "█    ", "█████", "    █", "█████"],
    "6": ["█████", "█    ", "█████", "█   █", "█████"],
    "7": ["█████", "    █", "   █ ", "  █  ", "  █  "],
    "8": ["█████", "█   █", "█████", "█   █", "█████"],
    "9": ["█████", "█   █", "█████", "    █", "█████"],
    ":": ["     ", "  █  ", "     ", "  █  ", "     "],
};

export function renderBigTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = String(Math.floor(safe / 60)).padStart(2, "0");
    const secs = String(safe % 60).padStart(2, "0");
    const text = `${mins}:${secs}`;

    const rows = ["", "", "", "", ""];
    for (const ch of text) {
        const glyph = DIGITS[ch] || DIGITS["0"];
        for (let r = 0; r < 5; r++) {
            rows[r] += glyph[r] + "  ";
        }
    }
    return rows.map((r) => r.trimEnd());
}

export function renderProgressBar(ratio, width = 32) {
    const clamped = Math.max(0, Math.min(1, ratio));
    const filled = Math.round(clamped * width);
    const empty = Math.max(0, width - filled);
    return (
        chalk.hex("#3b82f6")("█".repeat(filled)) +
        chalk.hex("#1e293b")("░".repeat(empty))
    );
}

function getLevelColor(count) {
    if (count <= 0) return chalk.hex("#1e293b")("▪");
    if (count === 1) return chalk.hex("#1e3a8a")("■");
    if (count <= 3) return chalk.hex("#1d4ed8")("■");
    if (count <= 5) return chalk.hex("#3b82f6")("■");
    return chalk.hex("#93c5fd")("■");
}

export function renderContributionGraph(stats = [], weeks = 18) {
    const countsByDate = new Map(stats.map((s) => [s._id, s.count]));
    const today = new Date();
    const todayUtc = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
    );

    const endSundayOffset = todayUtc.getUTCDay();
    const totalDays = (weeks - 1) * 7 + endSundayOffset + 1;
    const startUtc = new Date(todayUtc.getTime() - (totalDays - 1) * 86400000);

    const columns = [];
    let currentCol = [];
    for (let i = 0; i < totalDays; i++) {
        const d = new Date(startUtc.getTime() + i * 86400000);
        const key = d.toISOString().slice(0, 10);
        currentCol.push({ date: key, count: countsByDate.get(key) || 0, dateObj: d });
        if (currentCol.length === 7) {
            columns.push(currentCol);
            currentCol = [];
        }
    }
    if (currentCol.length > 0) {
        columns.push(currentCol);
    }

    // Month header aligned to week columns (2 chars per column)
    let monthHeader = "    ";
    let lastMonth = -1;
    for (let c = 0; c < columns.length; c++) {
        const firstDay = columns[c][0].dateObj;
        const m = firstDay.getUTCMonth();
        if (m !== lastMonth) {
            const label = firstDay.toLocaleString("en-US", {
                month: "short",
                timeZone: "UTC",
            });
            monthHeader += chalk.hex("#64748b")(label.slice(0, 2));
            lastMonth = m;
        } else {
            monthHeader += "  ";
        }
    }

    const dayLabels = ["   ", "Mon", "   ", "Wed", "   ", "Fri", "   "];
    const rows = [monthHeader];

    for (let r = 0; r < 7; r++) {
        let rowStr = chalk.hex("#64748b")(dayLabels[r]) + " ";
        for (let c = 0; c < columns.length; c++) {
            const cell = columns[c][r];
            rowStr += cell ? getLevelColor(cell.count) + " " : "  ";
        }
        rows.push(rowStr);
    }

    const legend =
        "    " +
        chalk.hex("#64748b")("Less ") +
        chalk.hex("#1e293b")("▪ ") +
        chalk.hex("#1e3a8a")("■ ") +
        chalk.hex("#1d4ed8")("■ ") +
        chalk.hex("#3b82f6")("■ ") +
        chalk.hex("#93c5fd")("■ ") +
        chalk.hex("#64748b")("More");

    rows.push(legend);
    return rows;
}
