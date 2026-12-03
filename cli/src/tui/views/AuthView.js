import { api } from "../../api.js";
import { DEFAULT_API_URL, getConfig, normalizeApiUrl, saveConfig } from "../../config.js";
import { drawBox, padRight, palette } from "../screen.js";

export function createAuthState() {
    const config = getConfig();
    return {
        mode: "password", // "password" | "token"
        fieldIndex: 0,
        email: "",
        password: "",
        token: "",
        apiUrl: config.apiUrl || DEFAULT_API_URL,
        submitting: false,
        error: "",
    };
}

export function renderAuthView(state, { cols, rows }) {
    const boxWidth = Math.min(68, Math.max(46, cols - 4));
    const innerWidth = boxWidth - 4;

    const lines = [
        "",
        "  " + palette.white.bold("◈ COMMIT") + palette.muted("  ·  Developer Habit Terminal"),
        "  " + palette.muted("Sign in to sync habits, focus sessions, and graphs."),
        "",
        "  " +
            (state.mode === "password"
                ? palette.cobalt.bold("[ Email & Password ]")
                : palette.muted("  Email & Password  ")) +
            "   " +
            (state.mode === "token"
                ? palette.cobalt.bold("[ CLI Token (Google OAuth) ]")
                : palette.muted("  CLI Token (Google OAuth)  ")),
        "",
    ];

    const renderField = (label, value, idx, isSecret = false) => {
        const active = state.fieldIndex === idx;
        const displayVal = isSecret ? "•".repeat(value.length) : value;
        const shown = displayVal || palette.muted("(empty)");
        const cursor = active ? palette.cobalt("█") : "";
        const prefix = active ? palette.cobalt("▸ ") : "  ";
        lines.push(prefix + palette.ice.bold(padRight(label, 12)) + palette.white(shown) + cursor);
    };

    if (state.mode === "password") {
        renderField("Email:", state.email, 0);
        renderField("Password:", state.password, 1, true);
        renderField("API URL:", state.apiUrl, 2);
    } else {
        const preview =
            state.token.length > 36
                ? state.token.slice(0, 18) + "…" + state.token.slice(-14)
                : state.token;
        renderField("CLI Token:", preview, 0);
        renderField("API URL:", state.apiUrl, 1);
        lines.push("");
        lines.push("  " + palette.muted("Generate a CLI token in Web App → Profile → Terminal CLI."));
    }

    lines.push("");
    if (state.submitting) {
        lines.push("  " + palette.cobalt("Connecting to Commit API..."));
    } else if (state.error) {
        lines.push("  " + palette.danger("✕ " + state.error.slice(0, innerWidth)));
    } else {
        lines.push(
            "  " +
                palette.muted("Press ") +
                palette.white("Enter") +
                palette.muted(" to sign in  ·  ") +
                palette.white("Tab") +
                palette.muted(" next field")
        );
    }

    lines.push("");

    const box = drawBox({
        title: "Authentication",
        rightTitle: "Ctrl+T switch mode",
        lines,
        width: boxWidth,
        focused: true,
    });

    const footer =
        "  " +
        palette.muted("[Tab/↑↓] Field   [Enter] Submit   [Ctrl+T] Switch Auth Mode   [Esc] Quit");

    const topPad = Math.max(1, Math.floor((rows - box.length - 3) / 2));
    const leftPad = " ".repeat(Math.max(0, Math.floor((cols - boxWidth) / 2)));

    const frame = [];
    for (let i = 0; i < topPad; i++) frame.push("");
    for (const line of box) frame.push(leftPad + line);
    frame.push("");
    frame.push(leftPad + footer);
    return frame;
}

export async function handleAuthKey(state, key, { onSuccess, onQuit, render }) {
    if (state.submitting) return;

    const maxField = state.mode === "password" ? 2 : 1;

    if (key.name === "escape" || (key.name === "char" && key.char === "q" && state.fieldIndex === maxField && false)) {
        onQuit();
        return;
    }

    if (key.raw === "\x14") {
        // Ctrl+T toggles auth mode
        state.mode = state.mode === "password" ? "token" : "password";
        state.fieldIndex = 0;
        state.error = "";
        render();
        return;
    }

    if (key.name === "tab" || key.name === "down") {
        state.fieldIndex = (state.fieldIndex + 1) % (maxField + 1);
        render();
        return;
    }

    if (key.name === "up") {
        state.fieldIndex = (state.fieldIndex - 1 + (maxField + 1)) % (maxField + 1);
        render();
        return;
    }

    if (key.name === "backspace") {
        if (state.mode === "password") {
            if (state.fieldIndex === 0) state.email = state.email.slice(0, -1);
            else if (state.fieldIndex === 1) state.password = state.password.slice(0, -1);
            else state.apiUrl = state.apiUrl.slice(0, -1);
        } else {
            if (state.fieldIndex === 0) state.token = state.token.slice(0, -1);
            else state.apiUrl = state.apiUrl.slice(0, -1);
        }
        render();
        return;
    }

    if (key.name === "enter") {
        state.error = "";
        const cleanUrl = normalizeApiUrl(state.apiUrl);
        if (state.mode === "password") {
            if (!state.email.trim() || !state.password) {
                state.error = "Email and password are required.";
                render();
                return;
            }
            state.submitting = true;
            render();
            try {
                const data = await api.loginWithPassword(
                    state.email.trim(),
                    state.password,
                    cleanUrl
                );
                saveConfig({ apiUrl: cleanUrl, token: data.token, user: data.user });
                onSuccess(data.user);
            } catch (err) {
                state.error = err.message || "Authentication failed.";
            } finally {
                state.submitting = false;
                render();
            }
        } else {
            if (!state.token.trim()) {
                state.error = "Paste your CLI token first.";
                render();
                return;
            }
            state.submitting = true;
            render();
            try {
                const user = await api.getMe(state.token.trim(), cleanUrl);
                saveConfig({ apiUrl: cleanUrl, token: state.token.trim(), user });
                onSuccess(user);
            } catch (err) {
                state.error = err.message || "Invalid CLI token.";
            } finally {
                state.submitting = false;
                render();
            }
        }
        return;
    }

    if (key.name === "char" && key.char) {
        const text = key.char;
        if (state.mode === "password") {
            if (state.fieldIndex === 0) state.email += text;
            else if (state.fieldIndex === 1) state.password += text;
            else state.apiUrl += text;
        } else {
            if (state.fieldIndex === 0) state.token += text.trim();
            else state.apiUrl += text;
        }
        state.error = "";
        render();
    }
}
