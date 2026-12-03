const BASE_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(
    /\/+$/,
    ""
);

export function getLocalDate() {
    return new Date().toLocaleDateString("en-CA");
}

export function getTzOffset() {
    return new Date().getTimezoneOffset();
}

export async function apiRequest(endpoint, { method = "GET", body = null, auth = true } = {}) {
    const token = auth ? localStorage.getItem("token") : null;
    const headers = {};

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    if (body !== null) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${BASE_URL}/api/v1${endpoint}`, {
        method,
        headers,
        ...(body !== null ? { body: JSON.stringify(body) } : {}),
    });

    if (response.status === 401 && auth) {
        throw new Error("UNAUTHORIZED");
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        const err = new Error(payload?.message || "Request failed");
        err.status = response.status;
        throw err;
    }

    return payload?.data;
}

export { BASE_URL };
