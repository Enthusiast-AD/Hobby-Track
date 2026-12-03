import chalk from "chalk";

export const palette = {
    cobalt: chalk.hex("#3b82f6"),
    ice: chalk.hex("#93c5fd"),
    deepBlue: chalk.hex("#1d4ed8"),
    white: chalk.hex("#f8fafc"),
    silver: chalk.hex("#cbd5e1"),
    muted: chalk.hex("#64748b"),
    border: chalk.hex("#334155"),
    borderFocus: chalk.hex("#3b82f6"),
    emerald: chalk.hex("#34d399"),
    amber: chalk.hex("#fbbf24"),
    danger: chalk.hex("#f87171"),
    bgBar: chalk.bgHex("#0b1220"),
};

const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

export function stripAnsi(str = "") {
    return String(str).replace(ANSI_REGEX, "");
}

export function visibleLength(str = "") {
    return stripAnsi(str).length;
}

export function truncateVisible(str = "", maxWidth = 80) {
    if (maxWidth <= 0) return "";
    const plain = stripAnsi(str);
    if (plain.length <= maxWidth) return str;
    if (maxWidth <= 1) return plain.slice(0, maxWidth);
    return plain.slice(0, maxWidth - 1) + "…";
}

export function padRight(str = "", width = 0) {
    const len = visibleLength(str);
    if (len >= width) return str;
    return str + " ".repeat(width - len);
}

export function padLeft(str = "", width = 0) {
    const len = visibleLength(str);
    if (len >= width) return str;
    return " ".repeat(width - len) + str;
}

export function drawBox({
    title = "",
    rightTitle = "",
    lines = [],
    width = 60,
    height = null,
    focused = false,
}) {
    const innerWidth = Math.max(4, width - 2);
    const border = focused ? palette.borderFocus : palette.border;

    const cleanTitle = title ? ` ${title} ` : "";
    const cleanRight = rightTitle ? ` ${rightTitle} ` : "";
    const titleLen = visibleLength(cleanTitle);
    const rightLen = visibleLength(cleanRight);

    const topExact = (() => {
        const prefix = border("╭");
        const suffix = border("╮");
        const content =
            (cleanTitle ? border("─") + palette.ice.bold(cleanTitle) : border("─")) +
            border("─".repeat(Math.max(0, innerWidth - 1 - titleLen - rightLen))) +
            (cleanRight ? palette.muted(cleanRight) : "");
        const missing = innerWidth - visibleLength(content);
        return prefix + content + (missing > 0 ? border("─".repeat(missing)) : "") + suffix;
    })();

    const bodyHeight = height !== null ? Math.max(1, height - 2) : lines.length;
    const out = [topExact];

    for (let i = 0; i < bodyHeight; i++) {
        const rawLine = i < lines.length ? lines[i] : "";
        const fitted =
            visibleLength(rawLine) > innerWidth
                ? truncateVisible(rawLine, innerWidth)
                : rawLine;
        out.push(border("│") + padRight(fitted, innerWidth) + border("│"));
    }

    out.push(border("╰" + "─".repeat(innerWidth) + "╯"));
    return out;
}

export function joinColumns(leftLines, rightLines, gap = 1) {
    const maxRows = Math.max(leftLines.length, rightLines.length);
    const leftWidth = leftLines.reduce((m, l) => Math.max(m, visibleLength(l)), 0);
    const spacer = " ".repeat(gap);
    const merged = [];

    for (let i = 0; i < maxRows; i++) {
        const l = i < leftLines.length ? padRight(leftLines[i], leftWidth) : " ".repeat(leftWidth);
        const r = i < rightLines.length ? rightLines[i] : "";
        merged.push(l + spacer + r);
    }
    return merged;
}

export function enterAltScreen() {
    process.stdout.write("\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H");
}

export function exitAltScreen() {
    process.stdout.write("\x1b[?25h\x1b[?1049l");
}

export function renderFrame(lines, rows) {
    const maxRows = rows || process.stdout.rows || 24;
    const cols = process.stdout.columns || 80;
    const padded = [];

    for (let i = 0; i < maxRows; i++) {
        const line = i < lines.length ? lines[i] : "";
        const clipped = visibleLength(line) > cols ? truncateVisible(line, cols) : line;
        padded.push(clipped + "\x1b[K");
    }

    process.stdout.write("\x1b[H" + padded.join("\n"));
}

export function parseKey(chunk) {
    const str = chunk.toString("utf8");

    if (str === "\x03") return { name: "ctrl-c", raw: str };
    if (str === "\r" || str === "\n") return { name: "enter", raw: str };
    if (str === "\t") return { name: "tab", raw: str };
    if (str === "\x7f" || str === "\b") return { name: "backspace", raw: str };
    if (str === "\x1b") return { name: "escape", raw: str };
    if (str === " ") return { name: "space", raw: str };
    if (str === "\x1b[A" || str === "\x1bOA") return { name: "up", raw: str };
    if (str === "\x1b[B" || str === "\x1bOB") return { name: "down", raw: str };
    if (str === "\x1b[C" || str === "\x1bOC") return { name: "right", raw: str };
    if (str === "\x1b[D" || str === "\x1bOD") return { name: "left", raw: str };

    if (str.length >= 1 && !str.startsWith("\x1b")) {
        return { name: "char", char: str, raw: str };
    }

    return { name: "unknown", raw: str };
}
