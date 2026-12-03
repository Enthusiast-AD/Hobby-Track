import { getConfig, normalizeApiUrl } from "./config.js";

export class ApiClientError extends Error {
    constructor(message, status = 0) {
        super(message);
        this.name = "ApiClientError";
        this.status = status;
    }
}

export function getLocalDate() {
    return new Date().toLocaleDateString("en-CA");
}

export function getTzOffset() {
    return new Date().getTimezoneOffset();
}

export async function apiRequest(
    endpoint,
    { method = "GET", body = null, token = null, apiUrl = null, timeoutMs = 10000 } = {}
) {
    const config = getConfig();
    const baseUrl = normalizeApiUrl(apiUrl || config.apiUrl);
    const authToken = token !== null ? token : config.token;

    const headers = {};
    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }
    if (body !== null) {
        headers["Content-Type"] = "application/json";
    }

    let response;
    try {
        response = await fetch(`${baseUrl}/api/v1${endpoint}`, {
            method,
            headers,
            body: body !== null ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(timeoutMs),
        });
    } catch (err) {
        if (err?.name === "TimeoutError") {
            throw new ApiClientError(`Request timed out connecting to ${baseUrl}`, 0);
        }
        throw new ApiClientError(`Cannot reach Commit API at ${baseUrl}`, 0);
    }

    let payload = null;
    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        const message =
            payload?.message || `Request failed with status ${response.status}`;
        throw new ApiClientError(message, response.status);
    }

    return payload?.data;
}

export const api = {
    loginWithPassword(email, password, apiUrl) {
        return apiRequest("/auth/login", {
            method: "POST",
            body: { email, password },
            token: "",
            apiUrl,
        });
    },
    getMe(token, apiUrl) {
        return apiRequest("/auth/me", { token, apiUrl });
    },
    getHabits({ archived = false } = {}) {
        const localDate = getLocalDate();
        return apiRequest(`/habits?archived=${archived}&localDate=${localDate}`);
    },
    createHabit({ title, type = "daily", category = "General", description = "", color = "#3b82f6" }) {
        return apiRequest("/habits", {
            method: "POST",
            body: { title, type, category, description, color },
        });
    },
    toggleArchiveHabit(habitId) {
        return apiRequest(`/habits/${habitId}/archive`, { method: "PATCH" });
    },
    deleteHabit(habitId) {
        return apiRequest(`/habits/${habitId}`, { method: "DELETE" });
    },
    logActivity({ habitId, duration = 0, note = "", mood = "" }) {
        return apiRequest("/activity/log", {
            method: "POST",
            body: {
                habitId,
                duration,
                note,
                mood,
                localDate: getLocalDate(),
            },
        });
    },
    undoToday(habitId) {
        const localDate = getLocalDate();
        return apiRequest(`/activity/log/${habitId}/today?localDate=${localDate}`, {
            method: "DELETE",
        });
    },
    getStats(userId) {
        return apiRequest(`/activity/stats/${userId}`);
    },
    getWrapped(year, month) {
        const tzOffset = getTzOffset();
        return apiRequest(`/activity/wrapped/${year}/${month}?tzOffset=${tzOffset}`);
    },
};
