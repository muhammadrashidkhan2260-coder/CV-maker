// =========================================================
// Configuration & Default State
// =========================================================
const STORAGE_KEY = "live_cv_builder_state_v1";
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

// Unified config so Experience, Projects, and Education share the same code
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

function createEmptyState() {
  return {
    accent: "#d97706",
    fullName: "",
    jobTitle: "",
    email: "",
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
    accent: "#d97706",
    fullName: "Muhammad Rashid",
    jobTitle: "Frontend Web Developer",
    email: "muhammadrashidkhan2260@gmail.com",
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
          "Built a mobile-friendly split-screen resume maker with real-time preview, auto-save, custom themes, and print-ready PDF export.",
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

let state = loadState();
let saveStatusTimer = null;

// =========================================================
// Persistence Helpers (localStorage)
// =========================================================
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    return { ...createEmptyState(), ...parsed };
  } catch {
    return createEmptyState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const statusEl = document.getElementById("saveStatus");
    if (statusEl) {
      statusEl.textContent = "Saving...";
      clearTimeout(saveStatusTimer);
      saveStatusTimer = setTimeout(() => {
        statusEl.textContent = "Auto-saved";
      }, 400);
    }
  } catch {
    // Ignore storage quota errors
  }
}

// =========================================================
// Theme, Mobile View & Static Form Sync
// =========================================================
function applyAccent(color) {
  state.accent = color;
  document.documentElement.style.setProperty("--accent", color);
  document.querySelectorAll(".swatch").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.color === color);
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

function renderPreview() {
  document.getElementById("previewName").textContent = state.fullName.trim() || "Your Name";
  document.getElementById("previewTitle").textContent = state.jobTitle.trim() || "Your Job Title";

  const contactsEl = document.getElementById("previewContacts");
  contactsEl.innerHTML = "";
  const contactValues = [state.email, state.phone, state.location, state.website]
    .map((val) => val.trim())
    .filter(Boolean);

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
  const summarySection = document.getElementById("previewSummarySection");
  summarySection.hidden = !summaryText;
  document.getElementById("previewSummary").textContent = summaryText;

  const hasDynamicContent = Object.keys(SECTION_CONFIG)
    .map(renderPreviewEntries)
    .some(Boolean);

  const skillsList = state.skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const skillsSection = document.getElementById("previewSkillsSection");
  const skillsEl = document.getElementById("previewSkills");
  skillsEl.innerHTML = "";
  skillsSection.hidden = skillsList.length === 0;

  skillsList.forEach((skill) => {
    const li = document.createElement("li");
    li.textContent = skill;
    skillsEl.appendChild(li);
  });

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
// Shared Actions (Used by Desktop & Mobile Controls)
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
// Event Wiring
// =========================================================
function bindEvents() {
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

  document.querySelectorAll(".mobile-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      setMobileView(tab.dataset.view);
    });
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
    state = createEmptyState();
    saveState();
    initUI();
  });

  document.getElementById("downloadBtn").addEventListener("click", exportPDF);
  document.getElementById("mobileDownloadBtn").addEventListener("click", exportPDF);
}

function initUI() {
  applyAccent(state.accent);
  syncStaticInputs();
  renderAllEditorSections();
  renderPreview();
}

// Start the app
bindEvents();
initUI();
