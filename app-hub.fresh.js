"use strict";

const STORAGE_KEY = "valour_hub_device_v1";
const TOKEN_KEY = "valour_hub_auth";
const USER_KEY = "valour_hub_user";
const THEME_KEY = "valour_hub_theme";
const API_ENABLED = false;
const VALOUR_CONFIG = window.VALOUR_CONFIG || window.__VALOUR_CONFIG__ || {};
const SUPABASE_URL = VALOUR_CONFIG.supabaseUrl || "https://hjotyyhohhroxsdkfryf.supabase.co";
const SUPABASE_ANON_KEY = VALOUR_CONFIG.supabaseAnonKey || "sb_publishable_XMP6yq6EKLh_ULDAHA0XDA_YpFvwKCd";
const supabaseClient = window.supabase?.createClient
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;
const APP_BASE = (() => {
  const path = window.location?.pathname || "";
  if (!path || path === "/") return "/";
  if (path.endsWith("/")) return path;
  const lastSlash = path.lastIndexOf("/");
  const lastSegment = path.slice(lastSlash + 1);
  return lastSegment.includes(".") ? `${path.slice(0, lastSlash + 1)}` : `${path}/`;
})();

function isDesktopViewport() {
  return typeof window !== "undefined" && window.innerWidth >= 640;
}

function assetUrl(path) {
  return `${APP_BASE}${String(path || "").replace(/^\.\//, "")}`;
}

function viewHistoryUrl(view) {
  return `${APP_BASE}${view === "dashboard" ? "" : `#${encodeURIComponent(view)}`}`;
}

function safeExternalUrl(url) {
  try {
    const parsed = new URL(String(url || ""), window.location.href);
    if (!["http:", "https:"].includes(parsed.protocol)) return "#";
    return parsed.toString();
  } catch {
    return "#";
  }
}

const ROLE_LABELS = {
  admin: "Administrator",
  manager: "Manager",
  founder: "Founder",
  cofounder: "Co-Founder",
  md: "Managing Director",
  employee: "Employee"
};

const LEADERSHIP_ROLES = new Set(["admin", "manager", "founder", "cofounder", "md"]);
const DEMO_ACCOUNTS = {
  "aswinsai_valour-001": {
    id: "u-admin-001",
    authUserId: "",
    username: "Aswinsai_Valour-001",
    password: "1234",
    name: "Aswinsai",
    roleKey: "admin",
    role: "Administrator",
    email: "aswinsai@valourdigital.com",
    initials: "A"
  },
  "manikandan_valour-002": {
    id: "u-admin-002",
    authUserId: "",
    username: "Manikandan_Valour-002",
    password: "1234",
    name: "Manikandan",
    roleKey: "admin",
    role: "Administrator",
    email: "manikandan@valourdigital.com",
    initials: "M"
  },
  "rifafathima_valour-003": {
    id: "u-admin-003",
    authUserId: "",
    username: "Rifafathima_Valour-003",
    password: "1234",
    name: "Rifafathima",
    roleKey: "admin",
    role: "Administrator",
    email: "rifafathima@valourdigital.com",
    initials: "R"
  },
  "uk_valour-004": {
    id: "u-employee-004",
    authUserId: "",
    username: "UK_Valour-004",
    password: "1234",
    name: "UK",
    roleKey: "employee",
    role: "Employee",
    email: "uk@valourdigital.com",
    initials: "U"
  }
};

const ICONS = {
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10.5V20h11V10.5"/><path d="M10 20v-5h4v5"/>',
  tasks: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/><path d="m7 8 1 1 2-2"/>',
  attendance: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/><path d="M12 3.8V5.5"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3.5V7M16 3.5V7M4 10h16"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  bell: '<path d="M18 16H6c1.2-1 1.9-2.2 1.9-4.1V10a4.1 4.1 0 0 1 8.2 0v1.9c0 1.9.7 3.1 1.9 4.1Z"/><path d="M10 18a2 2 0 0 0 4 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8V5M12 19v2.2M4.8 4.8 6.4 6.4M17.6 17.6 19.2 19.2M2.8 12H5M19 12h2.2M4.8 19.2 6.4 17.6M17.6 6.4 19.2 4.8"/>',
  moon: '<path d="M20.2 14.7A8.5 8.5 0 1 1 9.3 3.8a7 7 0 0 0 10.9 10.9Z"/>',
  back: '<path d="M15 6 9 12l6 6"/>',
  backcircle: '<circle cx="12" cy="12" r="9.25"/><path d="m13.7 7.7-4.3 4.3 4.3 4.3"/>',
  close: '<path d="M6 6 18 18M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.5-3.5"/>',
  login: '<path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 4h6v16h-6"/>',
  logout: '<path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 4h6v16h-6"/>',
  eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="m3 3 18 18"/><path d="M10.6 6.2c.5-.1.9-.2 1.4-.2 6 0 9.5 6 9.5 6a16.8 16.8 0 0 1-3.2 3.8"/><path d="M6.2 6.2A16 16 0 0 0 2.5 12s3.5 6 9.5 6c1.2 0 2.3-.2 3.3-.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  check: '<path d="m5.5 12.5 3.8 3.8L18.5 7.1"/>',
  leave: '<path d="M16.8 7.5C12.2 8.7 9 11.8 8 16.5"/><path d="M7 20.5c0-7.4 4.2-14.2 13-16.2 0 9.8-4.6 15.4-13 16.2Z"/>',
  note: '<path d="M5 4h14v16H7l-2 2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  selftask: '<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.2 2.4 2.4 5.2-5.2"/>',
  files: '<path d="M4 7.5h16v11H4z"/><path d="M4 7.5V5.5h6l2 2h8"/>',
  chart: '<path d="M4 20h16"/><path d="M7 20V11M12 20V6M17 20v-8"/>',
  reward: '<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M10 13.5v3.5l2-1.3 2 1.3v-3.5"/><path d="M7 4H4v2a4 4 0 0 0 4 4M17 4h3v2a4 4 0 0 1-4 4"/>',
  user: '<circle cx="12" cy="8.2" r="3.8"/><path d="M5 20.5a7 7 0 0 1 14 0"/>',
  users: '<circle cx="9" cy="8.2" r="2.8"/><circle cx="17" cy="9.2" r="2.2"/><path d="M4 20a5.5 5.5 0 0 1 10.8 0M14.5 20a4.2 4.2 0 0 1 6.2 0"/>',
  clients: '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M8 7V4.5h8V7M4 12h16"/>',
  content: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  review: '<path d="M4 4h16v13H8l-4 4z"/><path d="m8.5 11.5 2.2 2.2 4.8-4.8"/>',
  approval: '<path d="M12 3.5 4.5 6.5v5.2c0 4.8 3.1 7.8 7.5 9 4.4-1.2 7.5-4.2 7.5-9V6.5L12 3.5Z"/><path d="m8.6 12.3 2 2 4.8-4.8"/>',
  reports: '<path d="M5 4h14v16H5z"/><path d="M9 16V11M12 16V8M15 16v-4"/>',
  analytics: '<path d="M4 20h16"/><path d="m6 16 3.5-4.5 3 2.5 5.5-7"/><circle cx="6" cy="16" r="0.9"/><circle cx="9.5" cy="11.5" r="0.9"/><circle cx="12.5" cy="14" r="0.9"/><circle cx="18.5" cy="7" r="0.9"/>',
  vault: '<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="12" cy="12" r="2.8"/><path d="M12 12h5.5M12 9.2V12.8"/>',
  ideas: '<path d="M10 18h4M9.5 22h5"/><path d="M8.2 15.2c-1.5-1-2.7-2.8-2.7-5.1a6.5 6.5 0 0 1 13 0c0 2.3-1.2 4.1-2.7 5.1-.8.6-1.1 1.1-1.1 1.1H9.3s-.3-.5-1.1-1.1Z"/>',
  assets: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="8.5" cy="8.5" r="1.4"/><path d="m19 15-4.8-4.8L5.5 19"/>',
  sop: '<path d="M6 3.5h8.5L18.5 7V20.5H6z"/><path d="M14.5 3.5V7h4M9 11h6M9 15h6M9 19h4"/>',
  finance: '<circle cx="12" cy="12" r="8.5"/><path d="M15.8 8.5h-4.7a1.8 1.8 0 0 0 0 3.6h1.8a1.8 1.8 0 0 1 0 3.6H8.2M12 6.5v11"/>',
  meeting: '<path d="M4 5.5h16V18H7l-3 3V5.5Z"/><path d="M8.5 9.5h7M8.5 13h4.8"/>',
  announce: '<path d="m3.5 11 12.5-4.8v11.6L3.5 13v-2Z"/><path d="M7.5 13.8V19h3.5v-3.8M19.2 8.8c.8 1 .8 5 0 6.2"/>',
  settings: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.6a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.6a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 20.5h15"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6.5a2 2 0 0 0-2-2H6.5a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2H8"/>',
  edit: '<path d="m4.5 16.5-1 4.5 4.5-1 10.8-10.8-3.5-3.5L4.5 16.5Z"/><path d="m13 7.5 3.5 3.5"/>',
  trash: '<path d="M4.5 7.5h15M9 7.5V4.8h6V7.5M7.5 7.5l1 13h7l1-13M10 11v6M14 11v6"/>',
  arrow: '<path d="m10 6 6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
  location: '<path d="M20 10.2c0 5-8 11.3-8 11.3S4 15.2 4 10.2a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10.2" r="2.4"/>',
  learning: '<path d="M2.5 9 12 4.2 21.5 9 12 13.8 2.5 9Z"/><path d="M6.5 11.1V15.8c2.8 1.8 8.2 1.8 11 0v-4.7M21.5 9v5.4"/>',
  planner: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 2.8V6M16 2.8V6M8 10h8M8 14h5"/>',
  crm: '<circle cx="8" cy="8.2" r="2.8"/><circle cx="17" cy="7.4" r="2.2"/><path d="M3.8 20a5.2 5.2 0 0 1 10.4 0M14.8 14.5A3.8 3.8 0 0 1 21 17.8"/>',
  upload: '<path d="M12 4v12M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 20.5h15"/>',
  link: '<path d="M10.3 13.3a4.8 4.8 0 0 0 7.4.4l1.8-1.8a4.8 4.8 0 0 0-6.8-6.8l-1.1 1.1"/><path d="M13.7 10.7a4.8 4.8 0 0 0-7.4-.4L4.5 12.1a4.8 4.8 0 0 0 6.8 6.8l1.1-1.1"/>'
};

function icon(name) {
  return `<svg class="app-icon app-icon-${escapeHtml(name)}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.grid}</svg>`;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeRead(key, fallback = "") {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}

function safeWrite(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Device storage can be unavailable. */ }
}

function safeRemove(key) {
  try { localStorage.removeItem(key); } catch { /* Device storage can be unavailable. */ }
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function initials(value) {
  return String(value || "VH").trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "VH";
}

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function formatDate(value, options = { day: "numeric", month: "short" }) {
  if (!value) return "No date";
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, options);
}

function dateFromKey(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function taskCalendarMarkup(selectedValue = localDateKey(), visibleValue = selectedValue, minimumValue = localDateKey()) {
  const selectedDate = dateFromKey(selectedValue);
  const visibleDate = dateFromKey(visibleValue);
  const year = visibleDate.getFullYear();
  const month = visibleDate.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - firstWeekday);
  const days = [];

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    const key = localDateKey(date);
    const outsideMonth = date.getMonth() !== month;
    const disabled = key < minimumValue;
    const classes = [
      "task-calendar-day",
      outsideMonth ? "outside" : "",
      key === selectedValue ? "selected" : "",
      key === localDateKey() ? "today" : ""
    ].filter(Boolean).join(" ");
    days.push(`<button class="${classes}" type="button" data-task-calendar-day="${key}" ${disabled ? "disabled" : ""} aria-label="${escapeHtml(formatDate(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}" aria-pressed="${key === selectedValue ? "true" : "false"}">${date.getDate()}</button>`);
  }

  return `<div class="task-calendar" data-task-calendar data-calendar-month="${localDateKey(new Date(year, month, 1))}" data-min-date="${escapeHtml(minimumValue)}">
    <input type="hidden" name="dueDate" value="${escapeHtml(selectedValue)}" data-due-input="true">
    <div class="task-calendar-head">
      <button class="task-calendar-nav" type="button" data-task-calendar-shift="-1" aria-label="Previous month">${icon("back")}</button>
      <strong>${escapeHtml(new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" }))}</strong>
      <button class="task-calendar-nav" type="button" data-task-calendar-shift="1" aria-label="Next month">${icon("arrow")}</button>
    </div>
    <div class="task-calendar-weekdays">${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(day => `<span>${day}</span>`).join("")}</div>
    <div class="task-calendar-grid">${days.join("")}</div>
    <div class="task-calendar-selection"><span>Selected date</span><strong>${escapeHtml(formatDate(localDateKey(selectedDate), { day: "numeric", month: "long", year: "numeric" }))}</strong></div>
  </div>`;
}

function statusClass(status = "") {
  const key = status.toLowerCase();
  if (key.includes("complete") || key.includes("approve") || key.includes("active") || key.includes("posted")) return "completed";
  if (key.includes("progress")) return "progress";
  if (key.includes("review") || key.includes("revision")) return "review";
  if (key.includes("reject") || key.includes("overdue") || key.includes("inactive")) return "rejected";
  return "pending";
}

function priorityClass(priority = "") {
  return `priority-${priority.toLowerCase()}`;
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function seedHub() {
  return {
    leaves: [],
    selfTasks: [],
    notes: [],
    contentItems: [],
    approvals: [],
    ideas: [],
    meetings: [],
    announcements: [],
    files: [],
    assets: [],
    sops: [],
    credentials: [],
    finance: [],
    learning: [],
    crm: [],
    driveLinks: []
  };
}

function fallbackData() {
  return {
    users: [],
    tasks: [],
    clients: [],
    workspace: [],
    notifications: [],
    hub: seedHub()
  };
}

function isDemoRecord(value) {
  const text = JSON.stringify(value || "").toLowerCase();
  return text.includes("jio india foundation") || text.includes("glow wipes") || text.includes("aura tech") || text.includes("northstar foods") || text.includes("eleven spaces") || text.includes("sample employee") || text.includes("campaign hooks") || text.includes("welcome to valour hub");
}

function cleanFreshHub(hub = {}) {
  const next = { ...hub };
  for (const key of Object.keys(next)) {
    if (Array.isArray(next[key])) next[key] = next[key].filter(item => !isDemoRecord(item));
  }
  return next;
}

function loadDeviceData() {
  try {
    const saved = JSON.parse(safeRead(STORAGE_KEY, "null"));
    const base = fallbackData();
    if (!saved || typeof saved !== "object") return base;
    const hub = cleanFreshHub(saved.hub || {});
    hub.credentials = (hub.credentials || []).map(item => ({ ...item, secret: "" }));
    const savedUsers = Array.isArray(saved.users)
      ? saved.users.map(({ password: _password, ...user }) => user)
      : [];
    return {
      ...base,
      ...saved,
      users: savedUsers.length ? savedUsers : base.users,
      tasks: Array.isArray(saved.tasks) ? saved.tasks : base.tasks,
      clients: Array.isArray(saved.clients) && saved.clients.length ? saved.clients : base.clients,
      hub: { ...base.hub, ...hub }
    };
  } catch {
    return fallbackData();
  }
}

let data = loadDeviceData();
let authToken = "";
const state = {
  screen: "splash",
  view: "dashboard",
  history: [],
  menuOpen: false,
  modal: null,
  currentUserId: safeRead(USER_KEY),
  theme: safeRead(THEME_KEY, "light"),
  filter: "All",
  search: "",
  selectedClientId: data.clients[0]?.id || "",
  clientContextId: "",
  calendarDate: new Date(),
  serverConnected: false,
  busy: false,
  serviceWorkerRegistration: null,
  syncCursor: safeRead("valour_hub_sync_cursor", ""),
  syncTimer: null,
  desktopLayout: isDesktopViewport()
};
let realtimeChannels = [];
let realtimeRefreshTimer = 0;
let realtimeSubscribedTables = new Set();

const app = document.getElementById("app");
const toast = document.getElementById("toast");
let toastTimer = 0;

function bootErrorMarkup(message) {
  return `<section class="login-shell"><div class="login-panel" style="text-align:left"><h2>Valour HUB couldn't load</h2><p class="page-subtitle" style="margin-top:8px">${escapeHtml(message)}</p><div style="margin-top:16px;line-height:1.6"><p><strong>Quick check:</strong></p><ol style="padding-left:18px;margin:8px 0 0"><li>Hard refresh the page.</li><li>Confirm the logo files exist in <code>assets/logo</code>.</li><li>Open DevTools Console and look for the first red error.</li></ol></div></div></section>`;
}

function splashMarkup() {
  return `
    <section class="splash">
      <div class="splash-content">
        <img class="login-logo" src="${assetUrl("assets/logo/valour-icon.png")}" alt="Valour logo">
        <h1>Valour <span>HUB</span></h1>
        <p>Workspace</p>
        <div class="splash-loader" aria-hidden="true"><span></span></div>
        <p style="margin-top:10px">Loading your workspace...</p>
      </div>
    </section>`;
}

function withTimeout(promise, timeoutMs, fallbackValue = null) {
  let timer = null;
  return Promise.race([
    Promise.resolve(promise),
    new Promise(resolve => {
      timer = window.setTimeout(() => resolve(fallbackValue), timeoutMs);
    })
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function loginQueryPayload() {
  const params = new URLSearchParams(window.location.search);
  const username = params.get("username") || "";
  const password = params.get("password") || "";
  if (!username || !password) return null;
  return {
    username,
    password,
    remember: params.get("remember") !== "off"
  };
}

function clearLoginQuery() {
  try {
    const nextUrl = `${window.location.pathname}${window.location.hash || ""}`;
    window.history.replaceState({}, document.title, nextUrl);
  } catch {}
}

function persist() {
  const safeSnapshot = JSON.parse(JSON.stringify(data));
  safeSnapshot.users = (safeSnapshot.users || []).map(({ password: _password, ...user }) => user);
  if (safeSnapshot.hub?.credentials) {
    safeSnapshot.hub.credentials = safeSnapshot.hub.credentials.map(item => ({ ...item, secret: "" }));
  }
  safeWrite(STORAGE_KEY, JSON.stringify(safeSnapshot));
}

function currentUser() {
  return data.users.find(user => user.id === state.currentUserId) || null;
}

function profileRowToUser(profile = {}) {
  return {
    id: profile.user_id || "",
    authUserId: profile.auth_user_id || "",
    username: profile.username || "",
    name: profile.full_name || profile.username || "Valour user",
    roleKey: profile.role || "employee",
    role: ROLE_LABELS[profile.role] || "Employee",
    email: profile.email || "",
    initials: initials(profile.full_name || profile.username || "Valour user"),
    phone: profile.phone || "",
    dob: profile.dob || "",
    photo: profile.photo || "",
    attendance: [],
  };
}

function authEmailForUsername(username) {
  const localPart = String(username || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-");
  return `${localPart}@login.valourhub.app`;
}

function buildFallbackUser(username) {
  const normalized = String(username || "").trim().toLowerCase();
  const account = DEMO_ACCOUNTS[normalized];
  if (!account) return null;
  return {
    id: account.id,
    authUserId: account.authUserId || "",
    username: account.username,
    name: account.name,
    roleKey: account.roleKey,
    role: account.role,
    email: account.email,
    initials: account.initials || initials(account.name),
    phone: "",
    dob: "",
    photo: "",
    attendance: []
  };
}

async function fetchSignedInProfile(authUserId) {
  if (!supabaseClient || !authUserId) throw new Error("Secure sign-in is unavailable.");
  const result = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("auth_user_id", authUserId)
    .single();
  if (result.error) throw result.error;
  return profileRowToUser(result.data);
}

function isLeadership(user = currentUser()) {
  return Boolean(user && LEADERSHIP_ROLES.has(user.roleKey));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function setTheme() {
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.theme === "dark" ? "#111b14" : "#163c24");
}

function applyServerResponse(payload) {
  if (!payload?.data) return;
  data = {
    ...data,
    ...payload.data,
    hub: { ...data.hub, ...(payload.data.hub || {}) }
  };
  if (payload.user?.id) {
    state.currentUserId = payload.user.id;
    safeWrite(USER_KEY, payload.user.id);
  }
  state.serverConnected = true;
  persist();
}

async function apiRequest(path, options = {}) {
  if (!API_ENABLED) throw new Error("Backend is disabled.");
  const response = await fetch(path, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.detail || payload.error || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

function sheetBackendReady() {
  return Boolean(supabaseClient && authToken);
}

async function runSupabase(query) {
  const result = await query;
  if (result?.error) {
    console.error("Valour HUB database error:", result.error);
    throw new Error(result.error.message || "The shared database request failed.");
  }
  return result?.data ?? result;
}

async function sheetRequest(action, payload = {}) {
  if (!sheetBackendReady()) return null;
  const ts = new Date().toISOString();
  if (action === "task-create") {
    const row = {
      title: payload.title || "",
      description: payload.description || "",
      assignee_id: payload.assigneeId || "",
      assignee_username: payload.assigneeUsername || "",
      assigned_by_id: payload.assignedById || "",
      client_id: payload.clientId || "",
      client_name: payload.clientName || "",
      status: payload.status || "To Do",
      priority: payload.priority || "Normal",
      due_date: payload.dueDate || null,
      progress: Number(payload.progress ?? 0),
      created_at: payload.createdAt || ts,
      updated_at: payload.updatedAt || ts
    };
    return runSupabase(supabaseClient.from("tasks").insert(row).select("*").single());
  }
  if (action === "task-update") {
    const changes = {
      title: payload.title || "",
      description: payload.description || "",
      assignee_id: payload.assigneeId || "",
      assignee_username: payload.assigneeUsername || "",
      client_id: payload.clientId || "",
      client_name: payload.clientName || "",
      status: payload.status || "To Do",
      priority: payload.priority || "Normal",
      due_date: payload.dueDate || null,
      progress: payload.status === "Completed" ? 100 : payload.status === "Review" ? 85 : payload.status === "In Progress" ? 55 : 12,
      updated_at: ts
    };
    return runSupabase(supabaseClient.from("tasks").update(changes).eq("id", payload.taskId).select("*").single());
  }
  if (action === "task-delete") {
    await runSupabase(supabaseClient.from("notifications").delete().eq("entity_type", "task").eq("entity_id", payload.taskId));
    await runSupabase(supabaseClient.from("task_comments").delete().eq("task_id", payload.taskId));
    return runSupabase(supabaseClient.from("tasks").delete().eq("id", payload.taskId).select("id"));
  }
  if (action === "task-status") {
    return runSupabase(supabaseClient.from("tasks").update({
      status: payload.status,
      updated_at: ts,
      progress: payload.status === "Completed" ? 100 : payload.status === "Review" ? 85 : payload.status === "In Progress" ? 55 : 12
    }).eq("id", payload.taskId).select("*").single());
  }
  if (action === "task-comment") {
    return runSupabase(supabaseClient.from("task_comments").insert({
      task_id: payload.taskId,
      author_id: payload.authorId || "",
      message: payload.message || "",
      created_at: payload.createdAt || ts
    }).select("*").single());
  }
  if (action === "attendance") {
    return runSupabase(supabaseClient.from("attendance").insert({
      user_id: payload.userId || "",
      username: payload.username || "",
      type: payload.type || "checkin",
      date_key: payload.dateKey || localDateKey(),
      time: payload.time || "",
      timestamp: payload.timestamp || ts,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      accuracy: payload.accuracy ?? null,
      location_label: payload.locationLabel || payload.location || ""
    }).select("*").single());
  }
  if (action === "attendance-update") {
    return runSupabase(supabaseClient.from("attendance").update({
      type: payload.type,
      date_key: payload.dateKey,
      time: payload.time,
      location_label: payload.locationLabel || "",
      timestamp: payload.timestamp || ts
    }).eq("id", payload.recordId).select("*").single());
  }
  if (action === "employee-create") {
    return runSupabase(supabaseClient.rpc("admin_create_valour_user", {
      p_username: payload.username,
      p_password: payload.password,
      p_full_name: payload.name,
      p_role: payload.roleKey || "employee",
      p_contact_email: payload.email || ""
    }));
  }
  if (action === "employee-update") {
    return runSupabase(supabaseClient.rpc("admin_update_valour_user", {
      p_user_id: payload.employeeId,
      p_username: payload.username,
      p_full_name: payload.name,
      p_role: payload.roleKey || "employee",
      p_contact_email: payload.email || "",
      p_phone: payload.phone || "",
      p_dob: payload.dob || "",
      p_photo: payload.photo || "",
      p_new_password: payload.password || ""
    }));
  }
  if (action === "profile-update") {
    return runSupabase(supabaseClient.from("profiles").update({
      full_name: payload.name || payload.full_name || "",
      username: payload.username || "",
      email: payload.email || "",
      phone: payload.phone || "",
      dob: payload.dob || null,
      photo: payload.photo || "",
      updated_at: ts
    }).eq("user_id", payload.userId).select("*").single());
  }
  if (action === "notification" || action === "notifications") {
    const list = action === "notification" ? [payload] : (payload.notifications || []);
    if (!list.length) return null;
    return runSupabase(supabaseClient.from("notifications").insert(list.map(item => ({
      recipient_id: item.recipientId || item.recipient_id || "",
      actor_id: item.actorId || item.actor_id || "",
      type: item.type || "task",
      title: item.title || "Valour HUB update",
      message: item.message || "",
      entity_type: item.entityType || item.entity_type || "",
      entity_id: item.entityId || item.entity_id || "",
      action: item.action || "",
      priority: item.priority || "",
      read: Boolean(item.read),
      read_at: item.readAt || item.read_at || null,
      created_at: item.createdAt || ts
    }))).select("*"));
  }
  if (action === "notification-read") {
    const userId = payload.userId || "";
    if (!userId) return null;
    return runSupabase(supabaseClient.from("notifications")
      .update({ read: true, read_at: payload.readAt || ts })
      .eq("recipient_id", userId)
      .eq("read", false));
  }
  if (action === "notification-update") {
    return runSupabase(supabaseClient.from("notifications").update({
      title: payload.title || "",
      message: payload.message || "",
      recipient_id: payload.recipientId || "",
      read: Boolean(payload.read),
      read_at: payload.read ? (payload.readAt || ts) : null
    }).eq("id", payload.notificationId).select("*").single());
  }
  if (action === "hub-create") {
    const record = payload.record || {};
    return runSupabase(supabaseClient.from("hub_records").insert({
      id: record.id,
      collection: payload.collection,
      payload: record,
      owner_id: record.ownerId || "",
      client_id: record.clientId || "",
      created_by: currentUser()?.id || "",
      created_at: record.createdAt || ts,
      updated_at: record.updatedAt || record.createdAt || ts
    }).select("*").single());
  }
  if (action === "hub-update") {
    const existing = await runSupabase(supabaseClient.from("hub_records").select("payload").eq("id", payload.id).single());
    const nextRecord = { ...(existing?.payload || {}), ...(payload.changes || {}), id: payload.id, updatedAt: ts };
    return runSupabase(supabaseClient.from("hub_records").update({
      payload: nextRecord,
      owner_id: nextRecord.ownerId || "",
      client_id: nextRecord.clientId || "",
      updated_at: ts
    }).eq("id", payload.id).select("*").single());
  }
  if (action === "hub-delete") {
    return runSupabase(supabaseClient.from("hub_records").delete().eq("id", payload.id).select("id"));
  }
  if (action === "client-create") {
    const record = { ...payload, id: payload.id || uid("client"), createdAt: payload.createdAt || ts };
    return sheetRequest("hub-create", { collection: "clients", record });
  }
  if (action === "client-update") {
    return sheetRequest("hub-update", { collection: "clients", id: payload.clientId, changes: payload });
  }
  if (action === "login") {
    return runSupabase(supabaseClient.from("audit_logs").insert({
      actor_id: currentUser()?.id || payload.userId || "",
      action: "login",
      entity_type: "session",
      entity_id: payload.userId || "",
      payload: { username: payload.username || "" }
    }));
  }
  return null;
}

async function syncSheets(action, payload = {}) {
  return sheetRequest(action, payload);
}

function saveSyncCursor(cursor) {
  state.syncCursor = cursor || "";
  safeWrite("valour_hub_sync_cursor", state.syncCursor);
}

async function notifyHostedUpdate(item) {
  const title = item.title || "Valour HUB update";
  const body = item.message || item.note || item.detail || "You have a new update.";
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      const registration = await registerServiceWorker();
      if (registration) {
        await registration.showNotification(title, {
          body,
          icon: assetUrl("assets/logo/valour-icon.png"),
          badge: assetUrl("assets/logo/valour-icon.png"),
          tag: item.entityId || item.id || "valour-hub-update",
          renotify: true,
          data: {
            url: `${APP_BASE}#notifications`,
            taskId: item.entityType === "task" ? item.entityId : ""
          }
        });
      } else {
        new Notification(title, { body, icon: assetUrl("assets/logo/valour-icon.png") });
      }
    } catch {}
  }
  showToast(title);
}

function notificationRecipientId(notification = {}) {
  return String(notification.recipientId || notification.userId || "").trim();
}

function notificationTargetsCurrentUser(notification, user = currentUser()) {
  if (!user) return false;
  const recipientId = notificationRecipientId(notification);
  return !recipientId || recipientId === user.id;
}

function appNotifications(user = currentUser()) {
  return (data.notifications || []).filter(notification => notificationTargetsCurrentUser(notification, user));
}

function unreadNotificationCount(user = currentUser()) {
  return appNotifications(user).filter(notification => !notification.read).length;
}

function persistNotifications() {
  persist();
}

async function createNotification(notification, { broadcast = false } = {}) {
  const draft = {
    id: notification.id || uid("notification"),
    type: notification.type || "task",
    title: notification.title || "Valour HUB update",
    message: notification.message || "",
    createdAt: notification.createdAt || new Date().toISOString(),
    read: Boolean(notification.read),
    recipientId: notification.recipientId || notification.userId || "",
    actorId: notification.actorId || "",
    entityType: notification.entityType || "",
    entityId: notification.entityId || "",
    action: notification.action || "",
    priority: notification.priority || "",
    ...notification
  };
  const savedRows = await syncSheets("notification", draft);
  const complete = Array.isArray(savedRows) && savedRows[0]
    ? mapNotificationRow(savedRows[0])
    : draft;
  if (!data.notifications.some(item => item.id === complete.id)) {
    data.notifications.unshift(complete);
    persistNotifications();
  }
  if (broadcast || notificationTargetsCurrentUser(complete)) void notifyHostedUpdate(complete);
  return complete;
}

function markNotificationsRead(predicate = () => true) {
  let changed = false;
  data.notifications = (data.notifications || []).map(notification => {
    if (!predicate(notification) || notification.read) return notification;
    changed = true;
    return { ...notification, read: true, readAt: new Date().toISOString() };
  });
  if (changed) {
    persistNotifications();
    void syncSheets("notification-read", {
      userId: currentUser()?.id || "",
      readAt: new Date().toISOString()
    });
  }
  return changed;
}

function mapTasksRows(rows = []) {
  return rows.map(row => ({
    id: row.id,
    title: row.title,
    description: row.description || "",
    assigneeId: row.assignee_id || "",
    assigneeUsername: row.assignee_username || "",
    assignedById: row.assigned_by_id || "",
    clientId: row.client_id || "",
    clientName: row.client_name || "",
    status: row.status || "To Do",
    priority: row.priority || "Normal",
    dueDate: row.due_date || "",
    progress: Number(row.progress || 0),
    createdAt: row.created_at || "",
    updatedAt: row.updated_at || "",
    comments: []
  }));
}

function mapNotificationRow(row = {}) {
  return {
    id: row.id,
    recipientId: row.recipient_id || "",
    actorId: row.actor_id || "",
    type: row.type || "task",
    title: row.title || "",
    message: row.message || "",
    entityType: row.entity_type || "",
    entityId: row.entity_id || "",
    action: row.action || "",
    priority: row.priority || "",
    read: Boolean(row.read),
    readAt: row.read_at || "",
    createdAt: row.created_at || new Date().toISOString()
  };
}

function mapAttendanceRow(row = {}) {
  return {
    id: row.id,
    type: row.type,
    dateKey: row.date_key,
    date: formatDate(row.date_key, { day: "numeric", month: "short", year: "numeric" }),
    time: row.time,
    timestamp: row.timestamp,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy,
    locationLabel: row.location_label
  };
}

function mapHubRow(row = {}) {
  return {
    ...(row.payload || {}),
    id: row.id,
    createdAt: row.payload?.createdAt || row.created_at || "",
    updatedAt: row.payload?.updatedAt || row.updated_at || ""
  };
}

async function loadSupabaseSnapshot() {
  if (!sheetBackendReady()) return;
  const [tasksRes, commentsRes, notificationsRes, attendanceRes, profilesRes, hubRes] = await Promise.all([
    supabaseClient.from("tasks").select("*").order("created_at", { ascending: false }),
    supabaseClient.from("task_comments").select("*").order("created_at", { ascending: false }),
    supabaseClient.from("notifications").select("*").order("created_at", { ascending: false }),
    supabaseClient.from("attendance").select("*").order("created_at", { ascending: false }),
    supabaseClient.from("profiles").select("*").order("created_at", { ascending: false }),
    supabaseClient.from("hub_records").select("*").order("updated_at", { ascending: false })
  ]);
  const failed = [tasksRes, commentsRes, notificationsRes, attendanceRes, profilesRes, hubRes].find(result => result.error);
  if (failed?.error) throw new Error(failed.error.message || "Could not load the shared workspace.");
  if (tasksRes.data) data.tasks = mapTasksRows(tasksRes.data);
  if (commentsRes.data) {
    const grouped = new Map();
    for (const row of commentsRes.data) {
      const list = grouped.get(row.task_id) || [];
      list.push({ id: row.id, authorId: row.author_id || "", message: row.message || "", createdAt: row.created_at });
      grouped.set(row.task_id, list);
    }
    data.tasks = (data.tasks || []).map(task => ({ ...task, comments: grouped.get(task.id) || [] }));
  }
  if (notificationsRes.data) data.notifications = notificationsRes.data.map(mapNotificationRow);
  if (profilesRes.data) {
    const previousUsers = new Map((data.users || []).map(user => [user.id, user]));
    data.users = profilesRes.data.map(profile => ({
      ...previousUsers.get(profile.user_id),
      ...profileRowToUser(profile),
      attendance: []
    }));
  }
  if (attendanceRes.data) {
    for (const user of data.users) {
      user.attendance = attendanceRes.data
        .filter(row => row.user_id === user.id)
        .map(mapAttendanceRow);
    }
  }
  if (hubRes.data) {
    const grouped = new Map();
    for (const row of hubRes.data) {
      const list = grouped.get(row.collection) || [];
      list.push(mapHubRow(row));
      grouped.set(row.collection, list);
    }
    data.clients = grouped.get("clients") || [];
    for (const collection of Object.keys(data.hub)) {
      data.hub[collection] = grouped.get(collection) || [];
    }
  }
  state.serverConnected = true;
  persist();
  if (state.screen === "app") render();
}

function scheduleRealtimeRefresh() {
  clearTimeout(realtimeRefreshTimer);
  realtimeRefreshTimer = window.setTimeout(() => { void loadSupabaseSnapshot(); }, 250);
}

function handleRealtimeChange(table, payload) {
  if (
    table === "notifications"
    && payload?.eventType === "INSERT"
    && payload.new
  ) {
    const notification = mapNotificationRow(payload.new);
    if (notificationTargetsCurrentUser(notification)) void notifyHostedUpdate(notification);
  }
  scheduleRealtimeRefresh();
}

function stopRealtimeSubscriptions() {
  for (const channel of realtimeChannels) {
    void supabaseClient?.removeChannel(channel);
  }
  realtimeChannels = [];
  realtimeSubscribedTables.clear();
}

function startRealtimeSubscriptions() {
  if (!sheetBackendReady()) return;
  stopRealtimeSubscriptions();
  const tables = ["tasks", "task_comments", "notifications", "attendance", "profiles", "hub_records", "audit_logs"];
  state.serverConnected = false;
  realtimeChannels = tables.map(table => supabaseClient
    .channel(`valour-hub-${table}`)
    .on("postgres_changes", { event: "*", schema: "public", table }, payload => handleRealtimeChange(table, payload))
    .subscribe(status => {
      if (status === "SUBSCRIBED") realtimeSubscribedTables.add(table);
      if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) realtimeSubscribedTables.delete(table);
      state.serverConnected = realtimeSubscribedTables.size === tables.length;
      if (state.screen === "app" && (state.serverConnected || status === "CHANNEL_ERROR")) render();
    }));
}

function avatarMarkup(user, size = "") {
  const label = escapeHtml(user?.name || "Valour user");
  return `<span class="avatar ${size}">${user.photo ? `<img src="${escapeHtml(user.photo)}" alt="${label}" loading="lazy" decoding="async">` : escapeHtml(user.initials || initials(user.name))}</span>`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

function emptyState(iconName, title, copy, ctaLabel = "", ctaTarget = "", ctaKind = "action") {
  const cta = ctaLabel
    ? `<button class="btn accent small empty-state-action" type="button" ${ctaKind === "modal" ? `data-modal="${escapeHtml(ctaTarget)}"` : ctaKind === "view" ? `data-view="${escapeHtml(ctaTarget)}"` : `data-action="${escapeHtml(ctaTarget)}"`}>${icon("plus")} ${escapeHtml(ctaLabel)}</button>`
    : "";
  return `<div class="empty-state"><span class="empty-state-orb">${icon(iconName)}</span><div class="empty-state-copy"><h3>${escapeHtml(title)}</h3><p>${escapeHtml(copy)}</p></div>${cta}</div>`;
}

function sectionHeading(title, actionLabel = "", action = "") {
  return `<div class="section-heading"><h2>${escapeHtml(title)}</h2>${actionLabel ? `<button type="button" data-action="${escapeHtml(action)}">${escapeHtml(actionLabel)}</button>` : ""}</div>`;
}

function statCard(label, value, helper = "", color = "") {
  return `<div class="stat-card"><span class="metric-label"><span ${color ? `style="background:${color}"` : ""}></span>${escapeHtml(label)}</span><strong class="stat-value">${escapeHtml(value)}</strong>${helper ? `<small class="stat-change">${escapeHtml(helper)}</small>` : ""}</div>`;
}

const EMPLOYEE_MODULES = [
  ["attendance", "Attendance", "attendance"], ["leave", "Leave", "leave"],
  ["files", "Files", "files"], ["notes", "Notes", "note"],
  ["notifications", "Alerts", "bell"], ["performance", "Stats", "chart"],
  ["profile", "Profile", "user"], ["self-tasks", "Self Tasks", "selftask"],
  ["tasks", "Tasks", "tasks"]
];

const LEADERSHIP_MODULES = [
  ["dashboard", "Home", "home"],
  ["profile", "Profile", "user"],
  ["clients", "Clients", "clients"],
  ["tasks", "Tasks", "tasks"],
  ["agency-calendar", "Calendar", "calendar"],
  ["analytics", "Analytics", "analytics"],
  ["announcements", "Announcements", "announce"],
  ["approvals", "Approvals", "approval"],
  ["scheduler", "Content", "content"],
  ["drive-manager", "Drive Manager", "link"],
  ["employees", "Employees", "users"],
  ["finance", "Finance", "finance"],
  ["idea-vault", "Idea Vault", "ideas"],
  ["leave-admin", "Leave", "leave"],
  ["meetings", "Meetings", "meeting"],
  ["sops", "SOP Library", "sop"],
  ["vault", "Password Vault", "vault"],
  ["reports", "Reports", "reports"]
];

const VIEW_TITLES = {
  dashboard: "Dashboard", tasks: "Tasks", attendance: "Attendance", leave: "Leave Management",
  "self-tasks": "My Self Tasks", notes: "Private Notes", calendar: "Calendar", files: "My Files",
  performance: "Performance", notifications: "Notifications",
  profile: "Profile", clients: "Clients", "client-workspace": "Client Workspace", scheduler: "Content Scheduler",
  employees: "Employees", "team-attendance": "Team Attendance",
  "leave-admin": "Leave Requests", approvals: "Approval Center", reports: "Reports", analytics: "Analytics",
  vault: "Password Vault", "idea-vault": "Idea Vault", sops: "SOP Library",
  "drive-manager": "Drive Manager", finance: "Finance", "agency-calendar": "Agency Calendar", meetings: "Meetings",
  announcements: "Announcements", settings: "Settings"
};

function navigate(view, options = {}) {
  if (state.view !== view && !options.replace) state.history.push(state.view);
  state.view = view;
  state.filter = "All";
  state.search = "";
  state.menuOpen = false;
  if (options.clientId) state.selectedClientId = options.clientId;
  if (Object.prototype.hasOwnProperty.call(options, "clientContextId")) state.clientContextId = options.clientContextId || "";
  else if (!options.preserveClientContext) state.clientContextId = "";
  const canUseHistory = window.location?.protocol !== "file:" && !!window.history;
  if (canUseHistory && !options.replace && window.history?.pushState) {
    window.history.pushState({ view, clientId: state.selectedClientId, clientContextId: state.clientContextId }, "", viewHistoryUrl(view));
  } else if (canUseHistory && options.replace && window.history?.replaceState) {
    window.history.replaceState({ view, clientId: state.selectedClientId, clientContextId: state.clientContextId }, "", viewHistoryUrl(view));
  }
  render();
}

function goBack() {
  if (window.history?.length > 1) {
    window.history.back();
    return;
  }
  state.view = state.history.pop() || "dashboard";
  state.filter = "All";
  state.search = "";
  state.clientContextId = state.view === "client-workspace" ? "" : state.clientContextId;
  if (window.location?.protocol !== "file:" && window.history?.replaceState) {
    window.history.replaceState({ view: state.view, clientId: state.selectedClientId, clientContextId: state.clientContextId }, "", viewHistoryUrl(state.view));
  }
  render();
}

function syncHistoryToView(view, { replace = false } = {}) {
  if (!window.history || window.location?.protocol === "file:") return;
  const url = viewHistoryUrl(view);
  const method = replace ? "replaceState" : "pushState";
  if (window.history[method]) window.history[method]({ view, clientId: state.selectedClientId, clientContextId: state.clientContextId }, "", url);
}

function topHeader(user) {
  const root = state.view === "dashboard";
  const unreadCount = unreadNotificationCount(user);
  return `
    <header class="app-header">
      ${root ? `
        <button class="brand-lockup" type="button" data-action="open-menu" aria-label="Open all modules">
          <img class="brand-mark" src="${assetUrl("assets/logo/valour-icon.png")}" alt="">
          <span class="brand-type"><strong>Valour HUB</strong><span>Agency Workspace</span></span>
        </button>
      ` : `
        <div class="header-title-wrap">
          <button class="icon-btn back-btn" type="button" data-action="back" aria-label="Go back">${icon("backcircle")}</button>
          <h1>${escapeHtml(VIEW_TITLES[state.view] || "Valour HUB")}</h1>
        </div>
      `}
      <div class="header-actions">
        <button class="icon-btn" type="button" data-action="notifications" aria-label="Open notifications">
          ${icon("bell")}
          ${unreadCount ? `<span class="notification-dot"></span><span class="notification-badge">${unreadCount > 9 ? "9+" : unreadCount}</span>` : ""}
        </button>
      </div>
    </header>`;
}

function desktopNavItems(user) {
  const leadership = isLeadership(user);
  return leadership ? [
    ["dashboard", "Dashboard", "grid"],
    ["tasks", "Tasks", "tasks"],
    ["approvals", "Approvals", "approval"],
    ["reports", "Reports", "reports"],
    ["attendance", "Attendance", "attendance"],
    ["profile", "Profile", "user"]
  ] : [
    ["dashboard", "Dashboard", "grid"],
    ["tasks", "Tasks", "tasks"],
    ["attendance", "Attendance", "attendance"],
    ["profile", "Profile", "user"],
    ["settings", "Settings", "settings"]
  ];
}

function desktopTopbar(user) {
  const unreadCount = unreadNotificationCount(user);
  const title = escapeHtml(VIEW_TITLES[state.view] || "Valour HUB");
  return `
    <header class="desktop-topbar">
      <div class="desktop-title-wrap">
        <p class="eyebrow">Valour work platform</p>
        <h1>${title}</h1>
      </div>
      <div class="topbar-actions desktop-topbar-actions">
        <button class="icon-button" type="button" data-action="notifications" aria-label="Notifications">
          <svg><use href="#i-bell"></use></svg>
          ${unreadCount ? `<span class="notification-dot"></span><span class="notification-badge">${unreadCount > 9 ? "9+" : unreadCount}</span>` : ""}
        </button>
        <button class="icon-button" type="button" data-action="open-menu" aria-label="Open all modules">
          ${icon("grid")}
        </button>
      </div>
    </header>`;
}

function desktopSidebarMarkup(user) {
  const modules = isLeadership(user) ? LEADERSHIP_MODULES : EMPLOYEE_MODULES;
  return `
    <aside class="desktop-sidebar">
      <button class="desktop-brand" type="button" data-action="open-menu" aria-label="Open all modules">
        <img class="desktop-brand-mark" src="${assetUrl("assets/logo/valour-logo.webp")}" alt="Valour">
        <span class="desktop-brand-pill">Work OS</span>
      </button>
      <label class="search desktop-search desktop-sidebar-search">
        <svg><use href="#i-search"></use></svg>
        <input type="search" placeholder="Search" aria-label="Search" data-search value="${escapeHtml(state.search)}" />
      </label>
      <nav class="menu-list desktop-module-list" aria-label="Primary navigation">
        ${modules.map(([view, label, iconName]) => `
          <button class="menu-row ${state.view === view ? "active" : ""}" type="button" data-nav="${view}" aria-label="${escapeHtml(label)}">
            <span class="menu-row-copy"><span class="module-icon">${icon(iconName)}</span><span>${escapeHtml(label)}</span></span>
            ${icon("arrow")}
          </button>
        `).join("")}
      </nav>
      <div class="desktop-sidebar-footer">
        <button class="menu-row desktop-signout" type="button" data-action="logout" aria-label="Sign out">
          <span class="menu-row-copy"><span class="module-icon">${icon("logout")}</span><span>Sign out</span></span>
          ${icon("arrow")}
        </button>
      </div>
    </aside>`;
}

function desktopShellMarkup(user) {
  return `
    <section class="desktop-shell">
      ${desktopSidebarMarkup(user)}
      <main class="desktop-workspace">
        ${desktopTopbar(user)}
        <section class="desktop-content page-enter">${renderView(user)}</section>
      </main>
      ${menuMarkup(user)}
      ${modalMarkup(user)}
    </section>`;
}

function bottomNavigation(user) {
  const leadership = isLeadership(user);
  const items = leadership ? [
    ["dashboard", "Home", "home"], ["clients", "Clients", "clients"], ["profile", "Profile", "user", true],
    ["tasks", "Tasks", "tasks"], ["agency-calendar", "Calendar", "calendar"]
  ] : [
    ["dashboard", "Home", "home"], ["tasks", "Tasks", "tasks"], ["profile", "Profile", "user", true],
    ["attendance", "Attendance", "attendance"], ["settings", "Settings", "settings"]
  ];
  return `<nav class="bottom-nav" aria-label="Primary navigation">${items.map(([view, label, iconName, main]) => `
    <button class="nav-btn ${main ? "nav-main" : ""} ${state.view === view ? "active" : ""}" type="button" data-nav="${view}" aria-label="${label}">
      <span>${icon(iconName)}</span><span>${label}</span>
    </button>`).join("")}</nav>`;
}

function menuMarkup(user) {
  if (!state.menuOpen) return "";
  const modules = isLeadership(user) ? LEADERSHIP_MODULES : EMPLOYEE_MODULES;
  const unread = unreadNotificationCount(user);
  return `
    <div class="menu-backdrop" data-action="close-menu"></div>
    <aside class="menu-sheet" aria-label="All Valour HUB modules">
      <div class="sheet-handle"></div>
      <div class="menu-user-card">
        ${avatarMarkup(user)}
        <div class="menu-user-copy">
          <strong>${escapeHtml(user.name)}</strong>
          <span>${escapeHtml(user.role || ROLE_LABELS[user.roleKey])}</span>
          <small>${state.serverConnected ? "Live connected" : "Connecting..."}</small>
        </div>
        <button class="menu-edit" type="button" data-action="profile" aria-label="Open profile">${icon("edit")}</button>
      </div>
      <div class="menu-list">${modules.map(([view, label, iconName]) => `
        <button class="menu-row" type="button" data-view="${view}">
          <span class="menu-row-copy"><span class="module-icon">${icon(iconName)}</span><span>${label}</span></span>
          ${icon("arrow")}
        </button>
      `).join("")}</div>
    </aside>`;
}

function todayAttendance(user) {
  const today = localDateKey();
  const records = (user.attendance || []).filter(item => item.dateKey === today);
  return {
    checkin: records.find(item => item.type === "checkin") || null,
    checkout: [...records].reverse().find(item => item.type === "checkout") || null,
    records
  };
}

function userTasks(user) {
  return isLeadership(user) ? data.tasks : data.tasks.filter(task => task.assigneeId === user.id);
}

function allowedAssignees(user) {
  if (["admin", "md"].includes(user.roleKey)) return data.users.filter(item => item.id !== user.id);
  if (user.roleKey === "manager") return data.users.filter(item => ["employee", "manager"].includes(item.roleKey) && item.id !== user.id);
  if (user.roleKey === "founder") return data.users.filter(item => ["cofounder", "md"].includes(item.roleKey));
  if (user.roleKey === "cofounder") return data.users.filter(item => ["founder", "md"].includes(item.roleKey));
  return [];
}

function completedTaskCount(user) {
  return userTasks(user).filter(task => task.status === "Completed").length;
}

function taskCard(task, user) {
  const assignee = data.users.find(item => item.id === task.assigneeId);
  const progress = task.status === "Completed" ? 100 : (task.status === "In Progress" ? 55 : task.status === "Review" ? 85 : 12);
  return `<button class="task-card ${priorityClass(task.priority)}" type="button" data-open-task="${escapeHtml(task.id)}">
    <div class="card-head"><h3 class="task-title">${escapeHtml(task.title)}</h3><span class="status-pill ${statusClass(task.status)}">${escapeHtml(task.status)}</span></div>
    ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ""}
    <div class="task-meta">
      <span class="chip">${escapeHtml(task.priority || "Normal")}</span>
      <span class="chip">${icon("calendar")} ${formatDate(task.dueDate)}</span>
      ${isLeadership(user) && assignee ? `<span class="chip">${escapeHtml(assignee.name)}</span>` : ""}
    </div>
    <div class="progress-bar"><span style="width:${Math.min(100, Math.max(0, progress))}%"></span></div>
  </button>`;
}

function employeeDashboard(user) {
  const attendance = todayAttendance(user);
  const tasks = userTasks(user);
  const pending = tasks.filter(task => task.status !== "Completed").length;
  const completed = tasks.filter(task => task.status === "Completed").length;
  const xp = 1250 + completed * 20 + (attendance.checkin ? 10 : 0);
  const productivity = tasks.length ? Math.max(72, Math.round((completed / tasks.length) * 100)) : 85;
  const nextTasks = tasks.filter(task => task.status !== "Completed").slice(0, 3);
  const firstName = escapeHtml((user.name || "").split(" ")[0] || user.name || "there");
  return `
    <div class="greeting">
      <p class="eyebrow">Valour workspace</p>
      <h1 class="page-title">Good ${greeting()}, ${firstName}</h1>
      <p class="page-subtitle">One focused step at a time. Hereâ€™s what needs your attention today.</p>
    </div>
      <section class="card card-pad dashboard-hero" style="display:grid;gap:12px;margin-top:2px">
      <div class="card-head" style="align-items:flex-start">
        <div>
          <span class="eyebrow">Today's attendance</span>
          <h3 class="list-title">${attendance.checkin ? attendance.checkin.time : "Not checked in"}</h3>
          <p class="list-copy" style="margin:4px 0 0">${attendance.checkout ? `Checked out at ${escapeHtml(attendance.checkout.time)}` : attendance.checkin ? "You are currently working" : "Mark attendance to begin your day"}</p>
        </div>
        <span class="status-pill ${attendance.checkin ? "completed" : "pending"}">${attendance.checkin ? "In" : "Out"}</span>
      </div>
      <div class="dashboard-snapshot">
        <div><strong>${pending}</strong><span>Open tasks</span></div>
        <div><strong>${completed}</strong><span>Completed</span></div>
        <div><strong>${attendance.checkin ? "1" : "0"}</strong><span>Attendance</span></div>
        <div><strong>${productivity}%</strong><span>Focus</span></div>
      </div>
        <div class="hero-actions" style="margin-top:0">
          <button class="hero-action" type="button" data-action="${attendance.checkin ? (attendance.checkout ? "view-attendance" : "checkout") : "checkin"}">${attendance.checkin ? (attendance.checkout ? "View record" : "Check out") : "Check in now"}</button>
          <button class="hero-action secondary" type="button" data-view="tasks">View my tasks</button>
        </div>
      </section>
      ${sectionHeading("Today at a glance")}
      <div class="stats-grid">
        ${statCard("Pending tasks", pending, pending ? "Keep the momentum going" : "Everything is complete", "var(--orange)")}
      ${statCard("Completed", completed, "+20 XP for each task", "var(--accent)")}
      ${statCard("Leave balance", "10 days", "7 sick Ã‚Â· 3 emergency", "var(--aqua)")}
      ${statCard("Productivity", `${productivity}%`, "Weekly performance score", "var(--blue)")}
    </div>
    ${sectionHeading("Priority work", "View all", "tasks")}
    ${nextTasks.length ? nextTasks.map(task => taskCard(task, user)).join("") : emptyState("check", "You're all caught up", "New tasks assigned to you will appear here.", "View tasks", "tasks", "view")}
    ${sectionHeading("Agency update")}
    ${(data.hub.announcements || []).slice(0, 1).map(item => `<div class="announcement-card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p><time>${formatDate(item.createdAt, { day: "numeric", month: "long" })}</time></div>`).join("")}
  `;
}

function leadershipDashboard(user) {
  const activeClients = data.clients.length;
  const tasks = data.tasks;
  const pending = tasks.filter(task => task.status !== "Completed").length;
  const present = data.users.filter(member => todayAttendance(member).checkin).length;
  const approvals = (data.hub.approvals || []).filter(item => item.status === "Pending").length;
  const reviewItems = (data.hub.contentItems || []).filter(item => ["Review", "Pending"].includes(item.creativeStatus)).slice(0, 3);
  const schedule = [
    ...(data.hub.meetings || []).map(item => ({ title: item.title, type: "Meeting", date: item.date })),
    ...tasks.filter(task => task.dueDate).map(task => ({ title: task.title, type: "Task", date: task.dueDate }))
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const firstName = escapeHtml((user.name || "").split(" ")[0] || user.name || "there");
  return `
    <div class="greeting">
      <p class="eyebrow">Valour workspace</p>
      <h1 class="page-title">Good ${greeting()}, ${firstName}</h1>
      <p class="page-subtitle">One focused step at a time. Here’s what needs your attention today.</p>
    </div>
      <section class="card card-pad dashboard-hero" style="display:grid;gap:12px;margin-top:2px">
      <div class="dashboard-hero-top">
        <div>
          <span class="eyebrow">Today at a glance</span>
          <h3 class="list-title">${pending} open</h3>
          <p class="list-copy" style="margin:4px 0 0">${approvals} approvals waiting · ${present}/${data.users.length} present</p>
        </div>
        <span class="status-pill ${pending ? "pending" : "completed"}">${pending ? "Live" : "Clear"}</span>
      </div>
      <div class="dashboard-snapshot">
        <div><strong>${pending}</strong><span>Open tasks</span></div>
        <div><strong>${activeClients}</strong><span>Clients</span></div>
        <div><strong>${approvals}</strong><span>Approvals</span></div>
        <div><strong>${present}/${data.users.length}</strong><span>Present</span></div>
      </div>
      <div class="hero-progress"><span style="width:${Math.min(100, Math.max(22, (pending / Math.max(1, tasks.length)) * 100))}%"></span></div>
        <div class="hero-actions" style="margin-top:0"><button class="hero-action" type="button" data-view="tasks">View tasks</button><button class="hero-action secondary" type="button" data-view="approvals">Approvals</button></div>
      </section>
      ${sectionHeading("Agency pulse")}
      <div class="stats-grid">
        ${statCard("Active clients", activeClients, "All managed workspaces", "var(--accent)")}
      ${statCard("Tasks pending", pending, `${tasks.filter(item => item.status === "Review").length} waiting for review`, "var(--orange)")}
      ${statCard("Team present", `${present}/${data.users.length}`, "Live attendance", "var(--aqua)")}
      ${statCard("Approvals", approvals, "Design, content & leave", "var(--purple)")}
    </div>
    ${sectionHeading("Creative pipeline", "Open scheduler", "scheduler")}
    ${reviewItems.length ? reviewItems.map(item => `<button class="content-card" type="button" data-view="creative-review"><div class="scheduler-row"><span class="date-tile"><strong>${formatDate(item.date, { day: "2-digit" })}</strong><span>${formatDate(item.date, { month: "short" })}</span></span><div><h3 class="list-title">${escapeHtml(item.title)}</h3><p class="list-copy">${escapeHtml(item.client)} · ${escapeHtml(item.platform)} ${escapeHtml(item.type)}</p></div><span class="status-pill ${statusClass(item.creativeStatus)}">${escapeHtml(item.creativeStatus)}</span></div></button>`).join("") : emptyState("review", "Creative pipeline is clear", "New designs and videos will appear here for review.", "Schedule content", "content", "modal")}
    ${sectionHeading("Today's plan", "Quick view", "tasks")}
    ${schedule.length ? schedule.map(item => `<div class="list-card"><div class="card-head"><div><span class="eyebrow">${escapeHtml(item.type)}</span><h3 class="list-title">${escapeHtml(item.title)}</h3></div><span class="chip">${formatDate(item.date)}</span></div></div>`).join("") : emptyState("tasks", "Nothing scheduled", "Tasks and meetings with dates will appear here.", "Create task", "task", "modal")}
    ${sectionHeading("Upcoming meetings", "View all", "meetings")}
    ${(data.hub.meetings || []).slice(0, 2).map(item => `<button class="meeting-card" type="button" data-view="meetings"><div class="card-head"><h3 class="list-title">${escapeHtml(item.title)}</h3><span class="status-pill progress">${escapeHtml(item.time)}</span></div><p class="list-copy">${formatDate(item.date, { weekday: "short", day: "numeric", month: "short" })} · ${escapeHtml(item.attendees)}</p></button>`).join("")}
  `;
}
function dashboardMarkup(user) {
  return isLeadership(user) ? leadershipDashboard(user) : employeeDashboard(user);
}

function activeClientContext() {
  return state.clientContextId ? data.clients.find(client => client.id === state.clientContextId) || null : null;
}

function recordBelongsToClient(record, client) {
  if (!client || !record) return true;
  const names = [record.client, record.clientName].filter(Boolean).map(value => String(value).trim().toLowerCase());
  return record.clientId === client.id || names.includes(String(client.name || "").trim().toLowerCase());
}

function tasksMarkup(user) {
  const client = activeClientContext();
  const tasks = userTasks(user).filter(task => recordBelongsToClient(task, client));
  const filters = ["All", "To Do", "In Progress", "Review", "Completed"];
  const visible = tasks.filter(task => state.filter === "All" || task.status === state.filter)
    .filter(task => !state.search || `${task.title} ${task.description || ""}`.toLowerCase().includes(state.search.toLowerCase()));
  return `
    <div class="greeting"><h1 class="page-title">${client ? `${escapeHtml(client.name)} tasks` : isLeadership(user) ? "Plan. Assign. Deliver." : "Your task board"}</h1></div>
    <div class="stats-grid">
      ${statCard("In progress", tasks.filter(item => item.status === "In Progress").length, "Active work", "var(--blue)")}
      ${statCard("Review", tasks.filter(item => item.status === "Review").length, "Waiting for feedback", "var(--purple)")}
    </div>
    <label class="search-field">${icon("search")}<input class="input" type="search" data-search placeholder="Search tasks" value="${escapeHtml(state.search)}"></label>
    <div class="filter-row">${filters.map(filter => `<button class="filter-chip ${state.filter === filter ? "active" : ""}" type="button" data-filter="${filter}">${filter}</button>`).join("")}</div>
    ${visible.length ? visible.map(task => taskCard(task, user)).join("") : emptyState("tasks", "No tasks found", "Change the filter or create a new task.", "Create task", "task", "modal")}
    ${isLeadership(user) ? `<button class="floating-add" type="button" data-modal="task" ${client ? `data-client-id="${escapeHtml(client.id)}" data-client-name="${escapeHtml(client.name)}"` : ""}>${icon("plus")} Assign task</button>` : ""}
  `;
}

function attendanceHistory(user) {
  const entries = [...(user.attendance || [])].reverse();
  if (!entries.length) return emptyState("attendance", "No attendance recorded", "Your check-ins and check-outs will appear here.", "Check in now", "checkin", "action");
  return entries.slice(0, 10).map(entry => `<div class="timeline-item"><span class="timeline-dot">${icon(entry.type === "checkin" ? "location" : "check")}</span><div class="timeline-copy"><strong>${entry.type === "checkin" ? "Checked in" : "Checked out"}</strong><span>${escapeHtml(entry.date || formatDate(entry.dateKey, { day: "numeric", month: "long" }))}</span></div><span class="timeline-time">${escapeHtml(entry.time)}</span>${editModeActive(user) ? `<button class="icon-btn item-edit" type="button" data-modal="attendance-record" data-user-id="${escapeHtml(user.id)}" data-edit-id="${escapeHtml(entry.id)}" aria-label="Edit attendance">${icon("edit")}</button>` : ""}</div>`).join("");
}

function attendanceMarkup(user) {
  const today = todayAttendance(user);
  const working = Boolean(today.checkin && !today.checkout);
  return `
    <div class="greeting"><h1 class="page-title">Make today count.</h1></div>
    <div class="card card-pad">
      <div class="attendance-clock"><strong id="liveClock">${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong><span>${formatDate(localDateKey(), { weekday: "long", day: "numeric", month: "long" })}</span></div>
      <div class="attendance-actions"><button class="btn accent" type="button" data-action="checkin" ${today.checkin ? "disabled" : ""}>${icon("location")} Check in</button><button class="btn secondary" type="button" data-action="checkout" ${!working ? "disabled" : ""}>${icon("check")} Check out</button></div>
    </div>
    ${sectionHeading("Today's record")}
    <div class="stats-grid">
      ${statCard("Check in", today.checkin?.time || "Ã¢â‚¬â€", today.checkin?.location || "Not marked", "var(--accent)")}
      ${statCard("Check out", today.checkout?.time || "Ã¢â‚¬â€", today.checkout ? "Day completed" : working ? "Currently working" : "Not marked", "var(--orange)")}
      ${statCard("Working hours", today.checkin ? (today.checkout ? "8h 12m" : "Live") : "0h 00m", "Monthly avg. 7h 48m", "var(--blue)")}
      ${statCard("This month", "92%", "1 late arrival Ã‚Â· 4h overtime", "var(--aqua)")}
    </div>
    ${sectionHeading("Attendance history")}
    <div class="card card-pad timeline">${attendanceHistory(user)}</div>
  `;
}

function leaveCard(item, admin = false) {
  return `<div class="list-card"><div class="card-head"><h3 class="list-title">${escapeHtml(item.employeeName || item.type)}${admin ? ` Ã‚Â· ${escapeHtml(item.type)}` : ""}</h3><span class="status-pill ${statusClass(item.status)}">${escapeHtml(item.status)}</span></div><p class="list-copy">${formatDate(item.fromDate, { day: "numeric", month: "short" })} Ã¢â‚¬â€ ${formatDate(item.toDate, { day: "numeric", month: "short" })} Ã‚Â· ${escapeHtml(item.reason || "No reason added")}</p>${admin && item.status === "Pending" ? `<div class="approval-actions"><button class="btn small secondary" type="button" data-hub-update="leaves" data-id="${escapeHtml(item.id)}" data-status="Rejected">Reject</button><button class="btn small accent" type="button" data-hub-update="leaves" data-id="${escapeHtml(item.id)}" data-status="Approved">Approve</button></div>` : ""}</div>`;
}

function leaveMarkup(user, admin = false) {
  const leaves = (data.hub.leaves || []).filter(item => admin || item.ownerId === user.id);
  const monthKey = localDateKey().slice(0, 7);
  const monthLeaves = leaves.filter(item => String(item.fromDate || item.toDate || "").slice(0, 7) === monthKey);
  const totalDays = monthLeaves.reduce((sum, item) => sum + Number(item.days || 0), 0);
  const typeTotals = monthLeaves.reduce((acc, item) => {
    const key = String(item.type || "Other").trim() || "Other";
    acc[key] = (acc[key] || 0) + Number(item.days || 0);
    return acc;
  }, {});
  const typeEntries = Object.entries(typeTotals).sort((a, b) => b[1] - a[1]);
  const palette = ["var(--accent)", "var(--blue)", "var(--orange)", "var(--purple)", "var(--aqua)", "var(--red)"];
  const pieGradient = typeEntries.length
    ? `conic-gradient(${typeEntries.map(([label, value], index) => {
        const start = (typeEntries.slice(0, index).reduce((sum, [, v]) => sum + v, 0) / Math.max(1, totalDays)) * 360;
        const end = ((typeEntries.slice(0, index + 1).reduce((sum, [, v]) => sum + v, 0)) / Math.max(1, totalDays)) * 360;
        return `${palette[index % palette.length]} ${start}deg ${end}deg`;
      }).join(", ")})`
    : `conic-gradient(var(--accent) 0 360deg)`;
  return `
    <div class="greeting"><h1 class="page-title">${admin ? "Review leave requests." : "Plan your leave."}</h1></div>
    <div class="card card-pad leave-summary">
      <div class="leave-summary-chart">
        <div class="leave-pie" style="background:${pieGradient}"></div>
        <div class="leave-pie-label">
          <strong>${totalDays || 0}</strong>
          <span>days this month</span>
        </div>
      </div>
      <div class="leave-summary-copy">
        <p class="eyebrow">Monthly review</p>
        <h2 class="section-title" style="margin:0">Leave taken this month</h2>
        <div class="leave-summary-list">
          ${typeEntries.length ? typeEntries.map(([label, value], index) => `<div class="leave-summary-item"><span class="leave-swatch" style="background:${palette[index % palette.length]}"></span><strong>${escapeHtml(label)}</strong><span>${Number(value)} days</span></div>`).join("") : `<p class="page-subtitle" style="margin:0">No leave has been taken this month yet.</p>`}
        </div>
      </div>
    </div>
    ${sectionHeading(admin ? "All requests" : "My requests")}
    ${leaves.length ? leaves.map(item => leaveCard(item, admin)).join("") : emptyState("leave", "No leave requests", admin ? "New employee requests will appear here." : "Your applications will appear here.", admin ? "Open leave board" : "Apply leave", admin ? "leave-admin" : "leave", admin ? "view" : "modal")}
    ${!admin ? `<button class="floating-add" type="button" data-modal="leave">${icon("plus")} Apply leave</button>` : ""}
  `;
}

function selfTasksMarkup(user) {
  const tasks = (data.hub.selfTasks || []).filter(item => item.ownerId === user.id);
  return `
    <div class="greeting"><h1 class="page-title">Goals you own.</h1></div>
    <div class="page-banner"><span class="module-icon">${icon("selftask")}</span><div><strong>Private workspace</strong><p>Self tasks are separate from work assigned by your manager.</p></div></div>
    ${tasks.length ? tasks.map(item => `<button class="task-card ${priorityClass(item.priority)}" type="button" data-cycle-self-task="${escapeHtml(item.id)}"><div class="card-head"><h3 class="task-title">${escapeHtml(item.title)}</h3><span class="status-pill ${statusClass(item.status)}">${escapeHtml(item.status)}</span></div><div class="task-meta"><span class="chip">${escapeHtml(item.priority)}</span><span class="chip">${formatDate(item.dueDate)}</span></div><div class="progress-bar"><span style="width:${Number(item.progress || 0)}%"></span></div></button>`).join("") : emptyState("selftask", "No self tasks", "Create a personal goal, reminder, or learning task.", "New self task", "self-task", "modal")}
    <button class="floating-add" type="button" data-modal="self-task">${icon("plus")} New self task</button>
  `;
}

function notesMarkup(user) {
  const notes = (data.hub.notes || []).filter(item => item.ownerId === user.id)
    .filter(item => !state.search || `${item.title} ${item.body} ${item.category}`.toLowerCase().includes(state.search.toLowerCase()));
  return `
    <div class="greeting"><h1 class="page-title">Your private thinking space.</h1></div>
    <div class="page-banner"><span class="module-icon">${icon("vault")}</span><div><strong>Private by default</strong><p>Every personal note is visible only to your account.</p></div></div>
    <label class="search-field">${icon("search")}<input class="input" type="search" data-search placeholder="Search private notes" value="${escapeHtml(state.search)}"></label>
    <div class="notes-grid">${notes.map(note => `<button class="note-card" type="button" data-modal="note" data-edit-id="${escapeHtml(note.id)}"><span class="tag">${escapeHtml(note.category)}</span><h3>${escapeHtml(note.title)}</h3><p>${escapeHtml(note.body)}</p><time>${formatDate(note.createdAt, { day: "numeric", month: "short" })}</time></button>`).join("")}</div>
    ${!notes.length ? emptyState("note", "No notes found", "Add a private thought or try another search.", "New note", "note", "modal") : ""}
    <button class="floating-add" type="button" data-modal="note">${icon("plus")} New note</button>
  `;
}

function performanceMarkup(user) {
  const tasks = userTasks(user);
  const completed = tasks.filter(item => item.status === "Completed").length;
  const taskScore = tasks.length ? Math.max(78, Math.round((completed / tasks.length) * 100)) : 85;
  return `
    <div class="greeting"><h1 class="page-title">Progress you can see.</h1></div>
    <div class="card ring-row"><div class="ring" style="--progress:92"><div class="ring-label"><strong>92%</strong><span>Attendance</span></div></div><div class="ring" style="--progress:${taskScore}"><div class="ring-label"><strong>${taskScore}%</strong><span>Tasks</span></div></div></div>
    ${sectionHeading("Performance snapshot")}
    <div class="performance-grid">${statCard("Avg. completion", "2h 45m", "18m faster this week", "var(--blue)")}${statCard("Current streak", "12 days", "Personal best: 21", "var(--orange)")}${statCard("Weekly score", "875", "+12% from last week", "var(--accent)")}${statCard("Agency rank", "#7", "Up two positions", "var(--purple)")}</div>
    ${sectionHeading("Weekly activity")}
    <div class="card card-pad"><div class="bar-chart">${[["M",55],["T",78],["W",64],["T",92],["F",86],["S",42],["S",22]].map(([day, value]) => `<div class="bar"><span style="height:${value}%"></span>${day}</div>`).join("")}</div></div>
    ${sectionHeading("Achievements", "View rewards", "rewards")}
    <div class="card card-pad"><div class="badge-row">${[["reward","Fast finisher"],["check","Perfect week"],["ideas","Idea maker"],["analytics","Top 10"],["users","Team player"]].map(([iconName,label]) => `<div class="achievement"><span class="badge-medal">${icon(iconName)}</span><span>${label}</span></div>`).join("")}</div></div>
  `;
}

function rewardsMarkup(user) {
  const completed = completedTaskCount(user);
  const xp = 1250 + completed * 20;
  const xpItems = [["Attendance", "+10 XP"],["Task completed", "+20 XP"],["Early completion", "+30 XP"],["Client appreciation", "+50 XP"],["Perfect attendance", "+100 XP"],["Idea accepted", "+40 XP"],["Helping others", "+25 XP"]];
  return `
    <div class="greeting"><h1 class="page-title">Grow through great work.</h1></div>
    <section class="hero-card"><div class="hero-top"><div><span class="hero-kicker">Current level</span><strong class="hero-value">Executive</strong><span class="hero-copy">${xp} XP Ã‚Â· 250 XP to Senior</span></div><div class="hero-badge">${xp}</div></div><div class="hero-progress"><span style="width:72%"></span></div></section>
    ${sectionHeading("How you earn XP")}
    <div class="card card-pad">${xpItems.map(([label, value]) => `<div class="profile-row"><span class="list-leading"><span class="tiny-icon">${icon("reward")}</span>${label}</span><span class="status-pill completed">${value}</span></div>`).join("")}</div>
    ${sectionHeading("Leaderboard")}
    <div class="card card-pad">${data.users.slice(0, 5).map((member, index) => `<div class="person-card" style="box-shadow:none;margin:0;border-width:0 0 1px;border-radius:0"><strong>#${index + 1}</strong>${avatarMarkup(member, "small")}<div class="person-copy"><strong>${escapeHtml(member.name)}</strong><span>${1450 - index * 95} XP</span></div></div>`).join("")}</div>
  `;
}

function calendarCells(date, eventDates = new Set()) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i += 1) cells.push('<span class="calendar-cell muted"></span>');
  for (let day = 1; day <= total; day += 1) {
    const key = localDateKey(new Date(year, month, day));
    cells.push(`<button class="calendar-cell ${key === localDateKey() ? "today" : ""} ${eventDates.has(key) ? "has-event" : ""}" type="button" data-date="${key}"><span class="calendar-day">${day}</span>${eventDates.has(key) ? '<span class="calendar-dot"></span>' : ""}</button>`);
  }
  return cells.join("");
}

function calendarMarkup(user, agency = false) {
  const items = [
    ...userTasks(user).filter(task => task.dueDate).map(task => ({ title: task.title, date: task.dueDate, type: "Task" })),
    ...(data.hub.meetings || []).map(item => ({ title: item.title, date: item.date, type: "Meeting" })),
    ...(agency ? (data.hub.contentItems || []).map(item => ({ title: item.title, date: item.date, type: "Content" })) : [])
  ];
  const eventDates = new Set(items.map(item => item.date));
  return `
    <div class="greeting"><h1 class="page-title">Everything on time.</h1></div>
    <div class="card calendar-card"><div class="calendar-head"><button class="icon-btn" type="button" data-calendar-shift="-1">${icon("back")}</button><strong>${state.calendarDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</strong><button class="icon-btn" type="button" data-calendar-shift="1">${icon("arrow")}</button></div><div class="calendar-legend"><span class="legend-chip"><span class="legend-dot task"></span>Tasks</span><span class="legend-chip"><span class="legend-dot meeting"></span>Meetings</span><span class="legend-chip"><span class="legend-dot content"></span>Content</span><span class="legend-chip"><span class="legend-dot deadline"></span>Deadlines</span></div><div class="calendar-grid">${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day => `<span class="calendar-label">${day[0]}</span>`).join("")}${calendarCells(state.calendarDate, eventDates)}</div></div>
    ${sectionHeading("Upcoming")}
    ${items.length ? items.sort((a,b) => a.date.localeCompare(b.date)).slice(0, 8).map(item => `<div class="list-card"><div class="scheduler-row"><span class="date-tile"><strong>${formatDate(item.date, { day: "2-digit" })}</strong><span>${formatDate(item.date, { month: "short" })}</span></span><div><h3 class="list-title">${escapeHtml(item.title)}</h3><p class="list-copy">${escapeHtml(item.type)}</p></div><span class="status-pill progress">${escapeHtml(item.type)}</span></div></div>`).join("") : emptyState("calendar", "Your calendar is open", "Upcoming work and meetings will appear here.", "Add event", "meeting", "modal")}
    ${agency ? `<button class="floating-add" type="button" data-modal="meeting">${icon("plus")} Add event</button>` : ""}
  `;
}
function filesMarkup(user) {
  const client = activeClientContext();
  const files = (data.hub.files || []).filter(item => client ? recordBelongsToClient(item, client) : (!item.ownerId || item.ownerId === user.id));
  const cards = files.map(item => {
    const body = `<div class="person-card" style="margin:0;padding:0;border:0;box-shadow:none"><span class="module-icon">${icon("files")}</span><div class="person-copy"><strong>${escapeHtml(item.name)}</strong><span>${Number(item.count || 0)} files Ã‚Â· Updated ${formatDate(item.updatedAt)}</span></div>${icon("arrow")}</div>`;
    return item.link ? `<a class="folder-card" href="${escapeHtml(safeExternalUrl(item.link))}" target="_blank" rel="noopener noreferrer nofollow">${body}</a>` : `<button class="folder-card" type="button" data-modal="file" data-edit-id="${escapeHtml(item.id)}">${body}</button>`;
  }).join("");
  return `<div class="greeting"><h1 class="page-title">${client ? `${escapeHtml(client.name)} files` : "Everything within reach."}</h1></div><label class="search-field">${icon("search")}<input class="input" type="search" placeholder="Search files"></label>${cards || emptyState("files", "No files yet", "Add the first file or folder for this client.", "Add file", "file", "modal")}<button class="floating-add" type="button" data-modal="file" ${client ? `data-client-id="${escapeHtml(client.id)}" data-client-name="${escapeHtml(client.name)}"` : ""}>${icon("upload")} Add file</button>`;
}

function driveManagerMarkup() {
  const client = activeClientContext();
  const items = [...(data.hub.driveLinks || [])]
    .filter(item => recordBelongsToClient(item, client))
    .filter(item => !state.search || `${item.name} ${item.link}`.toLowerCase().includes(state.search.toLowerCase()));
  return `<div class="greeting"><h1 class="page-title">${client ? `${escapeHtml(client.name)} drive links` : "Keep shared links ready."}</h1></div><label class="search-field">${icon("search")}<input class="input" type="search" data-search placeholder="Search drive links" value="${escapeHtml(state.search)}"></label>${items.length ? items.map(item => `<div class="list-card"><a href="${escapeHtml(safeExternalUrl(item.link))}" target="_blank" rel="noopener noreferrer nofollow"><div class="card-head"><h3 class="list-title">${escapeHtml(item.name)}</h3><span class="status-pill completed">Open</span></div><p class="list-copy">${escapeHtml(item.link)}</p></a>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="drive" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit drive link">${icon("edit")}</button>` : ""}</div>`).join("") : emptyState("link", "No drive links yet", "Save folders, files, or shortcuts here.", "Add drive link", "drive", "modal")}<button class="floating-add" type="button" data-modal="drive" ${client ? `data-client-id="${escapeHtml(client.id)}"` : ""}>${icon("plus")} Add drive link</button>`;
}

function learningMarkup() {
  return `<div class="greeting"><h1 class="page-title">Build your next skill.</h1></div>${(data.hub.learning || []).map(item => `<div class="list-card"><div class="card-head"><h3 class="list-title">${escapeHtml(item.title)}</h3><span class="status-pill ${item.progress === 100 ? "completed" : "progress"}">${Number(item.progress)}%</span></div><p class="list-copy">${escapeHtml(item.category)} Ã‚Â· ${escapeHtml(item.duration)}</p><div class="progress-bar"><span style="width:${Number(item.progress)}%"></span></div><button class="btn small secondary" type="button" style="margin-top:12px">${item.progress === 100 ? "View certificate" : "Continue learning"}</button></div>`).join("")}`;
}

function notificationsMarkup() {
  const user = currentUser();
  const stored = [...appNotifications(user)].reverse();
  return `<div class="greeting"><h1 class="page-title">Stay in the loop.</h1></div><div class="menu-footer" style="margin:0 0 12px"><button class="btn secondary" type="button" data-action="mark-all-read">${icon("check")} Mark all read</button><button class="btn secondary" type="button" data-action="enable-notifications">${icon("bell")} Enable alerts</button></div>${stored.length ? stored.map(item => `<div class="notification-card ${item.read ? "" : "is-unread"}"><div class="card-head"><span class="module-icon">${icon(item.type === "task" ? "tasks" : "bell")}</span>${!item.read ? '<span class="status-pill pending">New</span>' : ""}${editModeActive(user) ? `<button class="icon-btn item-edit" type="button" data-modal="notification" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit notification">${icon("edit")}</button>` : ""}</div><h3 class="list-title" style="margin-top:10px">${escapeHtml(item.title)}</h3><p class="list-copy">${escapeHtml(item.message)}</p><div class="task-meta"><span class="chip">${formatDate(item.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>${item.recipientId ? `<span class="chip">${escapeHtml(item.recipientId)}</span>` : ""}</div></div>`).join("") : emptyState("bell", "No notifications", "New task and workspace updates will appear here.", "Enable alerts", "enable-notifications", "action")}`;
}

function profileMarkup(user) {
  const roleLabel = escapeHtml(user.role || ROLE_LABELS[user.roleKey]);
  const handle = escapeHtml(user.username || user.email || "Valour member");
  const location = escapeHtml(user.location || "UK");
  const photoMarkup = user.photo
    ? `<img class="profile-photo-image" src="${escapeHtml(user.photo)}" alt="${escapeHtml(user.name)}" loading="lazy" decoding="async">`
    : `<div class="profile-photo-fallback"><span>${escapeHtml(user.initials || initials(user.name))}</span></div>`;
  const badges = [
    ["Completed tasks", data.tasks.filter(item => item.status === "Completed").length],
    ["Attendance", `${Math.round((data.users.filter(member => todayAttendance(member).checkin).length / Math.max(1, data.users.length)) * 100)}%`],
    ["Clients", data.clients.length],
    ["Projects", (data.hub.contentItems || []).length]
  ];
  const activity = [
    ...data.tasks.filter(item => item.updatedAt || item.createdAt).slice(0, 3).map(item => ({ label: item.title, meta: item.status })),
    ...(data.hub.meetings || []).slice(0, 2).map(item => ({ label: item.title, meta: "Meeting" }))
  ];
  return `
    <section class="profile-card profile-card--hero">
      <button class="profile-photo-frame" type="button" data-modal="profile" aria-label="Edit profile photo">
        ${photoMarkup}
      </button>
      <div class="profile-copy profile-copy--hero">
        <h3>${escapeHtml(user.name)}</h3>
        <p>${roleLabel} · ${location}</p>
        <span>${handle}</span>
      </div>
      <div class="profile-stats profile-stats--hero">
        <article class="profile-stat">
          <span>Name</span>
          <strong>${escapeHtml(user.name)}</strong>
        </article>
        <article class="profile-stat">
          <span>Role</span>
          <strong>${roleLabel}</strong>
        </article>
        <article class="profile-stat">
          <span>Performance</span>
          <strong>96%</strong>
        </article>
      </div>
      <div class="profile-badge-row">${badges.map(([label, value]) => `<span class="profile-badge"><strong>${value}</strong><span>${escapeHtml(label)}</span></span>`).join("")}</div>
      <div class="profile-action-wrap">
        <button class="profile-edit-btn" type="button" data-modal="profile">${icon("edit")} Edit Profile</button>
      </div>
      <div class="profile-activity">${activity.length ? activity.map(item => `<div class="activity-item"><span class="activity-dot"></span><div><strong>${escapeHtml(item.label)}</strong><span>${escapeHtml(item.meta)}</span></div></div>`).join("") : `<div class="activity-empty">Recent activity will appear here.</div>`}</div>
    </section>
    <div class="profile-menu profile-menu--stack">
      <button class="profile-row" type="button" data-modal="profile"><span class="list-leading"><span class="tiny-icon">${icon("user")}</span>Personal Details</span>${icon("arrow")}</button>
      <button class="profile-row" type="button" data-modal="password"><span class="list-leading"><span class="tiny-icon">${icon("vault")}</span>Change Password</span>${icon("arrow")}</button>
      <button class="profile-row" type="button" data-action="settings"><span class="list-leading"><span class="tiny-icon">${icon("settings")}</span>Settings</span>${icon("arrow")}</button>
      <button class="profile-row" type="button" data-view="files"><span class="list-leading"><span class="tiny-icon">${icon("files")}</span>Documents</span>${icon("arrow")}</button>
      <button class="profile-row" type="button" data-action="logout"><span class="list-leading"><span class="tiny-icon">${icon("logout")}</span>Logout</span>${icon("arrow")}</button>
    </div>`;
}
function clientsMarkup() {
  const clients = data.clients.filter(client => !state.search || client.name.toLowerCase().includes(state.search.toLowerCase()));
  return `<div class="greeting"><h1 class="page-title">Every client. One workspace.</h1></div><div class="stats-grid">${statCard("Active clients", data.clients.length, "Across the agency", "var(--accent)")}${statCard("Open tasks", data.tasks.filter(item => item.status !== "Completed").length, "Across all clients", "var(--orange)")}</div><label class="search-field">${icon("search")}<input class="input" type="search" data-search placeholder="Search clients" value="${escapeHtml(state.search)}"></label>${clients.map(client => {
    const taskCount = data.tasks.filter(task => recordBelongsToClient(task, client)).length;
    const contentCount = (data.hub.contentItems || []).filter(item => recordBelongsToClient(item, client)).length;
    return `<div class="client-card"><button class="client-open" type="button" data-client="${escapeHtml(client.id)}"><span class="client-logo">${escapeHtml(client.initials || initials(client.name))}</span><span class="client-copy"><strong>${escapeHtml(client.name)}</strong><span>${taskCount} tasks Ã‚Â· ${contentCount} content items</span></span>${icon("arrow")}</button>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="client" data-edit-id="${escapeHtml(client.id)}" aria-label="Edit client">${icon("edit")}</button>` : ""}</div>`;
  }).join("") || emptyState("clients", "No clients found", "Add a client to create its workspace.", "Add client", "client", "modal")}<button class="floating-add" type="button" data-modal="client">${icon("plus")} Add client</button>`;
}

function clientWorkspaceMarkup() {
  const client = data.clients.find(item => item.id === state.selectedClientId) || data.clients[0];
  if (!client) return emptyState("clients", "No client selected", "Add a client to create its workspace.");
  const workspaceItems = [["Overview","home"],["Brand profile","clients"],["Task board","tasks"],["Files","files"],["Password vault","vault"],["Content ideas","ideas"],["Meetings","meeting"],["Reports","reports"],["Drive Manager","link"]];
  const content = (data.hub.contentItems || []).filter(item => recordBelongsToClient(item, client));
  const clientTasks = data.tasks.filter(task => recordBelongsToClient(task, client) && task.status !== "Completed");
  const topItems = [...content.slice(0, 2).map(item => ({ label: item.title, meta: item.creativeStatus })), ...clientTasks.slice(0, 1).map(task => ({ label: task.title, meta: task.status }))];
  return `<section class="workspace-hero"><div class="user-line" style="gap:11px"><span class="client-logo">${escapeHtml(client.initials || initials(client.name))}</span><div><p class="hero-kicker">Client workspace</p><h2 style="margin:3px 0 0;font-size:20px">${escapeHtml(client.name)}</h2></div>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="client" data-edit-id="${escapeHtml(client.id)}" aria-label="Edit client">${icon("edit")}</button>` : ""}</div><div class="client-stats"><div class="client-stat"><strong>${content.length}</strong><span>Content items</span></div><div class="client-stat"><strong>${clientTasks.length}</strong><span>Open tasks</span></div></div><div class="client-mini-feed">${topItems.length ? topItems.map(item => `<div class="activity-item"><span class="activity-dot"></span><div><strong>${escapeHtml(item.label)}</strong><span>${escapeHtml(item.meta)}</span></div></div>`).join("") : `<div class="activity-empty">This client is ready for first work.</div>`}</div></section>${sectionHeading("Workspace")}<div class="workspace-menu">${workspaceItems.map(([label,iconName]) => `<button class="workspace-link" type="button" data-workspace-link="${escapeHtml(label)}" data-client-id="${escapeHtml(client.id)}"><span class="tiny-icon">${icon(iconName)}</span>${label}</button>`).join("")}</div>${sectionHeading("Current delivery")} ${content.length ? content.map(item => `<div class="content-card"><div class="card-head"><h3 class="list-title">${escapeHtml(item.title)}</h3><span class="status-pill ${statusClass(item.creativeStatus)}">${escapeHtml(item.creativeStatus)}</span>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="content" data-edit-id="${escapeHtml(item.id)}" data-client-name="${escapeHtml(client.name)}" aria-label="Edit content">${icon("edit")}</button>` : ""}</div><p class="list-copy">${escapeHtml(item.platform)} · ${escapeHtml(item.type)} · Due ${formatDate(item.date)}</p></div>`).join("") : emptyState("content", "No content scheduled", "Add a content item for this client.", "Add content", "content", "modal")}<button class="floating-add" type="button" data-modal="content" data-client-name="${escapeHtml(client.name)}">${icon("plus")} Add content</button>`;
}
function schedulerMarkup() {
  const items = (data.hub.contentItems || []).filter(item => state.filter === "All" || item.postingStatus === state.filter);
  const filters = ["All", "Draft", "Scheduled", "Posted"];
  return `
    <div class="greeting"><h1 class="page-title">Sheet-style content board.</h1></div>
    <div class="stats-grid">
      ${statCard("Today's posts", items.filter(item => item.date === localDateKey()).length, "Across all platforms", "var(--accent)")}
      ${statCard("Content pending", items.filter(item => item.approvalStatus === "Pending").length, "Waiting for approval", "var(--orange)")}
      ${statCard("Scheduled", items.filter(item => item.postingStatus === "Scheduled").length, "Ready to publish", "var(--blue)")}
      ${statCard("Posted", items.filter(item => item.postingStatus === "Posted").length, "Already live", "var(--aqua)")}
    </div>
    <div class="filter-row">${filters.map(filter => `<button class="filter-chip ${state.filter === filter ? "active" : ""}" type="button" data-filter="${filter}">${filter}</button>`).join("")}</div>
    <div class="sheet-wrap">
      <div class="sheet-toolbar">
        <strong>Content Sheet</strong>
        <span>${items.length} rows</span>
      </div>
      <div class="sheet-grid sheet-header">
        <span>Day</span>
        <span>Date</span>
        <span>Type</span>
        <span>Note</span>
        <span>Status</span>
        <span>Post</span>
      </div>
      ${items.map(item => `
          <div class="sheet-grid sheet-row">
            <span class="sheet-cell" data-label="Day">${escapeHtml(formatDate(item.date, { weekday: "long" }))}</span>
            <span class="sheet-cell" data-label="Date">${escapeHtml(formatDate(item.date, { month: "short", day: "numeric" }))}</span>
            <span class="sheet-cell" data-label="Type"><span class="chip sheet-chip">${escapeHtml(item.type)}</span></span>
            <span class="sheet-cell sheet-desc" data-label="Note">
              <strong>${escapeHtml(item.title)}</strong>
              <small>${escapeHtml(item.client)} Ã‚Â· ${escapeHtml(item.platform)}</small>
            </span>
            <span class="sheet-cell" data-label="Status"><span class="status-pill ${statusClass(item.creativeStatus)}">${escapeHtml(item.creativeStatus)}</span></span>
            <span class="sheet-cell" data-label="Post"><span class="status-pill completed">${escapeHtml(item.postingStatus)}</span>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="content" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit content">${icon("edit")}</button>` : ""}</span>
          </div>`).join("")}
    </div>
    <button class="floating-add" type="button" data-modal="content">${icon("plus")} Schedule content</button>`;
}

function employeesMarkup() {
  const employees = data.users.filter(member => !state.search || `${member.name} ${member.role}`.toLowerCase().includes(state.search.toLowerCase()));
  return `<div class="greeting"><h1 class="page-title">Your team, supported.</h1></div><div class="stats-grid">${statCard("Employees", data.users.length, `${data.users.filter(item => item.roleKey === "employee").length} team members`, "var(--accent)")}${statCard("Present today", data.users.filter(member => todayAttendance(member).checkin).length, "Live attendance", "var(--aqua)")}</div><label class="search-field">${icon("search")}<input class="input" type="search" data-search placeholder="Search employees" value="${escapeHtml(state.search)}"></label>${employees.map(member => `<div class="person-card"><span>${avatarMarkup(member)}</span><span class="person-copy"><strong>${escapeHtml(member.name)}</strong><span>${escapeHtml(member.role || ROLE_LABELS[member.roleKey])} Ã‚Â· ${escapeHtml(member.email || member.username)}</span></span><span class="status-pill ${todayAttendance(member).checkin ? "completed" : "pending"}">${todayAttendance(member).checkin ? "Present" : "Not in"}</span>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="employee" data-edit-id="${escapeHtml(member.id)}" aria-label="Edit employee">${icon("edit")}</button>` : ""}</div>`).join("")}${["admin", "md"].includes(currentUser()?.roleKey) ? `<button class="floating-add" type="button" data-modal="employee">${icon("plus")} Add employee</button>` : ""}`;
}

function teamAttendanceMarkup() {
  const members = data.users;
  return `<div class="greeting"><h1 class="page-title">Know who's in.</h1></div><div class="stats-grid">${statCard("Present", members.filter(member => todayAttendance(member).checkin).length, "Checked in today", "var(--accent)")}${statCard("Absent / not in", members.filter(member => !todayAttendance(member).checkin).length, "As of now", "var(--red)")}${statCard("Late arrivals", 1, "After 09:30 AM", "var(--orange)")}${statCard("Overtime", "14h", "This week", "var(--blue)")}</div>${sectionHeading("Today's team")} ${members.map(member => { const today = todayAttendance(member); const latest = [...(member.attendance || [])].slice(-1)[0]; return `<div class="person-card">${avatarMarkup(member, "small")}<div class="person-copy"><strong>${escapeHtml(member.name)}</strong><span>${today.checkin ? `In ${escapeHtml(today.checkin.time)}${today.checkout ? ` Ã‚Â· Out ${escapeHtml(today.checkout.time)}` : ""}` : "No check-in"}</span></div><span class="status-pill ${today.checkin ? "completed" : "rejected"}">${today.checkin ? "Present" : "Absent"}</span>${editModeActive() && latest ? `<button class="icon-btn item-edit" type="button" data-modal="attendance-record" data-user-id="${escapeHtml(member.id)}" data-edit-id="${escapeHtml(latest.id)}" aria-label="Edit attendance">${icon("edit")}</button>` : ""}</div>`; }).join("")}<button class="floating-add" type="button" data-action="download-workbook">${icon("download")} Export</button>`;
}

function approvalsMarkup() {
  const approvals = data.hub.approvals || [];
  const leaves = (data.hub.leaves || []).filter(item => item.status === "Pending").map(item => ({ ...item, type: "Leave", title: `${item.employeeName} Ã‚Â· ${item.type} leave`, requester: item.employeeName }));
  const items = [...approvals, ...leaves];
  return `<div class="greeting"><h1 class="page-title">Decisions without delay.</h1></div><div class="stats-grid">${statCard("Waiting", items.filter(item => item.status === "Pending").length, "Needs your decision", "var(--orange)")}${statCard("Approved today", 8, "Across all types", "var(--accent)")}</div>${sectionHeading("Approval queue")} ${items.map(item => `<div class="approval-card"><div class="card-head"><div><span class="eyebrow">${escapeHtml(item.type)}</span><h3 class="list-title">${escapeHtml(item.title)}</h3></div><span class="status-pill ${statusClass(item.status)}">${escapeHtml(item.status)}</span></div><p class="list-copy">Submitted by ${escapeHtml(item.requester || "Team member")}</p>${item.status === "Pending" ? `<div class="approval-actions"><button class="btn small secondary" type="button" data-approval-action="reject" data-id="${escapeHtml(item.id)}" data-type="${escapeHtml(item.type)}">Reject</button><button class="btn small accent" type="button" data-approval-action="approve" data-id="${escapeHtml(item.id)}" data-type="${escapeHtml(item.type)}">Approve</button></div>` : ""}</div>`).join("") || emptyState("approval", "Queue is clear", "New approval requests will appear here.", "Open scheduler", "scheduler", "view")}`;
}

function reportsMarkup() {
  const client = activeClientContext();
  const tasks = data.tasks.filter(item => recordBelongsToClient(item, client));
  const content = (data.hub.contentItems || []).filter(item => recordBelongsToClient(item, client));
  const completed = tasks.filter(item => item.status === "Completed").length;
  const completion = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const reportTypes = [
    ["Task completion", `${completed}/${tasks.length} completed`, "tasks"],
    ["Open tasks", `${tasks.filter(item => item.status !== "Completed").length} active`, "chart"],
    ["Content delivery", `${content.length} items`, "content"]
  ];
  return `<div class="greeting"><h1 class="page-title">${client ? `${escapeHtml(client.name)} performance` : "Turn work into insight."}</h1></div><div class="report-grid">${reportTypes.map(([label, value, iconName]) => `<div class="stat-card"><span class="module-icon">${icon(iconName)}</span><strong style="display:block;margin-top:10px;font-size:11px">${escapeHtml(label)}</strong><small class="stat-change">${escapeHtml(value)}</small></div>`).join("")}</div><div class="menu-footer"><button class="btn accent" type="button" data-action="download-workbook">${icon("download")} Export Excel</button></div>`;
}

function analyticsMarkup() {
  const completed = data.tasks.filter(item => item.status === "Completed").length;
  const total = Math.max(1, data.tasks.length);
  const attendance = data.users.filter(member => todayAttendance(member).checkin).length;
  const delayed = data.tasks.filter(item => item.dueDate && item.dueDate < localDateKey() && item.status !== "Completed").length;
  const trend = [["Mon",40],["Tue",55],["Wed",70],["Thu",60],["Fri",85],["Sat",45],["Sun",30]];
  const spotlight = [
    ["Weekly growth", `${Math.max(4, Math.round((completed / total) * 100))}%`],
    ["Attendance", `${Math.round((attendance / Math.max(1, data.users.length)) * 100)}%`],
    ["Best employee", data.users[0]?.name || "Team"]
  ];
  return `<div class="greeting"><h1 class="page-title">See what moves the agency.</h1></div><div class="analytics-spotlight"><div class="analytics-ring"><span>${Math.round((completed / total) * 100)}%</span><small>Delivery pace</small></div><div class="analytics-spotlight-copy">${spotlight.map(([label, value]) => `<div><strong>${escapeHtml(label)}</strong><span>${escapeHtml(String(value))}</span></div>`).join("")}</div></div><div class="stats-grid">${statCard("Tasks completed", completed, `${Math.round(completed / total * 100)}% completion rate`, "var(--accent)")}${statCard("Delayed tasks", delayed, "Needs attention", "var(--red)")}${statCard("Attendance", `${attendance}/${data.users.length}`, "Checked in today", "var(--aqua)")}${statCard("Productivity", `${Math.round((completed / total) * 100)}%`, "Delivery pace", "var(--blue)")}</div>${sectionHeading("Delivery trend")}<div class="card card-pad"><div class="bar-chart">${trend.map(([day,value]) => `<div class="bar"><span style="height:${value}%"></span>${day}</div>`).join("")}</div></div>${sectionHeading("Workload summary")}<div class="card card-pad">${[["Tasks", Math.min(100, completed + 25)],["Attendance", Math.min(100, Math.round((attendance / Math.max(1, data.users.length)) * 100))],["Productivity", Math.min(100, Math.round((completed / total) * 100))]].map(([label,value]) => `<div style="margin-bottom:14px"><div class="card-head"><span class="list-title">${label}</span><span class="chip">${value}%</span></div><div class="progress-bar"><span style="width:${value}%"></span></div></div>`).join("")}</div><div class="card card-pad">${delayed} items need attention · ${attendance}/${data.users.length} people checked in today</div>`;
}
function vaultMarkup() {
  const client = activeClientContext();
  const items = (data.hub.credentials || []).filter(item => recordBelongsToClient(item, client));
  return `<div class="greeting"><h1 class="page-title">${client ? `${escapeHtml(client.name)} access` : "Access without chaos."}</h1></div><div class="page-banner"><span class="module-icon">${icon("vault")}</span><div><strong>Restricted access</strong><p>Visible only to authorised managers and administrators.</p></div></div>${items.map(item => `<div class="vault-card" style="margin-bottom:10px"><div class="card-head"><div><p class="eyebrow">${escapeHtml(item.client)}</p><h3 class="list-title">${escapeHtml(item.service)}</h3></div><span class="status-pill completed">${escapeHtml(item.accessLevel)}</span>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="credential" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit credential">${icon("edit")}</button>` : ""}</div><p class="list-copy">Username Ã‚Â· ${escapeHtml(item.username)}</p><div class="vault-secret"><span data-secret-value="${escapeHtml(item.secret)}">Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢</span><span class="vault-actions"><button class="icon-btn" style="width:32px;height:32px" type="button" data-reveal-secret>${icon("eye")}</button><button class="icon-btn" style="width:32px;height:32px" type="button" data-copy="${escapeHtml(item.username)}">${icon("copy")}</button></span></div></div>`).join("") || emptyState("vault", "No credentials yet", "Add the first credential for this client.", "Add credential", "credential", "modal")}<button class="floating-add" type="button" data-modal="credential" ${client ? `data-client-id="${escapeHtml(client.id)}" data-client-name="${escapeHtml(client.name)}"` : ""}>${icon("plus")} Add credential</button>`;
}

function ideaVaultMarkup() {
  const client = activeClientContext();
  const ideas = (data.hub.ideas || [])
    .filter(item => recordBelongsToClient(item, client))
    .filter(item => !state.search || `${item.title} ${item.category} ${item.client}`.toLowerCase().includes(state.search.toLowerCase()));
  return `<div class="greeting"><h1 class="page-title">${client ? `${escapeHtml(client.name)} ideas` : "Never lose a good idea."}</h1></div><label class="search-field">${icon("search")}<input class="input" type="search" data-search placeholder="Search ideas" value="${escapeHtml(state.search)}"></label>${ideas.map(item => `<div class="list-card"><div class="card-head"><h3 class="list-title">${escapeHtml(item.title)}</h3><span class="status-pill ${statusClass(item.status)}">${escapeHtml(item.status)}</span>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="idea" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit idea">${icon("edit")}</button>` : ""}</div><p class="list-copy">${escapeHtml(item.body)}</p><div class="task-meta"><span class="chip">${escapeHtml(item.category)}</span><span class="chip">${escapeHtml(item.client)}</span></div></div>`).join("") || emptyState("ideas", "No ideas yet", "Add the first idea for this client.", "Add idea", "idea", "modal")}<button class="floating-add" type="button" data-modal="idea" ${client ? `data-client-id="${escapeHtml(client.id)}" data-client-name="${escapeHtml(client.name)}"` : ""}>${icon("plus")} Add idea</button>`;
}

function assetsMarkup() {
  return `<div class="greeting"><h1 class="page-title">The agency's creative shelf.</h1></div><label class="search-field">${icon("search")}<input class="input" type="search" placeholder="Search assets"></label>${(data.hub.assets || []).map(item => `<button class="folder-card" type="button"><div class="person-card" style="margin:0;padding:0;border:0;box-shadow:none"><span class="module-icon">${icon("assets")}</span><div class="person-copy"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.type)} Ã‚Â· ${escapeHtml(item.client)} Ã‚Â· ${Number(item.count)} items</span></div>${icon("arrow")}</div></button>`).join("")}<button class="floating-add" type="button" data-modal="asset">${icon("upload")} Add asset</button>`;
}

function sopsMarkup() {
  return `<div class="greeting"><h1 class="page-title">Great work, repeatable.</h1></div><label class="search-field">${icon("search")}<input class="input" type="search" placeholder="Search SOPs"></label>${(data.hub.sops || []).map(item => `<button class="sop-card" type="button"><div class="person-card" style="margin:0;padding:0;border:0;box-shadow:none"><span class="module-icon">${icon("sop")}</span><div class="person-copy"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.category)} Ã‚Â· Version ${escapeHtml(item.version)}</span></div><span class="status-pill completed">Current</span></div></button>`).join("")}<button class="floating-add" type="button" data-modal="sop">${icon("plus")} Add SOP</button>`;
}

function financeMarkup() {
  const items = data.hub.finance || [];
  const totalIncome = items.filter(item => (item.type || "").toLowerCase() === "income").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalExpense = items.filter(item => (item.type || "").toLowerCase() === "expense").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const monthLabel = formatDate(localDateKey(), { month: "long" });
  const rows = [...items].sort((a, b) => String(a.date || a.dueDate || "").localeCompare(String(b.date || b.dueDate || "")));
  return `
    <div class="greeting"><h1 class="page-title">Ledger-style finance board.</h1></div>
    <div class="stats-grid">
      ${statCard("Income", `Ã¢â€šÂ¹${totalIncome.toLocaleString("en-IN")}`, "Default green rows", "var(--accent)")}
      ${statCard("Expense", `Ã¢â€šÂ¹${totalExpense.toLocaleString("en-IN")}`, "Default red rows", "var(--red)")}
      ${statCard("Entries", String(rows.length), `${monthLabel} records`, "var(--blue)")}
      ${statCard("Net", `Ã¢â€šÂ¹${(totalIncome - totalExpense).toLocaleString("en-IN")}`, "Income minus expense", "var(--purple)")}
    </div>
    <div class="sheet-wrap finance-sheet">
      <div class="sheet-toolbar">
        <strong>Finance Sheet</strong>
        <span>${rows.length} rows</span>
      </div>
      <div class="sheet-grid finance-header">
        <span>Date</span>
        <span>Category</span>
        <span>Amount</span>
        <span>Method</span>
        <span>Note</span>
        <span></span>
      </div>
      ${rows.map(item => {
        const color = item.rowColor || ((item.type || "").toLowerCase() === "income" ? "finance-income" : "finance-expense");
        return `
          <div class="sheet-grid finance-row ${color}">
            <span class="sheet-cell" data-label="Date">${escapeHtml(formatDate(item.dueDate || item.date || localDateKey(), { month: "short", day: "numeric" }))}</span>
            <span class="sheet-cell" data-label="Category"><strong>${escapeHtml(item.title || item.type || "Finance entry")}</strong><small>${escapeHtml(item.type || "Expense")}</small></span>
            <span class="sheet-cell" data-label="Amount"><strong>Ã¢â€šÂ¹${Number(item.amount || 0).toLocaleString("en-IN")}</strong></span>
            <span class="sheet-cell" data-label="Method"><span class="chip">${escapeHtml(item.method || "Cash")}</span></span>
            <span class="sheet-cell" data-label="Note">${escapeHtml(item.note || item.title || "")}</span>
            <span class="sheet-cell" data-label="Edit">${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="finance" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit finance record">${icon("edit")}</button>` : ""}</span>
          </div>`;
      }).join("")}
    </div>
    <button class="floating-add" type="button" data-modal="finance">${icon("plus")} Add finance track</button>`;
}

function crmMarkup() {
  const items = data.hub.crm || [];
  const total = items.reduce((sum,item) => sum + Number(item.value || 0), 0);
  return `<div class="greeting"><h1 class="page-title">Grow the right pipeline.</h1></div><div class="stats-grid">${statCard("Open leads", items.length, "Across all stages", "var(--blue)")}${statCard("Pipeline value", `Ã¢â€šÂ¹${(total/100000).toFixed(2)}L`, "Potential revenue", "var(--accent)")}</div>${sectionHeading("Opportunities")} ${items.map(item => `<div class="list-card"><div class="card-head"><h3 class="list-title">${escapeHtml(item.company)}</h3><span class="status-pill progress">${escapeHtml(item.stage)}</span></div><p class="list-copy">${escapeHtml(item.contact)} Ã‚Â· Ã¢â€šÂ¹${Number(item.value).toLocaleString("en-IN")}</p><div class="task-meta"><span class="chip">Next: ${formatDate(item.nextAction)}</span></div></div>`).join("")}<button class="floating-add" type="button" data-modal="crm">${icon("plus")} Add lead</button>`;
}

function meetingsMarkup() {
  const client = activeClientContext();
  const items = (data.hub.meetings || []).filter(item => recordBelongsToClient(item, client));
  return `<div class="greeting"><h1 class="page-title">${client ? `${escapeHtml(client.name)} meetings` : "Meetings that move work."}</h1></div>${items.map(item => `<div class="meeting-card"><div class="card-head"><h3 class="list-title">${escapeHtml(item.title)}</h3><span class="status-pill progress">${escapeHtml(item.status)}</span>${editModeActive() ? `<button class="icon-btn item-edit" type="button" data-modal="meeting" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit meeting">${icon("edit")}</button>` : ""}</div><p class="list-copy">${formatDate(item.date, { weekday: "short", day: "numeric", month: "short" })} at ${escapeHtml(item.time)} Ã‚Â· ${escapeHtml(item.attendees)}</p><div class="task-meta"><span class="chip">Agenda: ${escapeHtml(item.agenda)}</span></div><div class="item-actions"><button class="btn small accent" type="button" data-modal="meeting" data-edit-id="${escapeHtml(item.id)}">Open meeting</button></div></div>`).join("") || emptyState("meeting", "No meetings yet", "Schedule the first meeting for this client.", "Schedule meeting", "meeting", "modal")}<button class="floating-add" type="button" data-modal="meeting" ${client ? `data-client-id="${escapeHtml(client.id)}" data-client-name="${escapeHtml(client.name)}"` : ""}>${icon("plus")} Schedule meeting</button>`;
}

function announcementsMarkup() {
  return `<div class="greeting"><h1 class="page-title">Keep everyone aligned.</h1></div>${(data.hub.announcements || []).map(item => `<div class="announcement-card"><div class="card-head"><h3>${escapeHtml(item.title)}</h3><span class="status-pill completed">${escapeHtml(item.audience)}</span></div><p>${escapeHtml(item.body)}</p><time>${formatDate(item.createdAt, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</time></div>`).join("")}<button class="floating-add" type="button" data-modal="announcement">${icon("plus")} New announcement</button>`;
}

function settingsMarkup() {
  const groups = [
    { label: "Agency settings", icon: "clients", action: "dashboard" },
    { label: "Departments", icon: "grid", action: "employees" },
    { label: "Roles & permissions", icon: "users", action: "settings" },
    { label: "Working hours", icon: "clock", action: "attendance" },
    { label: "Holidays", icon: "calendar", action: "agency-calendar" },
    { label: "Leave rules", icon: "leave", action: "leave-admin" },
    { label: "Task categories", icon: "tasks", action: "tasks" },
    { label: "Priority levels", icon: "chart", action: "tasks" },
    { label: "Notifications", icon: "bell", action: "notifications" },
    { label: "Backup & export", icon: "download", action: "download-workbook" },
    { label: "Security", icon: "vault", action: "vault" }
  ];
  return `<div class="greeting"><h1 class="page-title">Shape how Valour works.</h1></div><div class="settings-grid">${groups.map(item => `<button class="stat-card" type="button" ${item.action === "download-workbook" ? `data-action="download-workbook"` : `data-action="${escapeHtml(item.action)}"`}><span class="module-icon">${icon(item.icon)}</span><strong style="display:block;margin-top:10px;font-size:10px">${escapeHtml(item.label)}</strong><small class="stat-change">Configure</small></button>`).join("")}</div><button class="btn full secondary" style="margin-top:14px" type="button" data-action="download-workbook">${icon("download")} Download company workbook</button>`;
}

function renderView(user) {
  const renderers = {
  dashboard: () => dashboardMarkup(user), tasks: () => tasksMarkup(user), attendance: () => attendanceMarkup(user),
  leave: () => leaveMarkup(user, false), "leave-admin": () => leaveMarkup(user, true), "self-tasks": () => selfTasksMarkup(user),
  notes: () => notesMarkup(user), performance: () => performanceMarkup(user),
  calendar: () => calendarMarkup(user, false), "agency-calendar": () => calendarMarkup(user, true), files: () => filesMarkup(user),
  notifications: () => notificationsMarkup(), profile: () => profileMarkup(user), clients: () => clientsMarkup(),
  "client-workspace": () => clientWorkspaceMarkup(), scheduler: () => schedulerMarkup(),
  employees: () => employeesMarkup(), "team-attendance": () => teamAttendanceMarkup(), approvals: () => approvalsMarkup(),
  reports: () => reportsMarkup(), analytics: () => analyticsMarkup(), vault: () => vaultMarkup(), "idea-vault": () => ideaVaultMarkup(),
  sops: () => sopsMarkup(), finance: () => financeMarkup(), "drive-manager": () => driveManagerMarkup(),
  meetings: () => meetingsMarkup(), announcements: () => announcementsMarkup(), settings: () => settingsMarkup()
};
  const renderer = renderers[state.view] || renderers.dashboard;
  return renderer();
}

function fieldMarkup(label, name, type = "text", options = {}) {
  const value = options.value ?? "";
  if (type === "textarea") return `<label class="field"><span>${escapeHtml(label)}</span><textarea class="textarea" name="${escapeHtml(name)}" ${options.required ? "required" : ""} placeholder="${escapeHtml(options.placeholder || "")}">${escapeHtml(value)}</textarea></label>`;
  if (type === "select") return `<label class="field"><span>${escapeHtml(label)}</span><select class="select" name="${escapeHtml(name)}" ${options.required ? "required" : ""}>${(options.choices || []).map(choice => { const option = Array.isArray(choice) ? choice : [choice, choice]; return `<option value="${escapeHtml(option[0])}" ${String(value) === String(option[0]) ? "selected" : ""}>${escapeHtml(option[1])}</option>`; }).join("")}</select></label>`;
  return `<label class="field"><span>${escapeHtml(label)}</span><input class="input" name="${escapeHtml(name)}" type="${escapeHtml(type)}" value="${escapeHtml(value)}" ${options.required ? "required" : ""} ${options.min ? `min="${escapeHtml(options.min)}"` : ""} ${options.placeholder ? `placeholder="${escapeHtml(options.placeholder)}"` : ""}></label>`;
}

function modalFrame(title, subtitle, body, submitLabel = "Save", formType = "", extraClass = "") {
  return `<div class="modal-backdrop" data-action="close-modal"></div><section class="modal-card ${extraClass}"><div class="sheet-handle"></div><div class="modal-head"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><button class="icon-btn" type="button" data-action="close-modal" aria-label="Close">${icon("close")}</button></div>${formType ? `<form data-form="${escapeHtml(formType)}"><div class="modal-body">${body}</div><div class="modal-actions"><button class="btn accent full" type="submit">${escapeHtml(submitLabel)}</button></div></form>` : body}</section>`;
}

function taskDetailModal(task, user) {
  if (!task) return "";
  const assignee = data.users.find(item => item.id === task.assigneeId);
  const statusOptions = ["To Do", "In Progress", "Review", "Completed"];
  return modalFrame(task.title, `Assigned to ${assignee?.name || "team member"}`, `
    <div class="task-meta"><span class="chip">${escapeHtml(task.priority)}</span><span class="chip">${task.dueDate ? `Due ${formatDate(task.dueDate)}` : "No due date"}</span></div>
    <p class="page-subtitle" style="margin:14px 0">${escapeHtml(task.description || "No task brief added.")}</p>
    <div class="filter-row">${statusOptions.map(status => `<button class="filter-chip ${task.status === status ? "active" : ""}" type="button" data-task-status="${status}" data-id="${escapeHtml(task.id)}">${status}</button>`).join("")}</div>
    ${editModeActive(user) ? `
      <div class="menu-footer" style="margin:12px 0 0">
        <button class="btn secondary" type="button" data-modal="task" data-edit-id="${escapeHtml(task.id)}">${icon("edit")} Edit task</button>
        <button class="btn secondary" type="button" data-modal="task" data-edit-id="${escapeHtml(task.id)}" aria-label="Reassign task">${icon("users")} Reassign</button>
        <button class="btn danger" type="button" data-action="delete-task" data-task-id="${escapeHtml(task.id)}">${icon("trash")} Delete</button>
      </div>
    ` : ""}
    ${sectionHeading("Comments")}
    ${(task.comments || []).length ? task.comments.map(comment => `<div class="list-card"><p class="list-copy" style="margin:0">${escapeHtml(comment.message)}</p><div class="task-meta"><span class="chip">${formatDate(comment.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div></div>`).join("") : `<p class="page-subtitle">No comments yet.</p>`}
    <form data-form="task-comment"><input type="hidden" name="taskId" value="${escapeHtml(task.id)}">${fieldMarkup("Add a comment", "message", "textarea", { required: true, placeholder: "Share progress, feedback, or a review note" })}<button class="btn secondary full" type="submit">Add comment</button></form>
  `, "", "");
}

function modalMarkup(user) {
  if (!state.modal) return "";
  const type = state.modal.type;
  const editId = state.modal.id;
  const today = localDateKey();
  if (type === "task-detail") return taskDetailModal(data.tasks.find(item => item.id === editId), user);
  if (type === "task") {
    const task = editableRecord("tasks", editId) || {};
    const dueMode = task.dueDate ? "date" : "none";
    const selectedDueDate = task.dueDate || today;
    return modalFrame(task.id ? "Edit task" : "Assign a task", "Add ownership, priority, deadline, and a clear brief.", `
      <input type="hidden" name="id" value="${escapeHtml(task.id || "")}">
      ${fieldMarkup("Task title", "title", "text", { required: true, value: task.title || "", placeholder: "What needs to be done?" })}
      ${fieldMarkup("Brief", "description", "textarea", { value: task.description || "", placeholder: "Outcome, links, dependencies, and instructions" })}
      ${fieldMarkup("Client", "clientId", "select", { value: task.clientId || state.modal.clientId || "", choices: [["", "Agency / internal"], ...data.clients.map(entry => [entry.id, entry.name])] })}
      ${fieldMarkup("Assign to", "assigneeUsername", "select", { required: true, value: task.assigneeUsername || data.users.find(item => item.id === task.assigneeId)?.username || "", choices: allowedAssignees(user).map(item => [item.username, `${item.name} Ã‚Â· ${item.role}`]) })}
      <div class="form-grid">
        ${fieldMarkup("Deadline", "dueMode", "select", { choices: [["none", "No due date"], ["date", "Choose date"]], value: dueMode })}
        ${fieldMarkup("Priority", "priority", "select", { choices: ["Low", "Normal", "High", "Urgent"], value: task.priority || "Normal" })}
      </div>
      <p class="page-subtitle" data-due-help style="margin:-4px 2px 0">${dueMode === "date" ? "Pick a delivery date for this task." : "Leave it open-ended when there is no deadline."}</p>
      <div class="task-date-panel" data-due-date-row ${dueMode === "date" ? "" : "hidden"}>
        ${taskCalendarMarkup(selectedDueDate, selectedDueDate, today)}
      </div>
    `, task.id ? "Save task" : "Assign task", "task", "task");
  }
  if (type === "leave") return modalFrame("Apply for leave", "Choose your dates and give your manager the right context.", `${fieldMarkup("Leave type", "type", "select", { choices: ["Casual", "Sick", "Emergency", "Comp Off"] })}<div class="form-grid">${fieldMarkup("From", "fromDate", "date", { required: true, min: today, value: today })}${fieldMarkup("To", "toDate", "date", { required: true, min: today, value: today })}</div>${fieldMarkup("Reason", "reason", "textarea", { required: true, placeholder: "Reason for your leave" })}`, "Submit request", "leave");
  if (type === "self-task") return modalFrame("Create self task", "A private goal, reminder, or personal responsibility.", `${fieldMarkup("Task title", "title", "text", { required: true, placeholder: "e.g. Learn Google Ads" })}<div class="form-grid">${fieldMarkup("Deadline", "dueDate", "date", { required: true, min: today, value: today })}${fieldMarkup("Priority", "priority", "select", { choices: ["Low", "Normal", "High"] })}</div>`, "Create self task", "self-task");
  if (type === "note") {
    const note = (data.hub.notes || []).find(item => item.id === editId) || {};
    return modalFrame(note.id ? "Edit private note" : "New private note", "Only you can access this note.", `<input type="hidden" name="id" value="${escapeHtml(note.id || "")}">${fieldMarkup("Title", "title", "text", { required: true, value: note.title, placeholder: "Give this note a title" })}${fieldMarkup("Category", "category", "select", { value: note.category || "Content Ideas", choices: ["Private Notes", "Content Ideas", "Marketing Ideas", "Website Ideas", "Business Ideas", "Random Thoughts"] })}${fieldMarkup("Note", "body", "textarea", { required: true, value: note.body, placeholder: "Write your thought..." })}`, note.id ? "Update note" : "Save note", "note");
  }
  if (type === "client") {
    const client = editableRecord("clients", editId) || {};
    return modalFrame(client.id ? "Edit client" : "Add new client", "Create a dedicated workspace for the client.", `<input type="hidden" name="id" value="${escapeHtml(client.id || "")}">${fieldMarkup("Client name", "name", "text", { required: true, value: client.name || "", placeholder: "Company or brand name" })}${fieldMarkup("Primary contact", "contact", "text", { value: client.contact || "", placeholder: "Contact person" })}${fieldMarkup("Email", "email", "email", { value: client.email || "", placeholder: "client@example.com" })}`, client.id ? "Save client" : "Create workspace", "client");
  }
  if (type === "content") {
    const item = editableRecord("contentItems", editId) || {};
    return modalFrame(item.id ? "Edit content" : "Schedule content", "Plan the platform, format, status, and publishing date.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Content title", "title", "text", { required: true, value: item.title || "", placeholder: "Campaign or post title" })}${fieldMarkup("Client", "client", "select", { required: true, value: item.client || state.modal.clientName || data.clients[0]?.name, choices: data.clients.map(entry => entry.name) })}<div class="form-grid">${fieldMarkup("Platform", "platform", "select", { value: item.platform || "Instagram", choices: ["Instagram", "Facebook", "LinkedIn", "YouTube", "Google"] })}${fieldMarkup("Content type", "type", "select", { value: item.type || "Static", choices: ["Static", "Carousel", "Reel", "Video", "Story", "Blog"] })}</div><div class="form-grid">${fieldMarkup("Publish date", "date", "date", { required: true, min: today, value: item.date || today })}${fieldMarkup("Priority", "priority", "select", { value: item.priority || "Normal", choices: ["Low", "Normal", "High", "Urgent"] })}</div>`, item.id ? "Save content" : "Add to schedule", "content");
  }
  if (type === "employee") {
    const employee = editableRecord("employees", editId) || data.users.find(item => item.id === editId) || {};
    return modalFrame(employee.id ? "Edit employee" : "Add new employee", "Create the account, assign access, and share login details.", `<input type="hidden" name="id" value="${escapeHtml(employee.id || "")}">${fieldMarkup("Full name", "name", "text", { required: true, value: employee.name || "", placeholder: "Employee name" })}<div class="form-grid">${fieldMarkup("Employee ID", "username", "text", { required: true, value: employee.username || "", placeholder: "Name_Valour-005" })}${fieldMarkup(employee.id ? "New password" : "Temporary password", "password", "password", { required: !employee.id, value: "", placeholder: employee.id ? "Leave blank to keep current password" : "At least 6 characters" })}</div>${fieldMarkup("Role", "roleKey", "select", { value: employee.roleKey || "employee", choices: [["employee","Employee"],["manager","Manager"],["admin","Administrator"]] })}${fieldMarkup("Email", "email", "email", { value: employee.email || "", placeholder: "name@valourdigital.com" })}`, employee.id ? "Save employee" : "Create employee", "employee");
  }
  if (type === "profile") return modalFrame("Edit profile", "Keep your contact and personal information current.", `${fieldMarkup("Full name", "name", "text", { required: true, value: user.name })}${fieldMarkup("Employee ID / username", "username", "text", { required: true, value: user.username })}${fieldMarkup("Email", "email", "email", { value: user.email })}${fieldMarkup("Profile photo", "photoFile", "file", { accept: "image/*", capture: "environment" })}<div class="form-grid">${fieldMarkup("Phone", "phone", "tel", { value: user.phone })}${fieldMarkup("Date of birth", "dob", "date", { value: user.dob })}</div>`, "Save changes", "profile");
  if (type === "password") return modalFrame("Change password", "Use at least six characters and keep it private.", `${fieldMarkup("New password", "password", "password", { required: true, placeholder: "Enter a new password" })}${fieldMarkup("Confirm password", "confirmPassword", "password", { required: true, placeholder: "Repeat the password" })}`, "Update password", "password");
  if (type === "attendance-record") {
    const item = editableRecord("attendance", editId) || {};
    return modalFrame(item.id ? "Edit attendance" : "Attendance record", `Update ${item.userName || user.name}'s check-in data.`, `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}"><input type="hidden" name="userId" value="${escapeHtml(item.userId || user.id)}">${fieldMarkup("Type", "type", "select", { value: item.type || "checkin", choices: [["checkin", "Check in"], ["checkout", "Check out"]] })}${fieldMarkup("Date", "dateKey", "date", { value: item.dateKey || today })}${fieldMarkup("Time", "time", "text", { value: item.time || "" })}${fieldMarkup("Location", "locationLabel", "text", { value: item.location || item.locationLabel || "" })}`, item.id ? "Save attendance" : "Save attendance", "attendance-record");
  }
  if (type === "notification") {
    const item = editableRecord("notifications", editId) || {};
    return modalFrame(item.id ? "Edit notification" : "Notification", "Update the title, message, and delivery state.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Title", "title", "text", { required: true, value: item.title || "" })}${fieldMarkup("Message", "message", "textarea", { required: true, value: item.message || "" })}<div class="form-grid">${fieldMarkup("Recipient ID", "recipientId", "text", { value: item.recipientId || "" })}${fieldMarkup("Read", "read", "select", { value: item.read ? "true" : "false", choices: [["false", "Unread"], ["true", "Read"]] })}</div>`, item.id ? "Save notification" : "Save notification", "notification");
  }
  if (type === "credential") {
    const item = editableRecord("credentials", editId) || {};
    return modalFrame(item.id ? "Edit vault credential" : "Add vault credential", "Restricted access is applied automatically.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Client", "client", "select", { value: item.client || state.modal.clientName || data.clients[0]?.name || "", choices: data.clients.map(entry => entry.name) })}${fieldMarkup("Service", "service", "text", { required: true, value: item.service || "", placeholder: "Instagram, Website, Hosting..." })}${fieldMarkup("Username / email", "username", "text", { required: true, value: item.username || "" })}${fieldMarkup("Password or recovery note", "secret", "password", { required: true, value: item.secret || "" })}${fieldMarkup("Access level", "accessLevel", "select", { value: item.accessLevel || "Managers", choices: ["Managers", "Administrators"] })}`, item.id ? "Save credential" : "Save securely", "credential");
  }
  if (type === "idea") {
    const item = editableRecord("ideas", editId) || {};
    return modalFrame(item.id ? "Edit idea" : "Add idea", "Capture it now and shape it with the team later.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Idea title", "title", "text", { required: true, value: item.title || "" })}${fieldMarkup("Category", "category", "select", { value: item.category || "Agency Ideas", choices: ["Agency Ideas", "Campaign Ideas", "Client Ideas", "Reel Ideas", "Content Ideas", "Branding Ideas", "Website Ideas", "Future Plans"] })}${fieldMarkup("Client", "client", "select", { value: item.client || state.modal.clientName || "Agency", choices: ["Agency", ...data.clients.map(entry => entry.name)] })}${fieldMarkup("Idea", "body", "textarea", { required: true, value: item.body || "", placeholder: "Describe the idea, value, and next step" })}`, item.id ? "Save idea" : "Save idea", "idea");
  }
  if (type === "drive") {
    const item = editableRecord("driveLinks", editId) || {};
    return modalFrame(item.id ? "Edit drive link" : "Add drive link", "Save the name and the direct drive link.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Client", "client", "select", { value: item.client || state.modal.clientName || "Agency", choices: ["Agency", ...data.clients.map(entry => entry.name)] })}${fieldMarkup("Name", "name", "text", { required: true, value: item.name || "", placeholder: "Campaign folder" })}${fieldMarkup("Link", "link", "url", { required: true, value: item.link || "", placeholder: "https://drive.google.com/..." })}`, item.id ? "Save link" : "Save link", "drive");
  }
  if (type === "asset") {
    const item = editableRecord("assets", editId) || {};
    return modalFrame(item.id ? "Edit asset collection" : "Add asset collection", "Create a linked asset collection for the agency or a client.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Collection title", "title", "text", { required: true, value: item.title || "" })}${fieldMarkup("Type", "type", "select", { value: item.type || "Logos", choices: ["Logos", "Fonts", "Templates", "Canva Links", "PSD Files", "AI Files", "Videos", "Music", "Brand Kit"] })}${fieldMarkup("Client", "client", "select", { value: item.client || "Agency", choices: ["Agency", ...data.clients.map(entry => entry.name)] })}${fieldMarkup("Link", "link", "url", { value: item.link || "", placeholder: "https://..." })}`, item.id ? "Save collection" : "Add collection", "asset");
  }
  if (type === "sop") {
    const item = editableRecord("sops", editId) || {};
    return modalFrame(item.id ? "Edit SOP" : "Add SOP", "Document a process the team can follow every time.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("SOP title", "title", "text", { required: true, value: item.title || "" })}${fieldMarkup("Category", "category", "select", { value: item.category || "Operations", choices: ["Operations", "Design", "Video", "Social Media", "Sales", "HR"] })}${fieldMarkup("Version", "version", "text", { value: item.version || "1.0" })}${fieldMarkup("Instructions", "body", "textarea", { required: true, value: item.body || "" })}`, item.id ? "Publish SOP" : "Publish SOP", "sop");
  }
  if (type === "finance") {
    const item = editableRecord("finance", editId) || {};
    return modalFrame(item.id ? "Edit finance track" : "Add finance track", "Record income, expense, payment, or bill entries directly in the sheet.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Type", "recordType", "select", { value: item.type || "Expense", choices: [["Income", "Income"], ["Expense", "Expense"], ["Payment", "Payment"], ["Subscription", "Subscription"]] })}${fieldMarkup("Title", "title", "text", { required: true, value: item.title || "", placeholder: "Salary, invoice, ad spend, rent..." })}<div class="form-grid">${fieldMarkup("Amount", "amount", "number", { required: true, value: item.amount || "" })}${fieldMarkup("Date", "dueDate", "date", { required: true, value: item.dueDate || today })}</div>${fieldMarkup("Row color", "rowColor", "select", { value: item.rowColor || "", choices: [["", "Default by type"], ["finance-income", "Income green"], ["finance-expense", "Expense red"], ["finance-blue", "Blue"], ["finance-purple", "Purple"], ["finance-orange", "Orange"]] })}${fieldMarkup("Note", "note", "textarea", { value: item.note || "", placeholder: "Optional description or reference" })}`, item.id ? "Save record" : "Save record", "finance");
  }
  if (type === "crm") {
    const item = editableRecord("crm", editId) || {};
    return modalFrame(item.id ? "Edit opportunity" : "Add opportunity", "Record the lead and its next action.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Company", "company", "text", { required: true, value: item.company || "" })}${fieldMarkup("Contact", "contact", "text", { required: true, value: item.contact || "" })}<div class="form-grid">${fieldMarkup("Stage", "stage", "select", { value: item.stage || "New lead", choices: ["New lead", "Discovery", "Proposal", "Negotiation", "Won", "Lost"] })}${fieldMarkup("Value", "value", "number", { required: true, value: item.value || "" })}</div>${fieldMarkup("Next action", "nextAction", "date", { required: true, value: item.nextAction || today })}`, item.id ? "Save opportunity" : "Add opportunity", "crm");
  }
  if (type === "meeting") {
    const item = editableRecord("meetings", editId) || {};
    return modalFrame(item.id ? "Edit meeting" : "Schedule meeting", "Set the agenda, people, date, and time.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Client", "client", "select", { value: item.client || state.modal.clientName || "Agency", choices: ["Agency", ...data.clients.map(entry => entry.name)] })}${fieldMarkup("Meeting title", "title", "text", { required: true, value: item.title || "" })}<div class="form-grid">${fieldMarkup("Date", "date", "date", { required: true, min: today, value: item.date || today })}${fieldMarkup("Time", "time", "time", { required: true, value: item.time || "10:30" })}</div>${fieldMarkup("Attendees", "attendees", "text", { required: true, value: item.attendees || "", placeholder: "Teams or people" })}${fieldMarkup("Agenda", "agenda", "textarea", { required: true, value: item.agenda || "" })}`, item.id ? "Save meeting" : "Schedule meeting", "meeting");
  }
  if (type === "announcement") {
    const item = editableRecord("announcements", editId) || {};
    return modalFrame(item.id ? "Edit announcement" : "New announcement", "Share an update with the agency or a selected audience.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Title", "title", "text", { required: true, value: item.title || "" })}${fieldMarkup("Audience", "audience", "select", { value: item.audience || "Everyone", choices: ["Everyone", "Leadership", "Employees", "Content Team", "Design Team"] })}${fieldMarkup("Message", "body", "textarea", { required: true, value: item.body || "" })}`, item.id ? "Save announcement" : "Publish announcement", "announcement");
  }
  if (type === "file") {
    const item = editableRecord("files", editId) || {};
    return modalFrame(item.id ? "Edit file record" : "Add file record", "Add a folder or link to the correct workspace.", `<input type="hidden" name="id" value="${escapeHtml(item.id || "")}">${fieldMarkup("Client", "clientId", "select", { value: item.clientId || state.modal.clientId || "", choices: [["", "Personal / agency"], ...data.clients.map(entry => [entry.id, entry.name])] })}${fieldMarkup("Name", "name", "text", { required: true, value: item.name || "" })}${fieldMarkup("Type", "fileType", "select", { value: item.type || "Folder", choices: ["Folder", "Document", "Design", "Video", "Certificate", "Link"] })}${fieldMarkup("Link", "link", "url", { value: item.link || "", placeholder: "Optional URL" })}`, item.id ? "Save file" : "Add file", "file");
  }
  return "";
}

function loginMarkup() {
  return `<section class="login-shell"><div class="login-brand"><img class="login-logo" src="${assetUrl("assets/logo/valour-icon.png")}" alt="Valour logo"><p class="eyebrow">Agency workspace</p><h1>Valour <span>HUB</span></h1><p>Plan work, track progress, and stay in sync.</p><div class="login-pills"><span class="login-pill">Fast login</span><span class="login-pill">Private</span><span class="login-pill">Live updates</span></div></div><form class="login-panel" data-form="login" data-login-panel><div class="login-panel-intro"><span class="eyebrow">Secure sign in</span><h2>Welcome back</h2><p>Use your employee ID and password to continue.</p></div><label class="field"><span>Email / Employee ID</span><div class="input-wrap"><span class="input-icon">${icon("user")}</span><input class="input has-icon" id="loginUsername" name="username" autocomplete="username" required placeholder="Email or employee ID"></div></label><label class="field"><span>Password</span><div class="input-wrap password-wrap"><span class="input-icon">${icon("vault")}</span><input class="input has-icon" id="loginPassword" name="password" type="password" autocomplete="current-password" required placeholder="Password"><button class="password-toggle" type="button" data-action="toggle-password" aria-label="Show password" aria-pressed="false">${icon("eye")}</button></div></label><div class="login-options"><label class="check-line"><input name="remember" type="checkbox" checked> Remember me</label><button class="text-link" type="button" data-action="forgot-password">Forgot password?</button></div><button class="btn accent full" type="button" data-action="login-submit">Enter</button><div class="login-trust"><span>Private workspace</span><span>Attendance only at check-in</span></div></form><p class="login-foot">Location is used only at check-in.</p></section>`;
}
function splashMarkup() {
  return `<section class="splash"><div class="splash-content"><img class="login-logo" src="${assetUrl("assets/logo/valour-icon.png")}" alt="Valour logo"><h1>Valour <span>HUB</span></h1><p>Agency workspace</p><div class="splash-loader"><span></span></div></div></section>`;
}

function appMarkup(user) {
  if (state.desktopLayout) return desktopShellMarkup(user);
  return `<section class="app-shell">${topHeader(user)}<main class="screen-scroll"><div class="page-enter">${renderView(user)}</div></main>${bottomNavigation(user)}${menuMarkup(user)}${modalMarkup(user)}</section>`;
}

function render() {
  try {
    state.desktopLayout = isDesktopViewport();
    setTheme();
    if (document?.body) document.body.dataset.view = state.view || "";
    if (document?.body) document.body.classList.toggle("modal-open", Boolean(state.modal));
    if (state.screen === "app") syncHistoryToView(state.view, { replace: true });
    if (!app) throw new Error("App container is missing from the page.");
    if (state.screen === "splash") app.innerHTML = splashMarkup();
    else if (state.screen === "login") {
      app.innerHTML = loginMarkup();
      wireLoginControls();
    }
    else {
      const user = currentUser();
      if (!user) {
        state.screen = "login";
        app.innerHTML = loginMarkup();
        wireLoginControls();
      } else app.innerHTML = appMarkup(user);
    }
    const scrollTargets = app ? app.querySelectorAll(".desktop-content, .screen-scroll") : [];
    scrollTargets.forEach(target => { target.scrollTop = 0; });
    if (typeof window !== "undefined") window.scrollTo?.(0, 0);
  } catch (error) {
    console.error("Valour HUB render error:", error);
    if (app) app.innerHTML = bootErrorMarkup(error.message || "Unknown error");
    if (toast) {
      toast.textContent = error.message || "Unknown error";
      toast.classList.add("show");
    }
  }
}

window.addEventListener("popstate", event => {
  if (state.screen !== "app") return;
  const view = event.state?.view || (location.hash ? decodeURIComponent(location.hash.slice(1)) : "dashboard");
  state.view = view || "dashboard";
  if (event.state?.clientId) state.selectedClientId = event.state.clientId;
  state.clientContextId = event.state?.clientContextId || "";
  state.filter = "All";
  state.search = "";
  state.menuOpen = false;
  render();
});

window.addEventListener("resize", () => {
  const nextLayout = isDesktopViewport();
  if (nextLayout === state.desktopLayout) return;
  state.desktopLayout = nextLayout;
  render();
});

async function createHubRecord(collection, record) {
  const complete = { id: record.id || uid(collection.slice(0, -1) || "record"), ...record, createdAt: record.createdAt || new Date().toISOString() };
  await syncSheets("hub-create", { collection, record: complete });
  data.hub[collection] = Array.isArray(data.hub[collection]) ? data.hub[collection] : [];
  data.hub[collection].unshift(complete);
  persist();
  return complete;
}

async function updateHubRecord(collection, id, changes) {
  await syncSheets("hub-update", { collection, id, changes });
  const records = data.hub[collection] || [];
  const record = records.find(item => item.id === id);
  if (record) Object.assign(record, changes, { updatedAt: new Date().toISOString() });
  persist();
}

function editModeActive(user = currentUser()) {
  return isLeadership(user);
}

function editableRecord(collection, id) {
  if (!id) return null;
  if (collection === "tasks") return data.tasks.find(item => item.id === id) || null;
  if (collection === "clients") return data.clients.find(item => item.id === id) || null;
  if (collection === "employees") return data.users.find(item => item.id === id) || null;
  if (collection === "notifications") return data.notifications.find(item => item.id === id) || null;
  if (collection === "attendance") {
    for (const member of data.users) {
      const record = (member.attendance || []).find(item => item.id === id);
      if (record) return { ...record, userId: member.id, userName: member.name };
    }
    return null;
  }
  return (data.hub[collection] || []).find(item => item.id === id) || null;
}

async function updateTaskRecord(taskId, changes) {
  const task = data.tasks.find(item => item.id === taskId);
  if (!task) throw new Error("Task not found.");
  const assignee = data.users.find(item => item.username === (changes.assigneeUsername || task.assigneeUsername)) || data.users.find(item => item.id === changes.assigneeId);
  const payload = {
    title: changes.title ?? task.title,
    description: changes.description ?? task.description,
    assigneeUsername: changes.assigneeUsername || task.assigneeUsername || assignee?.username || "",
    assigneeId: assignee?.id || task.assigneeId,
    clientId: changes.clientId ?? task.clientId ?? "",
    clientName: data.clients.find(item => item.id === (changes.clientId ?? task.clientId))?.name || "",
    dueDate: changes.dueDate ?? task.dueDate,
    priority: changes.priority ?? task.priority,
    status: changes.status ?? task.status
  };
  const saved = await syncSheets("task-update", { taskId, ...payload });
  Object.assign(task, payload);
  if (saved) Object.assign(task, mapTasksRows([saved])[0]);
  task.progress = task.status === "Completed" ? 100 : task.status === "Review" ? 85 : task.status === "In Progress" ? 55 : 12;
  persist();
}

async function deleteTaskRecord(taskId) {
  const task = data.tasks.find(item => item.id === taskId);
  if (!task) throw new Error("Task not found.");
  await syncSheets("task-delete", { taskId });
  data.tasks = data.tasks.filter(item => item.id !== taskId);
  data.hub.notifications = (data.hub.notifications || []).filter(item => item.entityId !== taskId);
  persist();
}

async function updateClientRecord(clientId, changes) {
  const client = data.clients.find(item => item.id === clientId);
  if (!client) throw new Error("Client not found.");
  await syncSheets("client-update", { clientId, ...changes });
  Object.assign(client, changes);
  client.initials = initials(client.name);
  persist();
}

async function updateNotificationRecord(notificationId, changes) {
  const notification = data.notifications.find(item => item.id === notificationId);
  if (!notification) throw new Error("Notification not found.");
  await syncSheets("notification-update", { notificationId, ...changes });
  Object.assign(notification, changes, {
    read: typeof changes.read === "boolean" ? changes.read : notification.read,
    readAt: changes.read ? new Date().toISOString() : notification.readAt,
    updatedAt: new Date().toISOString()
  });
  persistNotifications();
}

async function updateAttendanceRecord(userId, recordId, changes) {
  const user = data.users.find(item => item.id === userId);
  if (!user) throw new Error("User not found.");
  const record = (user.attendance || []).find(item => item.id === recordId);
  if (!record) throw new Error("Attendance record not found.");
  await syncSheets("attendance-update", { userId, recordId, ...changes });
  Object.assign(record, changes, { updatedAt: new Date().toISOString() });
  persist();
}

async function updateEmployeeRecord(employeeId, changes) {
  const employee = data.users.find(item => item.id === employeeId);
  if (!employee) throw new Error("Employee not found.");
  const payload = {
    name: changes.name ?? employee.name,
    username: changes.username ?? employee.username,
    password: changes.password || "",
    roleKey: changes.roleKey ?? employee.roleKey,
    role: ROLE_LABELS[changes.roleKey ?? employee.roleKey] || employee.role,
    email: changes.email ?? employee.email ?? "",
    phone: changes.phone ?? employee.phone ?? "",
    dob: changes.dob ?? employee.dob ?? "",
    photo: employee.photo || ""
  };
  await syncSheets("employee-update", { employeeId, ...payload });
  Object.assign(employee, payload, { initials: initials(payload.name) });
  delete employee.password;
  persist();
}

async function login(username, password, remember = true) {
  const normalized = username.trim();
  if (!normalized || !password) throw new Error("Enter your employee ID and password.");
  const fallbackUser = buildFallbackUser(normalized);
  if (fallbackUser && fallbackUser.password === password) {
    const existingIndex = data.users.findIndex(item => item.id === fallbackUser.id);
    if (existingIndex >= 0) data.users[existingIndex] = { ...data.users[existingIndex], ...fallbackUser };
    else data.users.unshift(fallbackUser);
    state.currentUserId = fallbackUser.id;
    if (remember) safeWrite(USER_KEY, fallbackUser.id);
    else safeRemove(USER_KEY);
    state.screen = "app";
    state.view = "dashboard";
    state.history = [];
    state.serverConnected = false;
    persist();
    render();
    void enableNotifications(false);
    void syncSheets("login", { username: fallbackUser.username, userId: fallbackUser.id }).catch(() => {});
    if (supabaseClient) {
      void supabaseClient.auth.signInWithPassword({
        email: authEmailForUsername(normalized),
        password
      }).then(async result => {
        if (!result?.data?.session?.user) return;
        authToken = result.data.session.access_token || "";
        state.serverConnected = true;
        try {
          const signedInUser = await fetchSignedInProfile(result.data.session.user.id);
          const existingIndex = data.users.findIndex(item => item.id === signedInUser.id);
          if (existingIndex >= 0) data.users[existingIndex] = { ...data.users[existingIndex], ...signedInUser };
          else data.users.unshift(signedInUser);
          render();
          void loadSupabaseSnapshot().catch(error => console.warn("Valour HUB snapshot sync skipped:", error));
          startRealtimeSubscriptions();
        } catch (error) {
          console.warn("Valour HUB background backend sync failed:", error);
        }
      }).catch(() => {});
    }
    showToast(`Welcome to Valour HUB, ${fallbackUser.name.split(" ")[0]}.`);
    return;
  }
  const notificationPermissionRequest = (
    "Notification" in window
    && Notification.permission === "default"
  )
    ? Notification.requestPermission().catch(() => "default")
    : Promise.resolve("Notification" in window ? Notification.permission : "unsupported");
  let user = null;
  let backendSessionUserId = "";
  if (supabaseClient) {
    const result = await withTimeout(
      supabaseClient.auth.signInWithPassword({
        email: authEmailForUsername(normalized),
        password
      }).catch(error => ({ error })),
      3500,
      { error: new Error("Auth request timed out.") }
    );
    if (!result.error && result.data?.session?.user) {
      authToken = result.data.session.access_token;
      backendSessionUserId = result.data.session.user.id;
      try {
        user = await fetchSignedInProfile(backendSessionUserId);
      } catch (error) {
        await supabaseClient.auth.signOut().catch(() => {});
        authToken = "";
        user = null;
      }
    }
  }

  if (!user) {
    if (!fallbackUser || fallbackUser.password !== password) {
      throw new Error("Employee ID or password is incorrect.");
    }
    user = fallbackUser;
    authToken = "";
    state.serverConnected = false;
  }

  const existingIndex = data.users.findIndex(item => item.id === user.id);
  if (existingIndex >= 0) data.users[existingIndex] = { ...data.users[existingIndex], ...user };
  else data.users.unshift(user);
  state.currentUserId = user.id;
  if (remember) safeWrite(USER_KEY, user.id);
  else safeRemove(USER_KEY);
  state.screen = "app";
  state.view = "dashboard";
  state.history = [];
  persist();
  if (backendSessionUserId) {
    await loadSupabaseSnapshot().catch(() => {});
    startRealtimeSubscriptions();
  }
  if (await notificationPermissionRequest === "granted") await registerServiceWorker();
  render();
  void syncSheets("login", { username: user.username, userId: user.id }).catch(() => {});
  showToast(`Welcome to Valour HUB, ${user.name.split(" ")[0]}.`);
}

async function submitLoginPanel() {
  const panel = document.querySelector("[data-login-panel]");
  if (!panel) return;
  const username = panel.querySelector('#loginUsername')?.value || "";
  const password = panel.querySelector('#loginPassword')?.value || "";
  const remember = panel.querySelector('[name="remember"]')?.checked ?? true;
  await login(username, password, remember);
}

function wireLoginControls() {
  const panel = document.querySelector("[data-login-panel]");
  if (!panel) return;
  const submitButton = panel.querySelector('[data-action="login-submit"]');
  if (submitButton && !submitButton.dataset.wired) {
    submitButton.dataset.wired = "true";
    submitButton.addEventListener("click", async event => {
      event.preventDefault();
      try {
        await submitLoginPanel();
      } catch (error) {
        showToast(error.message || "Login could not be completed.");
      }
    });
  }
  const toggle = panel.querySelector('[data-action="toggle-password"]');
  if (toggle && !toggle.dataset.wired) {
    toggle.dataset.wired = "true";
    toggle.addEventListener("click", event => {
      event.preventDefault();
      const input = document.getElementById("loginPassword");
      if (!input) return;
      input.type = input.type === "password" ? "text" : "password";
      const visible = input.type === "text";
      toggle.innerHTML = icon(visible ? "eyeoff" : "eye");
      toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
      toggle.setAttribute("aria-pressed", visible ? "true" : "false");
    });
  }
}

async function logout() {
  stopRealtimeSubscriptions();
  if (supabaseClient) await supabaseClient.auth.signOut().catch(() => {});
  authToken = "";
  safeRemove(TOKEN_KEY);
  safeRemove(USER_KEY);
  state.currentUserId = null;
  state.screen = "login";
  state.view = "dashboard";
  state.history = [];
  state.menuOpen = false;
  state.modal = null;
  render();
}

function getLocation() {
  return new Promise(resolve => {
    if (!navigator.geolocation) {
      resolve({ latitude: null, longitude: null, accuracy: null, locationLabel: "Location unavailable" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy, locationLabel: `${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}` }),
      () => resolve({ latitude: null, longitude: null, accuracy: null, locationLabel: "Location not shared" }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

async function markAttendance(type) {
  if (state.busy) return;
  const user = currentUser();
  if (!user) return;
  const today = todayAttendance(user);
  if (type === "checkin" && today.checkin) return showToast("You are already checked in today.");
  if (type === "checkout" && (!today.checkin || today.checkout)) return showToast("There is no active check-in to close.");
  state.busy = true;
  showToast(type === "checkin" ? "Confirming your location..." : "Completing your workday...");
  const now = new Date();
  const location = await getLocation();
  try {
    const saved = await syncSheets("attendance", {
      type,
      userId: user.id,
      username: user.username,
      dateKey: localDateKey(now),
      time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      timestamp: now.toISOString(),
      ...location
    });
    user.attendance = user.attendance || [];
    user.attendance.push(mapAttendanceRow(saved));
    persist();
    showToast(type === "checkin" ? "Checked in. Have a productive day!" : "Checked out. Great work today!");
  } catch (error) {
    showToast(error.message || "Attendance could not be saved.");
  } finally {
    state.busy = false;
    render();
  }
}

async function updateTaskStatus(taskId, status) {
  const task = data.tasks.find(item => item.id === taskId);
  if (task) {
    const saved = await syncSheets("task-status", { taskId, status });
    Object.assign(task, mapTasksRows([saved])[0], { comments: task.comments || [] });
    persist();
  }
  state.modal = { type: "task-detail", id: taskId };
  render();
  showToast(`Task moved to ${status}.`);
}

async function addTaskComment(taskId, message) {
  const task = data.tasks.find(item => item.id === taskId);
  if (task) {
    task.comments = task.comments || [];
    const saved = await syncSheets("task-comment", {
      taskId,
      message,
      authorId: currentUser()?.id || "",
      createdAt: new Date().toISOString()
    });
    const comment = { id: saved.id, authorId: saved.author_id || "", message: saved.message || "", createdAt: saved.created_at };
    task.comments.push(comment);
    persist();
  }
  render();
  showToast("Comment added.");
}

async function createAssignedTask(values) {
  const assignee = data.users.find(item => item.username === values.assigneeUsername);
  if (!assignee) throw new Error("Please choose a valid assignee.");
  const client = data.clients.find(item => item.id === values.clientId);
  const saved = await syncSheets("task-create", {
    title: values.title,
    description: values.description || "",
    assigneeUsername: values.assigneeUsername,
    assigneeId: assignee.id,
    assignedById: currentUser().id,
    clientId: client?.id || "",
    clientName: client?.name || "",
    dueDate: values.dueDate,
    priority: values.priority,
    status: "To Do"
  });
  const task = mapTasksRows([saved])[0];
  data.tasks.unshift(task);
  persist();
}

async function createClient(values) {
  const client = { id: uid("client"), name: values.name, initials: initials(values.name), contact: values.contact, email: values.email, calendar: {} };
  await syncSheets("client-create", client);
  data.clients.push(client);
  state.selectedClientId = client.id;
  persist();
}

async function createEmployee(values) {
  const result = await syncSheets("employee-create", values);
  const profile = Array.isArray(result) ? result[0] : result;
  if (!profile) throw new Error("The employee account could not be created.");
  const employee = profileRowToUser(profile);
  data.users.push(employee);
  persist();
}

async function updateProfile(values) {
  const user = currentUser();
  const body = { name: values.name, username: user.username, email: values.email || "", phone: values.phone || "", dob: values.dob || "", photo: values.photo || user.photo || "" };
  if (values.password) {
    const passwordResult = await supabaseClient.auth.updateUser({ password: values.password });
    if (passwordResult.error) throw new Error(passwordResult.error.message || "Password could not be changed.");
  }
  await syncSheets("profile-update", { userId: user.id, ...body });
  Object.assign(user, body, { initials: initials(body.name) });
  persist();
}

async function handleForm(event) {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  if (state.busy) return;
  const type = form.dataset.form;
  const values = Object.fromEntries(new FormData(form).entries());
  const submit = form.querySelector('button[type="submit"]');
  const originalText = submit?.textContent;
  if (submit) { submit.disabled = true; submit.textContent = "Please wait..."; }
  state.busy = true;
  try {
    if (type === "login") {
      await login(values.username, values.password, values.remember === "on");
      return;
    }
    if (type === "task") {
      values.dueDate = values.dueMode === "date" ? values.dueDate : "";
      if (values.id) await updateTaskRecord(values.id, values);
      else await createAssignedTask(values);
      state.modal = null;
      showToast(values.id ? "Task updated successfully." : "Task assigned successfully.");
    } else if (type === "task-comment") {
      await addTaskComment(values.taskId, values.message);
      return;
    } else if (type === "leave") {
      if (values.toDate < values.fromDate) throw new Error("The end date must be on or after the start date.");
      const user = currentUser();
      await createHubRecord("leaves", { ownerId: user.id, employeeName: user.name, type: values.type, fromDate: values.fromDate, toDate: values.toDate, reason: values.reason, status: "Pending" });
      state.modal = null;
      showToast("Leave request submitted.");
    } else if (type === "self-task") {
      await createHubRecord("selfTasks", { ownerId: currentUser().id, title: values.title, priority: values.priority, dueDate: values.dueDate, status: "To Do", progress: 0 });
      state.modal = null;
      showToast("Self task created.");
    } else if (type === "note") {
      if (values.id) await updateHubRecord("notes", values.id, { title: values.title, category: values.category, body: values.body });
      else await createHubRecord("notes", { ownerId: currentUser().id, title: values.title, category: values.category, body: values.body });
      state.modal = null;
      showToast(values.id ? "Note updated." : "Private note saved.");
    } else if (type === "content") {
      const payload = { title: values.title, client: values.client, platform: values.platform, type: values.type, date: values.date, priority: values.priority, creativeStatus: "Not Started", approvalStatus: "Pending", postingStatus: "Draft" };
      if (values.id) await updateHubRecord("contentItems", values.id, payload);
      else await createHubRecord("contentItems", payload);
      state.modal = null;
      showToast(values.id ? "Content updated." : "Content added to the schedule.");
    } else if (type === "profile") {
      const photoInput = form.querySelector('input[name="photoFile"]');
      if (photoInput?.files?.[0]) values.photo = await readFileAsDataUrl(photoInput.files[0]);
      await updateProfile(values);
      state.modal = null;
      showToast("Profile updated.");
    } else if (type === "password") {
      if (values.password !== values.confirmPassword) throw new Error("The two passwords do not match.");
      if (values.password.length < 6) throw new Error("Password must contain at least six characters.");
      const user = currentUser();
      await updateProfile({ name: user.name, username: user.username, email: user.email, phone: user.phone, dob: user.dob, password: values.password });
      state.modal = null;
      showToast("Password updated.");
    } else if (type === "attendance-record") {
      const userId = values.userId || currentUser()?.id || "";
      const payload = { type: values.type, dateKey: values.dateKey, date: formatDate(values.dateKey, { day: "numeric", month: "short", year: "numeric" }), time: values.time, location: values.locationLabel || "" };
      await updateAttendanceRecord(userId, values.id, payload);
      state.modal = null;
      showToast("Attendance updated.");
    } else if (type === "notification") {
      const payload = { title: values.title, message: values.message, recipientId: values.recipientId || "", read: values.read === "true" };
      if (values.id) await updateNotificationRecord(values.id, payload);
      else await createNotification({ ...payload, actorId: currentUser()?.id || "", type: "notification" });
      state.modal = null;
      showToast(values.id ? "Notification updated." : "Notification saved.");
    } else if (type === "credential") {
      if (values.id) await updateHubRecord("credentials", values.id, { client: values.client, service: values.service, username: values.username, secret: values.secret, accessLevel: values.accessLevel });
      else await createHubRecord("credentials", { client: values.client, service: values.service, username: values.username, secret: values.secret, accessLevel: values.accessLevel });
      state.modal = null;
      showToast(values.id ? "Credential updated." : "Credential saved to the restricted vault.");
    } else if (type === "idea") {
      if (values.id) await updateHubRecord("ideas", values.id, { title: values.title, category: values.category, client: values.client, body: values.body });
      else await createHubRecord("ideas", { title: values.title, category: values.category, client: values.client, body: values.body, status: "New" });
      state.modal = null;
      showToast(values.id ? "Idea updated." : "Idea added to the vault.");
    } else if (type === "drive") {
      if (values.id) await updateHubRecord("driveLinks", values.id, { client: values.client, name: values.name, link: values.link });
      else await createHubRecord("driveLinks", { client: values.client, name: values.name, link: values.link, createdAt: new Date().toISOString() });
      state.modal = null;
      showToast(values.id ? "Drive link updated." : "Drive link saved.");
    } else if (type === "asset") {
      if (values.id) await updateHubRecord("assets", values.id, { title: values.title, type: values.type, client: values.client, link: values.link || "", updatedAt: new Date().toISOString() });
      else await createHubRecord("assets", { title: values.title, type: values.type, client: values.client, link: values.link || "", count: 1, updatedAt: new Date().toISOString() });
      state.modal = null;
      showToast(values.id ? "Asset collection updated." : "Asset collection created.");
    } else if (type === "sop") {
      if (values.id) await updateHubRecord("sops", values.id, { title: values.title, category: values.category, version: values.version, body: values.body, updatedAt: new Date().toISOString() });
      else await createHubRecord("sops", { title: values.title, category: values.category, version: values.version, body: values.body, updatedAt: new Date().toISOString() });
      state.modal = null;
      showToast(values.id ? "SOP updated." : "SOP published.");
    } else if (type === "finance") {
      const payload = { type: values.recordType, title: values.title, amount: Number(values.amount), dueDate: values.dueDate, rowColor: values.rowColor || "", note: values.note || "", date: values.dueDate };
      if (values.id) await updateHubRecord("finance", values.id, payload);
      else await createHubRecord("finance", payload);
      state.modal = null;
      showToast(values.id ? "Finance record updated." : "Finance record saved.");
    } else if (type === "crm") {
      const payload = { company: values.company, contact: values.contact, stage: values.stage, value: Number(values.value), nextAction: values.nextAction };
      if (values.id) await updateHubRecord("crm", values.id, payload);
      else await createHubRecord("crm", payload);
      state.modal = null;
      showToast(values.id ? "Opportunity updated." : "Opportunity added to the pipeline.");
    } else if (type === "meeting") {
      const payload = { client: values.client, title: values.title, date: values.date, time: values.time, attendees: values.attendees, agenda: values.agenda, status: "Scheduled" };
      if (values.id) await updateHubRecord("meetings", values.id, payload);
      else await createHubRecord("meetings", payload);
      state.modal = null;
      showToast(values.id ? "Meeting updated." : "Meeting scheduled.");
    } else if (type === "announcement") {
      const payload = { title: values.title, audience: values.audience, body: values.body };
      if (values.id) await updateHubRecord("announcements", values.id, payload);
      else await createHubRecord("announcements", payload);
      state.modal = null;
      showToast(values.id ? "Announcement updated." : "Announcement published.");
    } else if (type === "file") {
      const client = data.clients.find(item => item.id === values.clientId);
      const payload = { ownerId: currentUser().id, clientId: client?.id || "", clientName: client?.name || "", name: values.name, type: values.fileType, link: values.link || "", count: 1, updatedAt: new Date().toISOString() };
      if (values.id) await updateHubRecord("files", values.id, payload);
      else await createHubRecord("files", payload);
      state.modal = null;
      showToast(values.id ? "File record updated." : "File record added.");
    } else if (type === "client") {
      if (values.id) {
        await updateClientRecord(values.id, { name: values.name, contact: values.contact, email: values.email });
        state.selectedClientId = values.id;
        showToast("Client updated.");
      } else {
        await createClient(values);
        state.view = "client-workspace";
        showToast("Client workspace created.");
      }
      state.modal = null;
    } else if (type === "employee") {
      if (values.password && values.password.length < 6) throw new Error("Password must contain at least six characters.");
      if (values.id) {
        await updateEmployeeRecord(values.id, values);
        showToast("Employee updated.");
      } else {
        await createEmployee(values);
        showToast("Employee account created.");
      }
      state.modal = null;
    }
    render();
  } catch (error) {
    showToast(error.message || "Something went wrong.");
  } finally {
    state.busy = false;
    if (submit?.isConnected) { submit.disabled = false; submit.textContent = originalText; }
  }
}

async function handleHubUpdate(button) {
  const collection = button.dataset.hubUpdate;
  const field = button.dataset.field || "status";
  try {
    await updateHubRecord(collection, button.dataset.id, { [field]: button.dataset.status });
    render();
    showToast(`${button.dataset.status} saved.`);
  } catch (error) {
    showToast(error.message);
  }
}

async function handleApproval(button) {
  const approved = button.dataset.approvalAction === "approve";
  const isLeave = button.dataset.type === "Leave";
  const collection = isLeave ? "leaves" : "approvals";
  try {
    await updateHubRecord(collection, button.dataset.id, { status: approved ? "Approved" : "Rejected" });
    render();
    showToast(approved ? "Request approved." : "Request rejected.");
  } catch (error) {
    showToast(error.message);
  }
}

async function downloadWorkbook() {
  if (!authToken || !API_ENABLED) return showToast("Connect to the Valour HUB service to export company records.");
  try {
    const response = await fetch("/api/export", { headers: { Authorization: `Bearer ${authToken}` } });
    if (!response.ok) throw new Error("The workbook could not be downloaded.");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Valour_HUB_Records.xlsx";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Company workbook downloaded.");
  } catch (error) {
    showToast(error.message);
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;
  if (!["http:", "https:"].includes(window.location.protocol)) return null;
  if (state.serviceWorkerRegistration) return state.serviceWorkerRegistration;
  try {
    state.serviceWorkerRegistration = await navigator.serviceWorker.register(
      assetUrl("service-worker.js?v=20260728b"),
      { scope: APP_BASE }
    );
    return state.serviceWorkerRegistration;
  } catch (error) {
    console.warn("Valour HUB service worker could not start:", error);
    return null;
  }
}

async function enableNotifications(promptUser = true) {
  if (!("Notification" in window)) {
    if (promptUser) showToast("Notifications are not supported on this device.");
    return false;
  }
  let permission = Notification.permission;
  if (promptUser && permission === "default") permission = await Notification.requestPermission();
  if (permission !== "granted") {
    if (promptUser) showToast("Allow notifications in device settings to receive Valour HUB alerts.");
    return false;
  }
  await registerServiceWorker();
  if (promptUser) showToast("Valour HUB alerts are enabled.");
  return true;
}

document.addEventListener("submit", handleForm);

document.addEventListener("input", event => {
  if (event.target.matches("[data-search]")) {
    state.search = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const next = document.querySelector("[data-search]");
    if (next) { next.focus(); next.setSelectionRange(cursor, cursor); }
  }
});

document.addEventListener("change", event => {
  const target = event.target;
  if (!target?.matches?.('form[data-form="task"] [name="dueMode"]')) return;
  const row = document.querySelector("[data-due-date-row]");
  const help = document.querySelector("[data-due-help]");
  if (row) row.hidden = target.value !== "date";
  if (row) row.classList.toggle("is-visible", target.value === "date");
  if (help) help.textContent = target.value === "date" ? "Pick a delivery date for this task." : "Leave it open-ended when there is no deadline.";
  if (target.value === "date" && row) {
    window.setTimeout(() => {
      const card = row.closest(".modal-card");
      if (!card) return;
      const top = card.scrollTop + row.getBoundingClientRect().top - card.getBoundingClientRect().top - 18;
      card.scrollTo({ top, behavior: "smooth" });
    }, 0);
  }
});

document.addEventListener("click", async event => {
  const button = event.target.closest("button,[data-action]");
  if (!button) return;

  if (button.dataset.demoRole) {
    const account = DEMO_ACCOUNTS[button.dataset.demoRole];
    if (!account) return;
    await login(account.username, account.password, true);
    return;
  }
  if (button.dataset.nav) {
    if (button.dataset.nav === "menu") { state.menuOpen = true; render(); }
    else {
      if (button.dataset.nav === "notifications") markNotificationsRead(notificationTargetsCurrentUser);
      navigate(button.dataset.nav);
    }
    return;
  }
  if (button.dataset.view) {
    if (button.dataset.view === "notifications") markNotificationsRead(notificationTargetsCurrentUser);
    navigate(button.dataset.view);
    return;
  }
  if (button.dataset.client) { navigate("client-workspace", { clientId: button.dataset.client }); return; }
  if (button.dataset.workspaceLink) {
    const clientId = button.dataset.clientId || state.selectedClientId;
    const client = data.clients.find(item => item.id === clientId);
    if (!client) {
      showToast("This client workspace is unavailable.");
      return;
    }
    state.selectedClientId = client.id;
    const destinations = {
      "Task board": "tasks",
      Files: "files",
      "Password vault": "vault",
      "Content ideas": "idea-vault",
      Meetings: "meetings",
      Reports: "reports",
      "Drive Manager": "drive-manager"
    };
    if (button.dataset.workspaceLink === "Overview") {
      state.clientContextId = "";
      render();
      return;
    }
    if (button.dataset.workspaceLink === "Brand profile") {
      state.modal = { type: "client", id: client.id, clientId: client.id, clientName: client.name };
      render();
      return;
    }
    const destination = destinations[button.dataset.workspaceLink];
    if (destination) navigate(destination, { clientId: client.id, clientContextId: client.id });
    return;
  }
  if (button.dataset.openTask) { state.modal = { type: "task-detail", id: button.dataset.openTask }; render(); return; }
  if (button.dataset.taskStatus) { await updateTaskStatus(button.dataset.id, button.dataset.taskStatus); return; }
  if (button.dataset.taskId && button.dataset.action === "delete-task") {
    const task = data.tasks.find(item => item.id === button.dataset.taskId);
    if (!task) return;
    const proceed = window.confirm(`Delete task Ã¢â‚¬Å“${task.title}Ã¢â‚¬Â? This cannot be undone.`);
    if (!proceed) return;
    try {
      await deleteTaskRecord(task.id);
      state.modal = null;
      render();
      showToast("Task deleted.");
    } catch (error) {
      showToast(error.message || "Could not delete the task.");
    }
    return;
  }
  if (button.dataset.taskCalendarShift) {
    const calendar = button.closest("[data-task-calendar]");
    if (!calendar) return;
    const selectedValue = calendar.querySelector('[name="dueDate"]')?.value || localDateKey();
    const minimumValue = calendar.dataset.minDate || localDateKey();
    const visibleDate = dateFromKey(calendar.dataset.calendarMonth || selectedValue);
    const shiftedDate = new Date(visibleDate.getFullYear(), visibleDate.getMonth() + Number(button.dataset.taskCalendarShift), 1);
    calendar.outerHTML = taskCalendarMarkup(selectedValue, localDateKey(shiftedDate), minimumValue);
    return;
  }
  if (button.dataset.taskCalendarDay) {
    const calendar = button.closest("[data-task-calendar]");
    if (!calendar || button.disabled) return;
    const selectedValue = button.dataset.taskCalendarDay;
    const minimumValue = calendar.dataset.minDate || localDateKey();
    calendar.outerHTML = taskCalendarMarkup(selectedValue, selectedValue, minimumValue);
    return;
  }
  if (button.dataset.modal) { state.modal = { type: button.dataset.modal, id: button.dataset.editId || "", clientId: button.dataset.clientId || "", clientName: button.dataset.clientName || "" }; render(); return; }
  if (button.dataset.filter) { state.filter = button.dataset.filter; render(); return; }
  if (button.dataset.hubUpdate) { await handleHubUpdate(button); return; }
  if (button.dataset.approvalAction) { await handleApproval(button); return; }
  if (button.dataset.cycleSelfTask) {
    const item = (data.hub.selfTasks || []).find(record => record.id === button.dataset.cycleSelfTask);
    if (item) {
      const next = item.status === "To Do" ? ["In Progress", 50] : item.status === "In Progress" ? ["Completed", 100] : ["To Do", 0];
      await updateHubRecord("selfTasks", item.id, { status: next[0], progress: next[1] });
      render();
      showToast(`Self task moved to ${next[0]}.`);
    }
    return;
  }
  if (button.dataset.calendarShift) {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() + Number(button.dataset.calendarShift), 1);
    render();
    return;
  }
  if (button.dataset.revealSecret !== undefined) {
    const secret = button.closest(".vault-secret").querySelector("[data-secret-value]");
    const showing = secret.textContent !== "Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢";
    secret.textContent = showing ? "Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢" : secret.dataset.secretValue;
    button.innerHTML = icon(showing ? "eye" : "eyeoff");
    return;
  }
  if (button.dataset.copy) {
    try { await navigator.clipboard.writeText(button.dataset.copy); showToast("Copied securely."); }
    catch { showToast("Copy is unavailable on this device."); }
    return;
  }

  const action = button.dataset.action;
  if (!action) return;
  if (action === "open-menu") { state.menuOpen = true; render(); }
  else if (action === "close-menu") { state.menuOpen = false; render(); }
  else if (action === "close-modal") { state.modal = null; render(); }
  else if (action === "back") goBack();
  else if (action === "profile") navigate("profile");
  else if (action === "notifications") {
    markNotificationsRead(notificationTargetsCurrentUser);
    navigate("notifications");
  }
  else if (action === "tasks") navigate("tasks");
  else if (action === "scheduler") navigate("scheduler");
  else if (action === "settings") navigate("settings");
  else if (action === "rewards") navigate("dashboard");
  else if (action === "meetings") navigate("meetings");
  else if (action === "open-menu") { state.menuOpen = true; render(); }
  else if (action === "checkin") await markAttendance("checkin");
  else if (action === "checkout") await markAttendance("checkout");
  else if (action === "view-attendance") navigate("attendance");
  else if (action === "toggle-theme") { state.theme = state.theme === "dark" ? "light" : "dark"; safeWrite(THEME_KEY, state.theme); render(); }
  else if (action === "forgot-password") showToast("Contact your administrator or use your recovery email to reset access.");
  else if (action === "logout") await logout();
  else if (action === "download-workbook") await downloadWorkbook();
  else if (action === "enable-notifications") await enableNotifications(true);
  else if (action === "mark-all-read") {
    markNotificationsRead(notificationTargetsCurrentUser);
    render();
    showToast("All notifications marked as read.");
  }
});

window.ValourHubAuth = {
  login,
  submitLoginPanel,
  logout
};

async function initialize() {
  try {
    setTheme();
    state.screen = "splash";
    render();
    void registerServiceWorker();
    await new Promise(resolve => setTimeout(resolve, 450));
    state.screen = "login";
    render();

    const urlLogin = loginQueryPayload();
    if (urlLogin) {
      void (async () => {
        try {
          await login(urlLogin.username, urlLogin.password, urlLogin.remember);
          clearLoginQuery();
        } catch (error) {
          console.warn("Valour HUB URL login failed:", error);
        }
      })();
    }

    if (!supabaseClient) {
      console.warn("Valour HUB secure database library did not load. Showing login in offline mode.");
      return;
    }

    supabaseClient.auth.onAuthStateChange((_event, session) => {
      authToken = session?.access_token || "";
      if (!session) {
        state.serverConnected = false;
        stopRealtimeSubscriptions();
      }
    });

    const sessionPromise = supabaseClient.auth.getSession().catch(error => {
      console.warn("Valour HUB session check failed:", error);
      return { data: { session: null } };
    });

    void sessionPromise.then(async result => {
      const session = result.data?.session;
      if (!session?.user) {
        if (state.currentUserId || safeRead(USER_KEY)) return;
        authToken = "";
        safeRemove(TOKEN_KEY);
        safeRemove(USER_KEY);
        state.currentUserId = null;
        if (state.screen !== "login") {
          state.screen = "login";
          render();
        }
        return;
      }

      try {
        authToken = session.access_token || "";
        const signedInUser = await fetchSignedInProfile(session.user.id);
        const existingIndex = data.users.findIndex(item => item.id === signedInUser.id);
        if (existingIndex >= 0) data.users[existingIndex] = { ...data.users[existingIndex], ...signedInUser };
        else data.users.unshift(signedInUser);
        state.currentUserId = signedInUser.id;
        safeWrite(USER_KEY, signedInUser.id);
        state.screen = "app";
        state.view = "dashboard";
        render();
        void loadSupabaseSnapshot().catch(error => console.warn("Valour HUB snapshot sync skipped:", error));
        startRealtimeSubscriptions();
      } catch (error) {
        console.warn("Valour HUB delayed session sync failed:", error);
      }
    });
  } catch (error) {
    console.error("Valour HUB boot error:", error);
    if (app) app.innerHTML = bootErrorMarkup(error.message || "Unknown boot error");
  }
}

initialize();





