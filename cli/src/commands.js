import readline from "readline";
import chalk from "chalk";
import { api } from "./api.js";
import { clearAuth, getConfig, normalizeApiUrl, saveConfig } from "./config.js";
import { renderContributionGraph } from "./tui/ascii.js";
import { runTui } from "./tui/app.js";

function promptLine(question, { hidden = false } = {}) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
        });

        if (hidden && process.stdin.isTTY) {
            const onData = (char) => {
                const str = char.toString("utf8");
                if (str === "\n" || str === "\r" || str === "\u0004") {
                    process.stdin.off("data", onData);
                } else {
                    process.stdout.clearLine?.(0);
                    process.stdout.cursorTo?.(0);
                    process.stdout.write(question);
                }
            };
            process.stdin.on("data", onData);
        }

        rl.question(question, (answer) => {
            rl.close();
            if (hidden) process.stdout.write("\n");
            resolve(answer);
        });
    });
}

function requireTokenOrExit() {
    const cfg = getConfig();
    if (!cfg.token) {
        console.error(chalk.red("Not signed in. Run `commit login` or launch `commit`."));
        process.exit(1);
    }
    return cfg;
}

function findHabitByQuery(habits, query) {
    if (!query) return null;
    const trimmed = query.trim();
    if (/^\d+$/.test(trimmed)) {
        const idx = parseInt(trimmed, 10) - 1;
        if (idx >= 0 && idx < habits.length) return habits[idx];
    }
    const lower = trimmed.toLowerCase();
    return (
        habits.find((h) => h.title.toLowerCase() === lower) ||
        habits.find((h) => h.title.toLowerCase().includes(lower)) ||
        null
    );
}

export async function cmdLogin(options) {
    const current = getConfig();
    const apiUrl = normalizeApiUrl(options.api || current.apiUrl);

    if (options.token) {
        const user = await api.getMe(options.token.trim(), apiUrl);
        saveConfig({ apiUrl, token: options.token.trim(), user });
        console.log(chalk.hex("#3b82f6")(`Signed in as @${user.username || user.email}`));
        return;
    }

    const email = (await promptLine("Email: ")).trim();
    const password = await promptLine("Password: ", { hidden: true });
    if (!email || !password) {
        console.error(chalk.red("Email and password are required."));
        process.exit(1);
    }

    const data = await api.loginWithPassword(email, password, apiUrl);
    saveConfig({ apiUrl, token: data.token, user: data.user });
    console.log(chalk.hex("#3b82f6")(`Signed in as @${data.user.username || data.user.email}`));
}

export async function cmdLogout() {
    clearAuth();
    console.log(chalk.gray("Signed out of Commit CLI."));
}

export async function cmdWhoami() {
    const cfg = requireTokenOrExit();
    const user = await api.getMe();
    saveConfig({ user });
    console.log(`${chalk.bold(user.fullName)} (@${user.username || "unset"})`);
    console.log(chalk.gray(`Email: ${user.email}`));
    console.log(chalk.gray(`API:   ${cfg.apiUrl}`));
}

export async function cmdList(options) {
    const cfg = requireTokenOrExit();
    const habits = await api.getHabits({ archived: Boolean(options.archived) });

    if (!habits.length) {
        console.log(chalk.gray(options.archived ? "No archived habits." : "No active habits."));
        return;
    }

    habits.forEach((h, idx) => {
        const num = chalk.gray(String(idx + 1).padStart(2, " ") + ".");
        const dot = h.completedToday ? chalk.green("●") : chalk.gray("○");
        const streak = h.type === "daily" ? chalk.hex("#93c5fd")(`${h.currentStreak || 0}d`) : chalk.gray("todo");
        console.log(`${num} ${dot} ${chalk.bold(h.title)}  ${chalk.gray(h.category || "General")}  ${streak}`);
    });

    if (cfg.user?._id && !options.archived) {
        const statsRes = await api.getStats(cfg.user._id);
        console.log("");
        for (const line of renderContributionGraph(statsRes.stats, 16)) {
            console.log(line);
        }
    }
}

export async function cmdAdd(title, options) {
    requireTokenOrExit();
    const type = options.type === "todo" ? "todo" : "daily";
    const habit = await api.createHabit({
        title,
        type,
        category: options.category || "General",
        description: type === "daily" ? "Repeat every day" : "One-time task",
    });
    console.log(chalk.hex("#3b82f6")(`Created ${type}: ${habit.title}`));
}

export async function cmdCheck(target, options) {
    requireTokenOrExit();
    const habits = await api.getHabits({ archived: false });
    const habit = findHabitByQuery(habits, target);
    if (!habit) {
        console.error(chalk.red(`No active habit matching "${target}". Run \`commit ls\` to see indices.`));
        process.exit(1);
    }

    await api.logActivity({
        habitId: habit._id,
        note: options.note || "",
    });
    console.log(chalk.green(`Committed: ${habit.title}`));
}

export async function cmdUndo(target) {
    requireTokenOrExit();
    const habits = await api.getHabits({ archived: false });
    const habit = findHabitByQuery(habits, target);
    if (!habit) {
        console.error(chalk.red(`No active habit matching "${target}".`));
        process.exit(1);
    }

    await api.undoToday(habit._id);
    console.log(chalk.yellow(`Undid today's commit for: ${habit.title}`));
}

export async function cmdTimer(target, options) {
    requireTokenOrExit();
    const habits = await api.getHabits({ archived: false });
    const habit = findHabitByQuery(habits, target);
    if (!habit) {
        console.error(chalk.red(`No active habit matching "${target}".`));
        process.exit(1);
    }
    const mins = Math.max(1, parseInt(options.minutes || "25", 10) || 25);
    await runTui({ initialView: "timer", timerHabit: habit, timerMinutes: mins });
}

export async function cmdWrapped(options) {
    requireTokenOrExit();
    const now = new Date();
    let year = now.getFullYear();
    let month = now.getMonth() + 1;

    if (options.month) {
        const match = /^(\d{4})-(\d{1,2})$/.exec(options.month.trim());
        if (!match) {
            console.error(chalk.red("Expected --month in YYYY-MM format."));
            process.exit(1);
        }
        year = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
    }

    const data = await api.getWrapped(year, month);
    if (!data.hasData) {
        console.log(chalk.gray(`No activity found for ${data.month} ${data.year}.`));
        return;
    }

    console.log(chalk.bold.hex("#93c5fd")(`${data.month} ${data.year} — ${data.persona}`));
    console.log(chalk.gray(data.personaDesc));
    console.log("");
    console.log(`Commits:       ${chalk.bold(data.total)}`);
    console.log(`Active days:   ${chalk.bold(`${data.activeDays}/${data.totalDaysInMonth}`)} (${data.completionRate}%)`);
    console.log(`Focus time:    ${chalk.bold(`${data.totalFocusHours}h`)}`);
    console.log(`Peak hours:    ${chalk.bold(data.productiveTime)}`);
    console.log(`Top habit:     ${chalk.bold(data.topHabit?.title || "—")} (${data.topHabit?.count || 0} commits)`);
}

export async function cmdConfig(options) {
    if (options.api) {
        const next = saveConfig({ apiUrl: normalizeApiUrl(options.api) });
        console.log(chalk.hex("#3b82f6")(`API URL saved: ${next.apiUrl}`));
        return;
    }
    const cfg = getConfig();
    console.log(`API URL: ${cfg.apiUrl}`);
    console.log(`Auth:    ${cfg.token ? "Signed in" : "Not signed in"}`);
}
