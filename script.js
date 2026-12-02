// =========================================================
// Storage Keys & Configuration
// =========================================================
const USERS_KEY = "pro_cv_users_v1";
const SESSION_KEY = "pro_cv_session_v1";
const DATA_PREFIX = "pro_cv_data_v1_";
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const VALID_TEMPLATES = ["classic", "sidebar", "minimal"];

// Unified config so Experience, Projects, and Education share one code path
const SECTION_CONFIG = {
  experience: {
    listId: "experienceList",
    previewSectionId: "previewExperienceSection",
    previewListId: "previewExperience",
    label: "Experience",
    fields: [
      { key: "title", label: "Job Title", placeholder: "e.g. Frontend Developer" },
      { key: "subtitle", label: "Company", placeholder: "e.g. PixelCraft Studio" },
      { key: "date", label: "Duration", placeholder: "e.g. 2024 - Present" },
      {
        key: "description",
        label: "Responsibilities / Achievements",
        type: "textarea",
        placeholder: "Built responsive UI components and improved page load speed...",
      },
    ],
  },
  projects: {
    listId: "projectsList",
    previewSectionId: "previewProjectsSection",
    previewListId: "previewProjects",
    label: "Project",
    fields: [
      { key: "title", label: "Project Name", placeholder: "e.g. Pro CV Studio" },
      { key: "subtitle", label: "Tech Stack / Link", placeholder: "e.g. HTML, CSS, JavaScript" },
      { key: "date", label: "Year", placeholder: "e.g. 2026" },
      {
        key: "description",
        label: "Description",
        type: "textarea",
        placeholder: "Interactive split-screen resume maker with instant PDF export...",
      },
    ],
  },
  education: {
    listId: "educationList",
    previewSectionId: "previewEducationSection",
    previewListId: "previewEducation",
    label: "Education",
    fields: [
      { key: "title", label: "Degree / Certificate", placeholder: "e.g. BS Computer Science" },
      { key: "subtitle", label: "School / University", placeholder: "e.g. University of the Punjab" },
      { key: "date", label: "Year", placeholder: "e.g. 2021 - 2025" },
      {
        key: "description",
        label: "Details (Optional)",
        type: "textarea",
        placeholder: "CGPA 3.7/4.0, Web Development Society Member",
      },
    ],
  },
};

let authMode = "signup";
let currentUser = null;
let state = createEmptyState();
let saveStatusTimer = null;

// =========================================================
// Default & Sample CV State
// =========================================================
function createEmptyState(user = null) {
  return {
    template: "classic",
    accent: "#d97706",
    fullName: user?.name || "",
    jobTitle: "",
    email: user?.email || "",
    phone: "",
    location: "",
    website: "",
    summary: "",
    skills: "",
    photo: "",
    experience: [],
    projects: [],
    education: [],
  };
}

function createSampleState() {
  return {
    template: state.template || "classic",
    accent: state.accent || "#d97706",
    fullName: currentUser?.name || "Muhammad Rashid",
    jobTitle: "Frontend Web Developer",
    email: currentUser?.email || "muhammadrashidkhan2260@gmail.com",
    phone: "+92 300 1234567",
    location: "Pakistan",
    website: "github.com/muhammadrashid",
    summary:
      "Passionate Frontend Web Developer focused on building modern, responsive, and user-friendly web applications using HTML, CSS, and JavaScript. Strong eye for clean UI design and mobile-first experiences.",
    skills: "HTML5, CSS3, JavaScript (ES6+), Responsive Design, UI/UX Polish, Git & GitHub",
    photo: "",
    experience: [
      {
        title: "Frontend Web Developer",
        subtitle: "Freelance & Personal Projects",
        date: "2025 - Present",
        description:
          "Designed and developed responsive web tools and interactive landing pages.\nFocused on mobile-first layouts, clean typography, and fast performance.",
      },
    ],
    projects: [
      {
        title: "Pro CV Studio — Live Resume Builder",
        subtitle: "HTML, CSS, Vanilla JavaScript",
        date: "2026",
        description:
          "Built a mobile-friendly resume maker with user accounts, 3 CV templates, real-time preview, and print-ready PDF export.",
      },
    ],
    education: [
      {
        title: "Web Development & Modern Frontend",
        subtitle: "Self-Taught & Project-Based Learning",
        date: "2024 - 2026",
        description: "Core focus: Semantic HTML, Modern CSS Grid/Flexbox, and Vanilla JavaScript.",
      },
    ],
  };
}

// =========================================================
// Safe Storage & Auth Helpers
// =========================================================
function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

async function hashPassword(password) {
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(password);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Deterministic fallback when opened via file:// where crypto.subtle may be unavailable
  let hash = 2166136261;
  for (let i = 0; i < password.length; i += 1) {
    hash ^= password.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fb_${(hash >>> 0).toString(16)}`;
}

function loadUserCVState(user) {
  const saved = readJSON(DATA_PREFIX + user.email, null);
  if (!saved) {
    const initial = createEmptyState(user);
    writeJSON(DATA_PREFIX + user.email, initial);
    return initial;
  }
  return { ...createEmptyState(user), ...saved };
}

function saveState() {
  if (!currentUser) return;
  writeJSON(DATA_PREFIX + currentUser.email, state);
  const statusEl = document.getElementById("saveStatus");
  if (statusEl) {
    statusEl.textContent = "Saving...";
    clearTimeout(saveStatusTimer);
    saveStatusTimer = setTimeout(() => {
      statusEl.textContent = "Auto-saved";
    }, 400);
  }
}

// =========================================================
// Auth UI & Logic (Sign Up / Log In / Logout)
// =========================================================
function showAuthMessage(text, type = "error") {
  const box = document.getElementById("authMessage");
  if (!text) {
    box.hidden = true;
    box.textContent = "";
    box.className = "auth-message";
    return;
  }
  box.textContent = text;
  box.className = `auth-message ${type}`;
  box.hidden = false;
}

function setAuthMode(mode) {
  authMode = mode === "login" ? "login" : "signup";
  const isSignup = authMode === "signup";

  document.querySelectorAll(".auth-tab").forEach((tab) => {
    const active = tab.dataset.authMode === authMode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  document.getElementById("authNameField").hidden = !isSignup;
  document.getElementById("authTitle").textContent = isSignup
    ? "Create your free account"
    : "Welcome back";
  document.getElementById("authSubtitle").textContent = isSignup
    ? "First time here? Sign up so your CV data saves automatically."
    : "Log in with your email and password to open your saved CV.";
  document.getElementById("authSubmitBtn").textContent = isSignup
    ? "Create Account & Start"
    : "Log In to CV Studio";
  document.getElementById("authSwitchText").textContent = isSignup
    ? "Already have an account?"
    : "New here?";
  document.getElementById("authSwitchBtn").textContent = isSignup ? "Log In" : "Sign Up";
  document.getElementById("authPassword").setAttribute(
    "autocomplete",
    isSignup ? "new-password" : "current-password"
  );

  showAuthMessage("");
}

function enterApp(user) {
  currentUser = user;
  writeJSON(SESSION_KEY, user);
  state = loadUserCVState(user);

  document.getElementById("userDisplayName").textContent = user.name;
  document.getElementById("userAvatar").textContent = (user.name || "U").trim().charAt(0).toUpperCase();

  document.getElementById("authView").hidden = true;
  document.getElementById("appView").hidden = false;

  setMobileView("editor");
  initUI();
}

function logout() {
  currentUser = null;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
  document.getElementById("authForm").reset();
  setAuthMode("login");
  document.getElementById("appView").hidden = true;
  document.getElementById("authView").hidden = false;
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  showAuthMessage("");

  const name = document.getElementById("authName").value.trim();
  const email = normalizeEmail(document.getElementById("authEmail").value);
  const password = document.getElementById("authPassword").value;

  if (!email || !email.includes("@") || !email.includes(".")) {
    showAuthMessage("Please enter a valid email address.");
    return;
  }
  if (password.length < 6) {
    showAuthMessage("Password must be at least 6 characters long.");
    return;
  }

  const users = readJSON(USERS_KEY, []);
  const passwordHash = await hashPassword(password);

  if (authMode === "signup") {
    if (!name) {
      showAuthMessage("Please enter your full name.");
      return;
    }
    if (users.some((u) => u.email === email)) {
      showAuthMessage("An account with this email already exists. Please Log In instead.");
      return;
    }

    const newUser = { name, email, passwordHash, createdAt: Date.now() };
    users.push(newUser);
    writeJSON(USERS_KEY, users);
    enterApp({ name, email });
    return;
  }

  const matched = users.find((u) => u.email === email && u.passwordHash === passwordHash);
  if (!matched) {
    showAuthMessage("Invalid email or password. Please check and try again.");
    return;
  }

  enterApp({ name: matched.name, email: matched.email });
}

// =========================================================
// Theme, Template, Mobile View & Form Sync
// =========================================================
function applyAccent(color) {
  state.accent = color;
  document.documentElement.style.setProperty("--accent", color);
  document.querySelectorAll(".swatch").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.color === color);
  });
}

function applyTemplate(templateName) {
  const safeTemplate = VALID_TEMPLATES.includes(templateName) ? templateName : "classic";
  state.template = safeTemplate;

  const sheet = document.getElementById("resumeSheet");
  sheet.className = `resume-sheet tpl-${safeTemplate}`;

  document.querySelectorAll("[data-template]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.template === safeTemplate);
  });
}

function setMobileView(view) {
  const workspace = document.querySelector(".workspace");
  if (workspace) {
    workspace.dataset.activeView = view;
  }
  document.querySelectorAll(".mobile-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.view === view);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function syncStaticInputs() {
  document.querySelectorAll("[data-field]").forEach((input) => {
    input.value = state[input.dataset.field] || "";
  });
}

// =========================================================
// Dynamic Editor Rendering (Experience / Projects / Education)
// =========================================================
function createFieldControl(sectionKey, index, fieldDef, value) {
  const wrapper = document.createElement("label");
  wrapper.className = "field";

  const labelSpan = document.createElement("span");
  labelSpan.textContent = fieldDef.label;

  const input =
    fieldDef.type === "textarea"
      ? document.createElement("textarea")
      : document.createElement("input");

  if (fieldDef.type === "textarea") {
    input.rows = 2;
  } else {
    input.type = "text";
  }

  input.placeholder = fieldDef.placeholder;
  input.value = value || "";

  input.addEventListener("input", (event) => {
    state[sectionKey][index][fieldDef.key] = event.target.value;
    saveState();
    renderPreview();
  });

  wrapper.append(labelSpan, input);
  return wrapper;
}

function renderEditorSection(sectionKey) {
  const config = SECTION_CONFIG[sectionKey];
  const container = document.getElementById(config.listId);
  container.innerHTML = "";

  state[sectionKey].forEach((item, index) => {
    const box = document.createElement("div");
    box.className = "dynamic-item";

    const topBar = document.createElement("div");
    topBar.className = "dynamic-item-top";

    const title = document.createElement("span");
    title.className = "dynamic-item-label";
    title.textContent = `${config.label} #${index + 1}`;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-danger-link";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      state[sectionKey].splice(index, 1);
      saveState();
      renderEditorSection(sectionKey);
      renderPreview();
    });

    topBar.append(title, removeBtn);
    box.appendChild(topBar);

    config.fields.forEach((fieldDef) => {
      box.appendChild(createFieldControl(sectionKey, index, fieldDef, item[fieldDef.key]));
    });

    container.appendChild(box);
  });
}

function renderAllEditorSections() {
  Object.keys(SECTION_CONFIG).forEach(renderEditorSection);
}

// =========================================================
// Live Resume Preview Rendering
// =========================================================
function renderPreviewEntries(sectionKey) {
  const config = SECTION_CONFIG[sectionKey];
  const sectionEl = document.getElementById(config.previewSectionId);
  const listEl = document.getElementById(config.previewListId);
  listEl.innerHTML = "";

  const nonEmptyItems = state[sectionKey].filter(
    (item) => item.title || item.subtitle || item.date || item.description
  );

  sectionEl.hidden = nonEmptyItems.length === 0;

  nonEmptyItems.forEach((item) => {
    const entry = document.createElement("div");
    entry.className = "cv-entry";

    const head = document.createElement("div");
    head.className = "cv-entry-head";

    const titleEl = document.createElement("h4");
    titleEl.className = "cv-entry-title";
    titleEl.textContent = item.title || "Untitled";

    const dateEl = document.createElement("span");
    dateEl.className = "cv-entry-date";
    dateEl.textContent = item.date || "";

    head.append(titleEl, dateEl);
    entry.appendChild(head);

    if (item.subtitle) {
      const subEl = document.createElement("p");
      subEl.className = "cv-entry-sub";
      subEl.textContent = item.subtitle;
      entry.appendChild(subEl);
    }

    if (item.description) {
      const descEl = document.createElement("p");
      descEl.className = "cv-text";
      descEl.textContent = item.description;
      entry.appendChild(descEl);
    }

    listEl.appendChild(entry);
  });

  return nonEmptyItems.length > 0;
}

function renderSkillsTarget(listId, sectionId, skillsList) {
  const sectionEl = document.getElementById(sectionId);
  const listEl = document.getElementById(listId);
  listEl.innerHTML = "";
  sectionEl.hidden = skillsList.length === 0;

  skillsList.forEach((skill) => {
    const li = document.createElement("li");
    li.textContent = skill;
    listEl.appendChild(li);
  });
}

function renderPreview() {
  const displayName = state.fullName.trim() || "Your Name";
  const displayRole = state.jobTitle.trim() || "Your Job Title";

  document.getElementById("previewName").textContent = displayName;
  document.getElementById("previewTitle").textContent = displayRole;
  document.getElementById("previewMainName").textContent = displayName;
  document.getElementById("previewMainTitle").textContent = displayRole;

  const contactsEl = document.getElementById("previewContacts");
  const contactsWrap = document.getElementById("previewContactsWrap");
  contactsEl.innerHTML = "";
  const contactValues = [state.email, state.phone, state.location, state.website]
    .map((val) => val.trim())
    .filter(Boolean);

  contactsWrap.hidden = contactValues.length === 0;
  contactValues.forEach((val) => {
    const span = document.createElement("span");
    span.textContent = val;
    contactsEl.appendChild(span);
  });

  const photoEl = document.getElementById("previewPhoto");
  const removePhotoBtn = document.getElementById("removePhotoBtn");
  if (state.photo) {
    photoEl.src = state.photo;
    photoEl.hidden = false;
    removePhotoBtn.hidden = false;
  } else {
    photoEl.removeAttribute("src");
    photoEl.hidden = true;
    removePhotoBtn.hidden = true;
  }

  const summaryText = state.summary.trim();
  document.getElementById("previewSummarySection").hidden = !summaryText;
  document.getElementById("previewSummary").textContent = summaryText;

  const hasDynamicContent = Object.keys(SECTION_CONFIG)
    .map(renderPreviewEntries)
    .some(Boolean);

  const skillsList = state.skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  renderSkillsTarget("previewSkills", "previewSkillsSection", skillsList);
  renderSkillsTarget("previewSkillsAside", "previewSkillsAsideSection", skillsList);

  const hasAnyContent = Boolean(
    state.fullName.trim() ||
      state.jobTitle.trim() ||
      contactValues.length ||
      summaryText ||
      skillsList.length ||
      state.photo ||
      hasDynamicContent
  );
  document.getElementById("emptyHint").hidden = hasAnyContent;
}

// =========================================================
// Shared Actions
// =========================================================
function loadSampleData(switchToPreviewOnMobile = false) {
  state = createSampleState();
  saveState();
  initUI();
  if (switchToPreviewOnMobile) {
    setMobileView("preview");
  }
}

function exportPDF() {
  const originalTitle = document.title;
  const cleanName = state.fullName.trim();
  document.title = cleanName ? `${cleanName} - Resume` : "My Resume";
  window.print();
  document.title = originalTitle;
}

// =========================================================
// Event Wiring & Startup
// =========================================================
function bindEvents() {
  // Auth events
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode));
  });

  document.getElementById("authSwitchBtn").addEventListener("click", () => {
    setAuthMode(authMode === "signup" ? "login" : "signup");
  });

  document.getElementById("togglePasswordBtn").addEventListener("click", (event) => {
    const pwInput = document.getElementById("authPassword");
    const isHidden = pwInput.type === "password";
    pwInput.type = isHidden ? "text" : "password";
    event.target.textContent = isHidden ? "Hide" : "Show";
  });

  document.getElementById("authForm").addEventListener("submit", handleAuthSubmit);
  document.getElementById("logoutBtn").addEventListener("click", logout);

  // Builder events
  document.querySelectorAll("[data-field]").forEach((input) => {
    input.addEventListener("input", (event) => {
      state[event.target.dataset.field] = event.target.value;
      saveState();
      renderPreview();
    });
  });

  document.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.add;
      state[key].push({ title: "", subtitle: "", date: "", description: "" });
      saveState();
      renderEditorSection(key);
      renderPreview();
    });
  });

  document.querySelectorAll(".swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyAccent(btn.dataset.color);
      saveState();
    });
  });

  document.querySelectorAll("[data-template]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTemplate(btn.dataset.template);
      saveState();
    });
  });

  document.querySelectorAll(".mobile-tab").forEach((tab) => {
    tab.addEventListener("click", () => setMobileView(tab.dataset.view));
  });

  document.getElementById("photoInput").addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) {
      alert("Please choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      state.photo = reader.result;
      saveState();
      renderPreview();
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("removePhotoBtn").addEventListener("click", () => {
    state.photo = "";
    document.getElementById("photoInput").value = "";
    saveState();
    renderPreview();
  });

  document.getElementById("sampleBtn").addEventListener("click", () => loadSampleData(false));
  document.getElementById("mobileSampleBtn").addEventListener("click", () => loadSampleData(true));

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (!confirm("Clear all resume fields?")) return;
    state = createEmptyState(currentUser);
    saveState();
    initUI();
  });

  document.getElementById("downloadBtn").addEventListener("click", exportPDF);
  document.getElementById("mobileDownloadBtn").addEventListener("click", exportPDF);
}

function initUI() {
  applyTemplate(state.template);
  applyAccent(state.accent);
  syncStaticInputs();
  renderAllEditorSections();
  renderPreview();
}

function bootstrap() {
  bindEvents();
  const savedSession = readJSON(SESSION_KEY, null);
  const users = readJSON(USERS_KEY, []);

  if (savedSession && savedSession.email && users.some((u) => u.email === savedSession.email)) {
    enterApp(savedSession);
    return;
  }

  // First-time visitor sees Sign Up; returning device with existing account sees Log In
  setAuthMode(users.length > 0 ? "login" : "signup");
  document.getElementById("authView").hidden = false;
  document.getElementById("appView").hidden = true;
}

bootstrap();
