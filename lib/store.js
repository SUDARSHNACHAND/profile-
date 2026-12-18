"use strict";

const fs = require("fs");
const path = require("path");

const DATA_DIR = process.env.PORTFOLIO_DATA_DIR
  ? path.resolve(process.env.PORTFOLIO_DATA_DIR)
  : path.join(__dirname, "..", "data");
const CONFIG_PATH = path.join(DATA_DIR, "site-config.json");
const STATIC_EXPORT_CONFIG_PATH = path.join(__dirname, "..", "site-config.json");
const STATIC_NOTIFICATION_PATH = path.join(__dirname, "..", "notification-config.js");
const TELEMETRY_PATH = path.join(DATA_DIR, "telemetry.json");

const DEFAULT_HOME_APPS = [
  {
    id: "builtin-terminal",
    label: "Terminal",
    enabled: true,
    actionType: "builtin",
    actionTarget: "terminal",
    builtinKey: "terminal",
    iconType: "svg-terminal",
    iconSrc: "",
    iconBadge: ">_",
    iconColor: "#1f2430",
    tileClass: "",
    removable: false,
  },
  {
    id: "builtin-linkedin",
    label: "LinkedIn",
    enabled: true,
    actionType: "builtin",
    actionTarget: "linkedin",
    builtinKey: "linkedin",
    iconType: "img",
    iconSrc: "home%20contact/PRINTER/Linkedin-logo.svg.png",
    iconBadge: "IN",
    iconColor: "#0a66c2",
    tileClass: "is-tile-rounded",
    removable: true,
  },
  {
    id: "builtin-facebook",
    label: "Facebook",
    enabled: true,
    actionType: "url",
    actionTarget: "https://www.facebook.com/share/1GtrMDb1bX/",
    builtinKey: "facebook",
    iconType: "img",
    iconSrc: "home%20contact/250px-Facebook_f_logo_(2019).svg.png",
    iconBadge: "FB",
    iconColor: "#1877f2",
    tileClass: "is-tile-circle",
    removable: true,
  },
  {
    id: "builtin-github",
    label: "GitHub",
    enabled: true,
    actionType: "builtin",
    actionTarget: "github",
    builtinKey: "github",
    iconType: "img",
    iconSrc: "home%20contact/250px-Octicons-mark-github.svg.png",
    iconBadge: "GH",
    iconColor: "#111827",
    tileClass: "is-tile-light",
    removable: true,
  },
  {
    id: "builtin-email",
    label: "Email",
    enabled: true,
    actionType: "url",
    actionTarget: "mailto:sudarshanachand007@gmail.com",
    builtinKey: "email",
    iconType: "img",
    iconSrc: "home%20contact/330px-Gmail_icon_(2026).svg.png",
    iconBadge: "@",
    iconColor: "#ea4335",
    tileClass: "is-tile-light",
    removable: true,
  },
  {
    id: "builtin-instagram",
    label: "Instagram",
    enabled: true,
    actionType: "builtin",
    actionTarget: "instagram",
    builtinKey: "instagram",
    iconType: "img",
    iconSrc: "home%20contact/250px-Instagram_icon.png",
    iconBadge: "IG",
    iconColor: "#e1306c",
    tileClass: "is-tile-rounded",
    removable: true,
  },
  {
    id: "builtin-snapchat",
    label: "Snapchat",
    enabled: true,
    actionType: "builtin",
    actionTarget: "snapchat",
    builtinKey: "snapchat",
    iconType: "img",
    iconSrc: "home%20contact/250px-Snapchat-logo-svgrepo-com.svg.png",
    iconBadge: "SC",
    iconColor: "#fffc00",
    tileClass: "is-tile-rounded",
    removable: true,
  },
  {
    id: "builtin-x",
    label: "X",
    enabled: true,
    actionType: "url",
    actionTarget: "https://x.com/sudarshan__ms",
    builtinKey: "x",
    iconType: "img",
    iconSrc: "home%20contact/250px-X_logo.jpg",
    iconBadge: "X",
    iconColor: "#000000",
    tileClass: "is-tile-rounded is-tile-dark-border",
    removable: true,
  },
  {
    id: "builtin-wallpaper",
    label: "Wallpaper",
    enabled: true,
    actionType: "builtin",
    actionTarget: "wallpaper",
    builtinKey: "wallpaper",
    iconType: "img",
    iconSrc: "wallpaper%20linux/wallpaper%20icon%20app.jpeg",
    iconBadge: "WP",
    iconColor: "#16a34a",
    tileClass: "is-tile-rounded is-tile-dark-border",
    removable: true,
  },
  {
    id: "builtin-skills",
    label: "Skills",
    enabled: true,
    actionType: "builtin",
    actionTarget: "skills",
    builtinKey: "skills",
    iconType: "img",
    iconSrc: "assets/skills-icon.png",
    iconBadge: "?",
    iconColor: "#eab308",
    tileClass: "",
    removable: true,
  },
  {
    id: "builtin-portfolio",
    label: "Portfolio",
    enabled: true,
    actionType: "url",
    actionTarget: "https://portfolio-pi-dusky-42.vercel.app/#home",
    builtinKey: "portfolio",
    iconType: "img",
    iconSrc: "assets/portfolio-folder.png",
    iconBadge: "PF",
    iconColor: "#0ea5e9",
    tileClass: "",
    removable: true,
  },
];

const DEFAULT_SKILLS = [
  { pkg: "html5-css3", name: "HTML5 & CSS3", cat: "Web UI", tier: "Advanced", pct: 90, icon: "html", color: "#e34f26" },
  { pkg: "linux-shell", name: "Linux (Ubuntu / CLI)", cat: "OS", tier: "Advanced", pct: 88, icon: "linux", color: "#f5c451" },
  { pkg: "git-github", name: "Git & GitHub", cat: "VCS", tier: "Advanced", pct: 88, icon: "git", color: "#f05032" },
  { pkg: "docker-compose", name: "Docker & Compose", cat: "Containers", tier: "Advanced", pct: 86, icon: "docker", color: "#2496ed" },
  { pkg: "github-actions", name: "GitHub Actions", cat: "CI/CD", tier: "Advanced", pct: 85, icon: "actions", color: "#6aa6ff" },
  { pkg: "python3", name: "Python", cat: "Language", tier: "Strong", pct: 84, icon: "python", color: "#3776ab" },
  { pkg: "jenkins-ci", name: "Jenkins", cat: "CI/CD", tier: "Strong", pct: 82, icon: "jenkins", color: "#d24939" },
  { pkg: "flask-web", name: "Flask", cat: "Backend", tier: "Strong", pct: 82, icon: "flask", color: "#8fd47c" },
  { pkg: "figma-ui", name: "Figma", cat: "UI/UX", tier: "Strong", pct: 82, icon: "figma", color: "#a259ff" },
  { pkg: "pytest-qa", name: "Pytest", cat: "Testing", tier: "Proficient", pct: 80, icon: "pytest", color: "#0a9edc" },
  { pkg: "net-protocols", name: "TCP/IP, DNS, HTTP/TLS", cat: "Networking", tier: "Proficient", pct: 80, icon: "network", color: "#38bdf8" },
  { pkg: "k8s-minikube", name: "Kubernetes & Minikube", cat: "Orchestration", tier: "Intermediate+", pct: 78, icon: "k8s", color: "#326ce5" },
  { pkg: "mysql-sql", name: "SQL (MySQL)", cat: "Database", tier: "Intermediate+", pct: 78, icon: "mysql", color: "#00758f" },
  { pkg: "terraform-iac", name: "Terraform", cat: "Cloud / IaC", tier: "Intermediate", pct: 76, icon: "terraform", color: "#7b42bc" },
  { pkg: "javascript-es", name: "JavaScript", cat: "Language", tier: "Intermediate", pct: 76, icon: "js", color: "#f7df1e" },
  { pkg: "aws-ec2", name: "AWS (EC2)", cat: "Cloud", tier: "Intermediate", pct: 75, icon: "aws", color: "#ff9900" },
  { pkg: "prom-grafana", name: "Prometheus & Grafana", cat: "Monitoring", tier: "Intermediate", pct: 75, icon: "monitoring", color: "#e6522c" },
  { pkg: "java-jdk", name: "Java", cat: "Language", tier: "Intermediate", pct: 74, icon: "java", color: "#f89820" },
  { pkg: "cpp-lang", name: "C++", cat: "Language", tier: "Foundational+", pct: 72, icon: "cpp", color: "#00599c" },
  { pkg: "data-cv-stack", name: "Pandas, NumPy, Sklearn & OpenCV", cat: "ML / CV / OCR", tier: "Foundational+", pct: 72, icon: "ml", color: "#10b981" },
];

const DEFAULT_SITE_CONFIG = {
  notification: {
    title: "Run these commands",
    commands: ["git clone portfolio", "sudhanfetch", "projects", "skills", "resume"],
    speed: 5,
    startDelayMs: 450,
    showOnce: false,
  },
  homeAppsVersion: 1,
  homeApps: DEFAULT_HOME_APPS.map((a) => ({ ...a })),
  customPages: [],
  appData: {
    linkedinUrl: "https://www.linkedin.com/in/sudarshna-chand-m-s-8a8917291",
    githubHandle: "SUDARSHNACHAND",
    githubUrl: "https://github.com/SUDARSHNACHAND",
    email: "sudarshanachand007@gmail.com",
    instagramHandle: "@sudarshan__ms",
    instagramUrl: "https://www.instagram.com/sudarshan__ms?jplx=MW1vN3BidDYxMjZucQ%3D%3D",
    snapchatHandle: "@sudarshxn_04",
    snapchatUrl: "https://www.snapchat.com/@sudarshxn_04?share_id=cHeyiZT-G5k&locale=en-IN",
    facebookUrl: "https://www.facebook.com/share/1GtrMDb1bX/",
    xUrl: "https://x.com/sudarshan__ms",
    portfolioUrl: "https://portfolio-pi-dusky-42.vercel.app/#home",
  },
  terminalData: {
    fullName: "Sudarshna Chand M S",
    role: "DevOps & Cloud Engineer (Fresher)",
    location: "Karaikudi, Tamil Nadu",
    education: "B.E. CSE 2023–2027 · CGPA 7.40/10",
    college: "Mount Zion College of Engg & Tech",
    internSummary: "DevOps @ Elevate Labs (Oct–Dec 2026)",
    otherInterns: "UI/UX @ Approtech · AI @ SD Pro · IoT @ Imbed",
    course: "Decoding DevOps, Udemy (in progress)",
    status: "open to entry-level DevOps / Cloud roles",
    skills: DEFAULT_SKILLS.map((s) => ({ ...s })),
  },
  uiConfig: {
    windowTitle: "sudhan@linux-workstation: ~/HOME",
    lockWelcome: "Welcome",
    lockButtonText: "Log In",
    lockTopLabel: "sudhan-lockscreen",
    defaultTheme: "dark",
    defaultAccent: "green",
    defaultLayout: "grid",
    showHomeWidgets: true,
    showActivitiesBtn: true,
    dashPanels: {
      system: true,
      battery: true,
      network: true,
      speed: true,
    },
  },
};

function createDefaultTelemetry() {
  return {
    totalPageViews: 0,
    uniqueVisitorIds: [],
    pageCounts: { terminal: 0 },
    commandCounts: {},
    powerCounts: { exitPrompt: 0, powerOff: 0, powerOn: 0 },
    securityStats: {
      failedLogins: 0,
      lockouts: 0,
      successfulLogins: 0,
    },
    recentEvents: [],
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function str(val, fallback, maxLen = 400) {
  if (typeof val !== "string") return fallback;
  const cleaned = val.trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function safeActionTarget(val, actionType, fallback = "https://github.com") {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  if (actionType === "url") {
    if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed.slice(0, 320);
    return fallback;
  }
  return trimmed.slice(0, 120);
}

function safeImageSrc(val, fallback = "") {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|assets\/|home%20contact\/|home contact\/|wallpaper%20linux\/|wallpaper linux\/|fun%20action\/|fun action\/)/i.test(trimmed)) {
    return trimmed.slice(0, 320);
  }
  return fallback;
}

function safeHex(val, fallback = "#16a34a") {
  return typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;
}

function sanitizeHomeApp(raw, idx) {
  if (!raw || typeof raw !== "object") return null;
  const idRaw = typeof raw.id === "string" ? raw.id.trim() : "";
  const id = /^[A-Za-z0-9_-]{2,64}$/.test(idRaw) ? idRaw : `app-${idx + 1}`;
  const label = str(raw.label, `App ${idx + 1}`, 32);
  const actionType = ["builtin", "url", "page", "command"].includes(raw.actionType)
    ? raw.actionType
    : "url";
  const actionTarget = safeActionTarget(raw.actionTarget, actionType, "");
  if (!actionTarget) return null;

  const iconType = ["svg-terminal", "img", "badge"].includes(raw.iconType)
    ? raw.iconType
    : raw.iconSrc
    ? "img"
    : "badge";
  const iconSrc = iconType === "img" ? safeImageSrc(raw.iconSrc, "") : "";
  const finalIconType = iconType === "img" && !iconSrc ? "badge" : iconType;

  return {
    id,
    label,
    enabled: raw.enabled !== false,
    actionType,
    actionTarget,
    builtinKey: typeof raw.builtinKey === "string" ? raw.builtinKey.slice(0, 32) : "",
    iconType: finalIconType,
    iconSrc,
    iconBadge: str(raw.iconBadge, label.slice(0, 2).toUpperCase(), 3).toUpperCase(),
    iconColor: safeHex(raw.iconColor, "#16a34a"),
    tileClass: typeof raw.tileClass === "string" ? raw.tileClass.slice(0, 80) : "is-tile-rounded",
    removable: id === "builtin-terminal" ? false : raw.removable !== false,
  };
}

function sanitizeCustomPage(raw, idx) {
  if (!raw || typeof raw !== "object") return null;
  const idRaw = typeof raw.id === "string" ? raw.id.trim() : "";
  const id = /^[A-Za-z0-9_-]{2,64}$/.test(idRaw) ? idRaw : `page-${Date.now()}-${idx}`;
  const title = str(raw.title, `Custom Page ${idx + 1}`, 80);
  const linkUrlRaw = typeof raw.linkUrl === "string" ? raw.linkUrl.trim() : "";
  const linkUrl = /^(https?:\/\/|mailto:)/i.test(linkUrlRaw) ? linkUrlRaw.slice(0, 320) : "";
  const embedRaw = typeof raw.embedUrl === "string" ? raw.embedUrl.trim() : "";
  const embedUrl =
    /^https:\/\//i.test(embedRaw) || /^[A-Za-z0-9 _%./-]+\.html$/i.test(embedRaw)
      ? embedRaw.slice(0, 320)
      : "";

  return {
    id,
    title,
    subtitle: typeof raw.subtitle === "string" ? raw.subtitle.trim().slice(0, 140) : "",
    badge: str(raw.badge, "PAGE", 16).toUpperCase(),
    body: typeof raw.body === "string" ? raw.body.replace(/\r\n/g, "\n").slice(0, 4000) : "",
    imageUrl: safeImageSrc(raw.imageUrl, ""),
    linkLabel: str(raw.linkLabel, "Open Link ↗", 40),
    linkUrl,
    embedUrl,
  };
}

function sanitizeSkillItem(raw, idx) {
  if (!raw || typeof raw !== "object") return null;
  const name = str(raw.name, "", 56);
  if (!name) return null;
  const pctNum = Number(raw.pct);
  const pct = Number.isFinite(pctNum) ? Math.min(100, Math.max(1, Math.round(pctNum))) : 75;
  const pkgSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32);
  return {
    pkg: str(raw.pkg, pkgSlug || `skill-${idx + 1}`, 36),
    name,
    cat: str(raw.cat, "Tech", 28),
    tier: str(raw.tier, "Proficient", 24),
    pct,
    icon: str(raw.icon, "network", 24).toLowerCase(),
    color: safeHex(raw.color, "#8fd47c"),
  };
}

function sanitizeSiteConfig(raw = {}) {
  const def = clone(DEFAULT_SITE_CONFIG);
  const src = raw && typeof raw === "object" ? raw : {};

  // Paper Plane Notification
  const n = src.notification && typeof src.notification === "object" ? src.notification : {};
  def.notification.title = str(n.title, def.notification.title, 80);
  if (Array.isArray(n.commands)) {
    const cmds = n.commands
      .map((c) => (typeof c === "string" ? c.trim().slice(0, 80) : ""))
      .filter(Boolean)
      .slice(0, 14);
    if (cmds.length > 0) def.notification.commands = cmds;
  }
  const speedNum = Number(n.speed);
  if (Number.isFinite(speedNum)) {
    def.notification.speed = Math.min(10, Math.max(1, Math.round(speedNum)));
  }
  const delayNum = Number(n.startDelayMs);
  if (Number.isFinite(delayNum)) {
    def.notification.startDelayMs = Math.min(5000, Math.max(0, Math.round(delayNum)));
  }
  def.notification.showOnce = Boolean(n.showOnce);

  // Home Apps
  if (Number.isFinite(Number(src.homeAppsVersion)) && Number(src.homeAppsVersion) > 0) {
    def.homeAppsVersion = Math.floor(Number(src.homeAppsVersion));
  }
  if (Array.isArray(src.homeApps)) {
    const cleaned = src.homeApps.map(sanitizeHomeApp).filter(Boolean).slice(0, 24);
    if (cleaned.length > 0) {
      def.homeApps = cleaned;
    }
  }

  // Custom Pages
  if (Array.isArray(src.customPages)) {
    def.customPages = src.customPages.map(sanitizeCustomPage).filter(Boolean).slice(0, 20);
  }

  // App Modal / Social URLs
  const ad = src.appData && typeof src.appData === "object" ? src.appData : {};
  const aDef = def.appData;
  aDef.linkedinUrl = safeActionTarget(ad.linkedinUrl, "url", aDef.linkedinUrl);
  aDef.githubHandle = str(ad.githubHandle, aDef.githubHandle, 50);
  aDef.githubUrl = safeActionTarget(ad.githubUrl, "url", aDef.githubUrl);
  aDef.email = str(ad.email, aDef.email, 120);
  aDef.instagramHandle = str(ad.instagramHandle, aDef.instagramHandle, 50);
  aDef.instagramUrl = safeActionTarget(ad.instagramUrl, "url", aDef.instagramUrl);
  aDef.snapchatHandle = str(ad.snapchatHandle, aDef.snapchatHandle, 50);
  aDef.snapchatUrl = safeActionTarget(ad.snapchatUrl, "url", aDef.snapchatUrl);
  aDef.facebookUrl = safeActionTarget(ad.facebookUrl, "url", aDef.facebookUrl);
  aDef.xUrl = safeActionTarget(ad.xUrl, "url", aDef.xUrl);
  aDef.portfolioUrl = safeActionTarget(ad.portfolioUrl, "url", aDef.portfolioUrl);

  // Terminal Profile & Pacman Skills
  const td = src.terminalData && typeof src.terminalData === "object" ? src.terminalData : {};
  const tDef = def.terminalData;
  tDef.fullName = str(td.fullName, tDef.fullName, 80);
  tDef.role = str(td.role, tDef.role, 80);
  tDef.location = str(td.location, tDef.location, 80);
  tDef.education = str(td.education, tDef.education, 100);
  tDef.college = str(td.college, tDef.college, 100);
  tDef.internSummary = str(td.internSummary, tDef.internSummary, 100);
  tDef.otherInterns = str(td.otherInterns, tDef.otherInterns, 140);
  tDef.course = str(td.course, tDef.course, 100);
  tDef.status = str(td.status, tDef.status, 100);
  if (Array.isArray(td.skills)) {
    const cleanSkills = td.skills.map(sanitizeSkillItem).filter(Boolean).slice(0, 32);
    if (cleanSkills.length > 0) tDef.skills = cleanSkills;
  }

  // UI & Dashboard Visibility Config
  const ui = src.uiConfig && typeof src.uiConfig === "object" ? src.uiConfig : {};
  const uDef = def.uiConfig;
  uDef.windowTitle = str(ui.windowTitle, uDef.windowTitle, 80);
  uDef.lockWelcome = str(ui.lockWelcome, uDef.lockWelcome, 40);
  uDef.lockButtonText = str(ui.lockButtonText, uDef.lockButtonText, 24);
  uDef.lockTopLabel = str(ui.lockTopLabel, uDef.lockTopLabel, 40);
  uDef.defaultTheme = ui.defaultTheme === "light" ? "light" : "dark";
  uDef.defaultAccent = ["green", "emerald", "cyan", "amber"].includes(ui.defaultAccent)
    ? ui.defaultAccent
    : "green";
  uDef.defaultLayout = ui.defaultLayout === "freeform" ? "freeform" : "grid";
  uDef.showHomeWidgets = ui.showHomeWidgets !== false;
  uDef.showActivitiesBtn = ui.showActivitiesBtn !== false;
  const dp = ui.dashPanels && typeof ui.dashPanels === "object" ? ui.dashPanels : {};
  uDef.dashPanels = {
    system: dp.system !== false,
    battery: dp.battery !== false,
    network: dp.network !== false,
    speed: dp.speed !== false,
  };

  return def;
}

function readSiteConfig() {
  ensureDataDir();
  if (!fs.existsSync(CONFIG_PATH)) {
    const initial = clone(DEFAULT_SITE_CONFIG);
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    return sanitizeSiteConfig(parsed);
  } catch (_err) {
    return clone(DEFAULT_SITE_CONFIG);
  }
}

function formatNotificationJsLocal(notification) {
  const notif = {
    title: notification?.title || "Run these commands",
    commands: Array.isArray(notification?.commands)
      ? notification.commands
      : ["git clone portfolio", "sudhanfetch", "projects", "skills", "resume"],
    speed: Number(notification?.speed) || 5,
    startDelayMs: Number(notification?.startDelayMs) || 450,
    showOnce: Boolean(notification?.showOnce),
  };
  return [
    "/**",
    " * Central configuration for the Paper Plane Notification component.",
    " * Auto-managed by Local-to-Live Git-Based CMS & Admin Panel.",
    " */",
    `window.notificationConfig = ${JSON.stringify(notif, null, 2)};`,
    "",
  ].join("\n");
}

function writeSiteConfig(nextConfig) {
  ensureDataDir();
  let prev = null;
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      prev = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    }
  } catch (_err) {}

  const clean = sanitizeSiteConfig(nextConfig);
  const prevAppsJson = prev && Array.isArray(prev.homeApps) ? JSON.stringify(prev.homeApps) : "";
  const nextAppsJson = JSON.stringify(clean.homeApps);
  if (prevAppsJson && prevAppsJson !== nextAppsJson) {
    clean.homeAppsVersion = Math.max((prev.homeAppsVersion || 1) + 1, Date.now());
  } else if (!clean.homeAppsVersion) {
    clean.homeAppsVersion = 1;
  }

  const serialized = JSON.stringify(clean, null, 2);
  fs.writeFileSync(CONFIG_PATH, serialized, "utf8");
  if (!process.env.PORTFOLIO_DATA_DIR) {
    fs.writeFileSync(STATIC_EXPORT_CONFIG_PATH, `${serialized}\n`, "utf8");
    fs.writeFileSync(STATIC_NOTIFICATION_PATH, formatNotificationJsLocal(clean.notification), "utf8");
  }
  return clean;
}

function resetSiteConfig() {
  return writeSiteConfig({
    ...DEFAULT_SITE_CONFIG,
    homeAppsVersion: Date.now(),
  });
}

function readTelemetry() {
  ensureDataDir();
  if (!fs.existsSync(TELEMETRY_PATH)) {
    const initial = createDefaultTelemetry();
    fs.writeFileSync(TELEMETRY_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(TELEMETRY_PATH, "utf8"));
    const base = createDefaultTelemetry();
    return {
      ...base,
      ...parsed,
      pageCounts: { ...base.pageCounts, ...(parsed.pageCounts || {}) },
      commandCounts: { ...(parsed.commandCounts || {}) },
      powerCounts: { ...base.powerCounts, ...(parsed.powerCounts || {}) },
      securityStats: { ...base.securityStats, ...(parsed.securityStats || {}) },
      uniqueVisitorIds: Array.isArray(parsed.uniqueVisitorIds)
        ? parsed.uniqueVisitorIds.slice(-500)
        : [],
      recentEvents: Array.isArray(parsed.recentEvents)
        ? parsed.recentEvents.slice(0, 150)
        : [],
    };
  } catch (_err) {
    return createDefaultTelemetry();
  }
}

function writeTelemetry(telemetry) {
  ensureDataDir();
  fs.writeFileSync(TELEMETRY_PATH, JSON.stringify(telemetry, null, 2), "utf8");
}

module.exports = {
  DATA_DIR,
  DEFAULT_SITE_CONFIG,
  DEFAULT_HOME_APPS,
  DEFAULT_SKILLS,
  createDefaultTelemetry,
  sanitizeSiteConfig,
  readSiteConfig,
  writeSiteConfig,
  resetSiteConfig,
  readTelemetry,
  writeTelemetry,
};
