import fs from "fs";
import os from "os";
import path from "path";

export const DEFAULT_API_URL = "https://hobby-track.vercel.app";

export function getConfigDir() {
    return process.env.COMMIT_CONFIG_DIR || path.join(os.homedir(), ".config", "commit");
}

export function getConfigPath() {
    return path.join(getConfigDir(), "config.json");
}

export function getConfig() {
    const configPath = getConfigPath();
    try {
        if (!fs.existsSync(configPath)) {
            return {
                apiUrl: process.env.COMMIT_API_URL || DEFAULT_API_URL,
                token: process.env.COMMIT_TOKEN || null,
                user: null,
            };
        }
        const raw = fs.readFileSync(configPath, "utf8");
        const parsed = JSON.parse(raw);
        return {
            apiUrl: process.env.COMMIT_API_URL || parsed.apiUrl || DEFAULT_API_URL,
            token: process.env.COMMIT_TOKEN || parsed.token || null,
            user: parsed.user || null,
        };
    } catch {
        return {
            apiUrl: process.env.COMMIT_API_URL || DEFAULT_API_URL,
            token: process.env.COMMIT_TOKEN || null,
            user: null,
        };
    }
}

export function saveConfig(patch) {
    const dir = getConfigDir();
    const configPath = getConfigPath();
    const current = getConfig();
    const next = { ...current, ...patch };

    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    fs.writeFileSync(configPath, JSON.stringify(next, null, 2) + "\n", {
        mode: 0o600,
    });
    try {
        fs.chmodSync(configPath, 0o600);
    } catch {
        // Ignore chmod errors on non-POSIX filesystems
    }
    return next;
}

export function clearAuth() {
    return saveConfig({ token: null, user: null });
}

export function normalizeApiUrl(url) {
    if (!url || typeof url !== "string") return DEFAULT_API_URL;
    return url.trim().replace(/\/+$/, "");
}
