async function apiRequest(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const config = { method: options.method || "GET", headers };
    if (options.body !== undefined && !(options.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
        config.body = JSON.stringify(options.body);
    }
    if (options.body instanceof FormData) config.body = options.body;

    let response;
    try {
        response = await fetch(API_BASE_URL + path, config);
    } catch {
        throw new Error(`Cannot connect to ${API_BASE_URL}. Start the FastAPI server and check the address.`);
    }
    const contentType = response.headers.get("content-type") || "";
    let data = null;
    if (contentType.includes("application/json")) {
        try { data = await response.json(); } catch { data = null; }
    } else {
        try { data = await response.text(); } catch { data = null; }
    }
    if (!response.ok) throw new Error(formatApiError(data, response.status));
    return data;
}

function formatApiError(data, status) {
    if (data && typeof data.detail === "string") return data.detail;
    if (data && Array.isArray(data.detail)) {
        return data.detail.map((item) => {
            const field = Array.isArray(item.loc) ? item.loc.slice(1).join(" → ") : "Field";
            return `${field}: ${item.msg}`;
        }).join("; ");
    }
    if (typeof data === "string" && data.trim()) return data;
    return `Request failed (${status}). Check the API documentation and try again.`;
}

function queryString(values) {
    const params = new URLSearchParams();
    Object.entries(values || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") params.set(key, value);
    });
    const query = params.toString();
    return query ? `?${query}` : "";
}

function getStoredUser() {
    try { return JSON.parse(sessionStorage.getItem(APP_USER_KEY) || "null"); }
    catch { return null; }
}
function saveUser(user) { sessionStorage.setItem(APP_USER_KEY, JSON.stringify(user)); }
function logout() { sessionStorage.removeItem(APP_USER_KEY); window.location.replace("index.html"); }
function requireUser() {
    const user = getStoredUser();
    if (!user || !user.id) { window.location.replace("index.html"); return null; }
    return user;
}
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
function showMessage(target, message, type = "info") {
    if (!target) return;
    target.textContent = message;
    target.className = `notice notice-${type}`;
    target.hidden = false;
}
function clearMessage(target) { if (target) { target.hidden = true; target.textContent = ""; } }
function setButtonBusy(button, busy, busyText = "Please wait…") {
    if (!button) return;
    if (busy) { button.dataset.originalText = button.textContent; button.disabled = true; button.textContent = busyText; }
    else { button.disabled = false; button.textContent = button.dataset.originalText || button.textContent; }
}
function normalizeArray(data, keys = []) {
    if (Array.isArray(data)) return data;
    for (const key of keys) if (Array.isArray(data?.[key])) return data[key];
    return [];
}
function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}
function formatDuration(minutes) { return minutes ? `${minutes} min` : "No time limit"; }
function getParam(name) { return new URLSearchParams(window.location.search).get(name); }
function userName(user = getStoredUser()) { return user?.name || "Student"; }
function attachLogout() {
    document.querySelectorAll("[data-logout]").forEach((button) => button.addEventListener("click", logout));
    const current = location.pathname.split("/").pop();
    document.querySelectorAll("[data-nav]").forEach((link) => {
        if (link.dataset.nav === current) link.classList.add("active");
    });
}
function initProtectedPage() {
    const user = requireUser();
    if (!user) return null;
    document.querySelectorAll("[data-user-name]").forEach((el) => el.textContent = userName(user));
    attachLogout();
    return user;
}
