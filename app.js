/**
 * Job Notification Tracker — Router & Job Logic
 */

const STORAGE_KEY = "jnt_saved_jobs";

const routes = {
  "/": "landing",
  "/dashboard": "dashboard",
  "/saved": "saved",
  "/digest": "digest",
  "/settings": "settings",
  "/proof": "proof",
};

const navPathMap = {
  "/": null,
  "/dashboard": "/dashboard",
  "/saved": "/saved",
  "/digest": "/digest",
  "/settings": "/settings",
  "/proof": "/proof",
};

function getPath() {
  const hash = window.location.hash.slice(1) || "/";
  return hash.startsWith("/") ? hash : "/" + hash;
}

function getSavedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveJob(id) {
  const ids = getSavedIds();
  if (!ids.includes(id)) ids.push(id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function unsaveJob(id) {
  const ids = getSavedIds().filter((i) => i !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function isSaved(id) {
  return getSavedIds().includes(id);
}

function filterAndSortJobs(jobs, filters) {
  let result = [...jobs];
  const f = filters || {};

  if (f.keyword) {
    const k = filters.keyword.toLowerCase();
    result = result.filter(
      (j) =>
        j.title.toLowerCase().includes(k) ||
        j.company.toLowerCase().includes(k)
    );
  }
  if (f.location) {
    result = result.filter((j) => j.location === f.location);
  }
  if (f.mode) {
    result = result.filter((j) => j.mode === f.mode);
  }
  if (f.experience) {
    result = result.filter((j) => j.experience === f.experience);
  }
  if (f.source) {
    result = result.filter((j) => j.source === f.source);
  }

  if (f.sort === "latest") {
    result.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
  } else if (f.sort === "oldest") {
    result.sort((a, b) => b.postedDaysAgo - a.postedDaysAgo);
  } else if (f.sort === "company") {
    result.sort((a, b) => a.company.localeCompare(b.company));
  }

  return result;
}

function getUniqueValues(jobs, field) {
  const set = new Set(jobs.map((j) => j[field]).filter(Boolean));
  return [...set].sort();
}

function postedLabel(days) {
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function setActiveLink(path) {
  const links = document.querySelectorAll(".jnt-nav__link");
  const activePath = navPathMap[path];

  links.forEach((link) => {
    const href = link.getAttribute("href") || "";
    const linkPath = href.replace("#", "") || "/";
    link.classList.toggle("is-active", activePath && linkPath === activePath);
  });
}

function openModal(job) {
  const overlay = document.getElementById("jnt-modal-overlay");
  const content = document.getElementById("jnt-modal-content");
  if (!overlay || !content) return;

  content.innerHTML = `
    <div class="jnt-modal">
      <div class="jnt-modal__header">
        <h2 class="jnt-modal__title">${escapeHtml(job.title)}</h2>
        <p class="jnt-modal__company">${escapeHtml(job.company)}</p>
      </div>
      <div class="jnt-modal__body">
        <h4 class="jnt-modal__label">Description</h4>
        <p class="jnt-modal__desc">${escapeHtml(job.description)}</p>
        <h4 class="jnt-modal__label">Skills</h4>
        <p class="jnt-modal__skills">${job.skills.map((s) => escapeHtml(s)).join(", ")}</p>
      </div>
      <div class="jnt-modal__footer">
        <a href="${escapeAttr(job.applyUrl)}" target="_blank" rel="noopener" class="kn-btn kn-btn--primary">Apply</a>
        <button type="button" class="kn-btn kn-btn--secondary jnt-modal__close">Close</button>
      </div>
    </div>
  `;

  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  const closeBtn = content.querySelector(".jnt-modal__close");
  closeBtn?.addEventListener("click", closeModal);
}

function closeModal() {
  const overlay = document.getElementById("jnt-modal-overlay");
  if (overlay) {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
}

function escapeHtml(s) {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function escapeAttr(s) {
  if (s == null) return "";
  return String(s).replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderJobCard(job, options = {}) {
  const saved = isSaved(job.id);
  return `
    <div class="jnt-job-card" data-id="${job.id}">
      <div class="jnt-job-card__header">
        <h3 class="jnt-job-card__title">${escapeHtml(job.title)}</h3>
        <span class="jnt-job-card__source jnt-badge jnt-badge--${job.source.toLowerCase()}">${escapeHtml(job.source)}</span>
      </div>
      <p class="jnt-job-card__company">${escapeHtml(job.company)}</p>
      <p class="jnt-job-card__meta">${escapeHtml(job.location)} · ${escapeHtml(job.mode)} · ${escapeHtml(job.experience)}</p>
      <p class="jnt-job-card__salary">${escapeHtml(job.salaryRange)}</p>
      <p class="jnt-job-card__posted">${postedLabel(job.postedDaysAgo)}</p>
      <div class="jnt-job-card__actions">
        <button type="button" class="kn-btn kn-btn--secondary jnt-job-view">View</button>
        <button type="button" class="kn-btn kn-btn--ghost jnt-job-save" data-saved="${saved}">${saved ? "Saved" : "Save"}</button>
        <a href="${escapeAttr(job.applyUrl)}" target="_blank" rel="noopener" class="kn-btn kn-btn--primary">Apply</a>
      </div>
    </div>
  `;
}

function renderFilterBar(jobs, filters) {
  const locations = getUniqueValues(jobs, "location");
  const modes = getUniqueValues(jobs, "mode");
  const experiences = getUniqueValues(jobs, "experience");
  const sources = getUniqueValues(jobs, "source");
  const f = filters || {};

  return `
    <div class="jnt-filter-bar">
      <input type="text" class="kn-input jnt-filter__search" placeholder="Search title or company" value="${escapeAttr(f.keyword || "")}">
      <select class="kn-input jnt-filter__select jnt-filter__location">
        <option value="">All locations</option>
        ${locations.map((l) => `<option value="${escapeAttr(l)}" ${f.location === l ? "selected" : ""}>${escapeHtml(l)}</option>`).join("")}
      </select>
      <select class="kn-input jnt-filter__select jnt-filter__mode">
        <option value="">All modes</option>
        ${modes.map((m) => `<option value="${escapeAttr(m)}" ${f.mode === m ? "selected" : ""}>${escapeHtml(m)}</option>`).join("")}
      </select>
      <select class="kn-input jnt-filter__select jnt-filter__experience">
        <option value="">All experience</option>
        ${experiences.map((e) => `<option value="${escapeAttr(e)}" ${f.experience === e ? "selected" : ""}>${escapeHtml(e)}</option>`).join("")}
      </select>
      <select class="kn-input jnt-filter__select jnt-filter__source">
        <option value="">All sources</option>
        ${sources.map((s) => `<option value="${escapeAttr(s)}" ${f.source === s ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}
      </select>
      <select class="kn-input jnt-filter__select jnt-filter__sort">
        <option value="latest" ${(f.sort || "latest") === "latest" ? "selected" : ""}>Latest</option>
        <option value="oldest" ${f.sort === "oldest" ? "selected" : ""}>Oldest</option>
        <option value="company" ${f.sort === "company" ? "selected" : ""}>Company</option>
      </select>
    </div>
  `;
}

function bindJobCardEvents(outlet, jobs) {
  outlet.querySelectorAll(".jnt-job-view").forEach((btn) => {
    const card = btn.closest(".jnt-job-card");
    if (!card) return;
    const id = parseInt(card.dataset.id, 10);
    const job = jobs.find((j) => j.id === id);
    if (job) btn.addEventListener("click", () => openModal(job));
  });

  outlet.querySelectorAll(".jnt-job-save").forEach((btn) => {
    const card = btn.closest(".jnt-job-card");
    if (!card) return;
    const id = parseInt(card.dataset.id, 10);
    btn.addEventListener("click", () => {
      if (isSaved(id)) {
        unsaveJob(id);
      } else {
        saveJob(id);
      }
      handleRoute();
    });
  });
}

function bindFilterEvents(outlet, onApply) {
  const search = outlet.querySelector(".jnt-filter__search");
  const location = outlet.querySelector(".jnt-filter__location");
  const mode = outlet.querySelector(".jnt-filter__mode");
  const experience = outlet.querySelector(".jnt-filter__experience");
  const source = outlet.querySelector(".jnt-filter__source");
  const sort = outlet.querySelector(".jnt-filter__sort");

  const apply = () => {
    onApply({
      keyword: search?.value?.trim() || "",
      location: location?.value || "",
      mode: mode?.value || "",
      experience: experience?.value || "",
      source: source?.value || "",
      sort: sort?.value || "latest",
    });
  };

  search?.addEventListener("input", debounce(apply, 300));
  location?.addEventListener("change", apply);
  mode?.addEventListener("change", apply);
  experience?.addEventListener("change", apply);
  source?.addEventListener("change", apply);
  sort?.addEventListener("change", apply);
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function renderLanding() {
  return `
    <section class="jnt-landing">
      <h1 class="jnt-landing__headline">Stop Missing The Right Jobs.</h1>
      <p class="jnt-landing__subtext">Precision-matched job discovery delivered daily at 9AM.</p>
      <a href="#/settings" class="kn-btn kn-btn--primary jnt-landing__cta">Start Tracking</a>
    </section>
  `;
}

function renderSettings() {
  return `
    <div class="jnt-page">
      <h1 class="jnt-page__title">Settings</h1>
      <p class="jnt-page__subtext" style="margin-bottom: var(--space-4);">Configure your job preferences.</p>
      <form class="jnt-settings" novalidate>
        <div class="jnt-settings__field">
          <label class="jnt-settings__label" for="role-keywords">Role keywords</label>
          <input type="text" id="role-keywords" class="kn-input" placeholder="e.g. Product Manager, UX Designer">
        </div>
        <div class="jnt-settings__field">
          <label class="jnt-settings__label" for="locations">Preferred locations</label>
          <input type="text" id="locations" class="kn-input" placeholder="e.g. San Francisco, New York, Remote">
        </div>
        <div class="jnt-settings__field">
          <label class="jnt-settings__label" for="mode">Mode</label>
          <select id="mode" class="kn-input">
            <option value="">Select</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>
        </div>
        <div class="jnt-settings__field">
          <label class="jnt-settings__label" for="experience">Experience level</label>
          <select id="experience" class="kn-input">
            <option value="">Select</option>
            <option value="entry">Entry</option>
            <option value="mid">Mid</option>
            <option value="senior">Senior</option>
            <option value="lead">Lead</option>
          </select>
        </div>
      </form>
    </div>
  `;
}

let dashboardFilters = { sort: "latest" };

function renderDashboard() {
  const jobs = window.JOBS_DATA || [];
  const filtered = filterAndSortJobs(jobs, dashboardFilters);

  const filterHtml = renderFilterBar(jobs, dashboardFilters);

  const cardsHtml =
    filtered.length > 0
      ? filtered.map((j) => renderJobCard(j)).join("")
      : `
    <div class="jnt-empty-state">
      <h3 class="jnt-empty-state__title">No jobs match your filters.</h3>
      <p class="jnt-empty-state__text">Try adjusting your search or filter criteria.</p>
    </div>
  `;

  return `
    <div class="jnt-page">
      <h1 class="jnt-page__title">Dashboard</h1>
      ${filterHtml}
      <div class="jnt-job-grid">${cardsHtml}</div>
    </div>
  `;
}

function renderSaved() {
  const jobs = window.JOBS_DATA || [];
  const savedIds = getSavedIds();
  const savedJobs = jobs.filter((j) => savedIds.includes(j.id));

  if (savedJobs.length === 0) {
    return `
    <div class="jnt-page">
      <h1 class="jnt-page__title">Saved</h1>
      <div class="jnt-empty-state">
        <h3 class="jnt-empty-state__title">No saved jobs.</h3>
        <p class="jnt-empty-state__text">Jobs you save will appear here.</p>
      </div>
    </div>
  `;
  }

  const cardsHtml = savedJobs.map((j) => renderJobCard(j)).join("");
  return `
    <div class="jnt-page">
      <h1 class="jnt-page__title">Saved</h1>
      <div class="jnt-job-grid">${cardsHtml}</div>
    </div>
  `;
}

function renderDigest() {
  return `
    <div class="jnt-page">
      <h1 class="jnt-page__title">Digest</h1>
      <div class="jnt-empty-state">
        <h3 class="jnt-empty-state__title">No digest yet.</h3>
        <p class="jnt-empty-state__text">Your daily digest will be delivered here at 9AM.</p>
      </div>
    </div>
  `;
}

function renderProof() {
  return `
    <div class="jnt-page">
      <h1 class="jnt-page__title">Proof</h1>
      <p class="jnt-page__subtext" style="margin-bottom: var(--space-4);">Placeholder for artifact collection.</p>
      <div class="jnt-proof-placeholder">
        <p class="jnt-proof-placeholder__text">Artifact collection will be built in the next step.</p>
      </div>
    </div>
  `;
}

const pageRenderers = {
  landing: renderLanding,
  dashboard: renderDashboard,
  saved: renderSaved,
  digest: renderDigest,
  settings: renderSettings,
  proof: renderProof,
};

function renderPage(path) {
  const page = routes[path] || "landing";
  const render = pageRenderers[page] || pageRenderers.landing;
  const outlet = document.getElementById("jnt-outlet");
  outlet.innerHTML = render();

  if (page === "dashboard") {
    const jobs = window.JOBS_DATA || [];
    const filtered = filterAndSortJobs(jobs, dashboardFilters);
    bindFilterEvents(outlet, (f) => {
      dashboardFilters = f;
      handleRoute();
    });
    bindJobCardEvents(outlet, filtered);
  } else if (page === "saved") {
    const jobs = window.JOBS_DATA || [];
    const savedIds = getSavedIds();
    const savedJobs = jobs.filter((j) => savedIds.includes(j.id));
    bindJobCardEvents(outlet, savedJobs);
  }
}

function handleRoute() {
  const path = getPath();
  setActiveLink(path);
  renderPage(path);
}

function initRouter() {
  handleRoute();
  window.addEventListener("hashchange", handleRoute);

  document.querySelector(".jnt-nav__links")?.addEventListener("click", (e) => {
    if (e.target.matches(".jnt-nav__link")) {
      const mobileLinks = document.querySelector(".jnt-nav__links");
      if (mobileLinks?.classList.contains("is-open")) {
        mobileLinks.classList.remove("is-open");
        document.querySelector(".jnt-nav__toggle")?.setAttribute("aria-expanded", "false");
      }
    }
  });
}

function initHamburger() {
  const toggle = document.querySelector(".jnt-nav__toggle");
  const links = document.querySelector(".jnt-nav__links");

  toggle?.addEventListener("click", () => {
    const isOpen = links?.classList.toggle("is-open");
    toggle?.setAttribute("aria-expanded", isOpen);
  });
}

function initModal() {
  const overlay = document.getElementById("jnt-modal-overlay");
  overlay?.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initRouter();
  initHamburger();
  initModal();
});
