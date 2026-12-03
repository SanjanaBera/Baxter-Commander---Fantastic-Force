const STORAGE_KEY = "ff1";
const API_BASE_URL = "http://localhost:5000";

const abilityMap = {
  air: { label: "Science", name: "Science", color: "var(--air)", key: "Science" },
  water: { label: "Defence", name: "Defence", color: "var(--water)", key: "Defence" },
  fire: { label: "Fire power", name: "Fire power", color: "var(--fire)", key: "Fire power" },
  earth: { label: "Raw strength", name: "Raw strength", color: "var(--earth)", key: "Raw strength" }
};

const elementInfo = {
  air: { label: "Science", color: "var(--air)" },
  water: { label: "Defence", color: "var(--water)" },
  fire: { label: "Fire power", color: "var(--fire)" },
  earth: { label: "Raw strength", color: "var(--earth)" }
};

const elementKeys = ["air", "water", "fire", "earth"];
const statusLabels = { available: "Available", on_mission: "On Mission", resting: "Resting" };

function day(n) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + n);
  return date.toISOString().slice(0, 10);
}

function seedState() {
  return {
    view: "hub",
    selectedHero: null,
    calm: false,
    heroes: [
      { id: "reed", name: "Mr. Fantastic", element: "air", abilities: { air: 95, water: 45, fire: 20, earth: 35 }, status: "available", done: 1 },
      { id: "sue", name: "Invisible Woman", element: "water", abilities: { air: 60, water: 95, fire: 15, earth: 30 }, status: "available", done: 1 },
      { id: "johnny", name: "Human Torch", element: "fire", abilities: { air: 35, water: 20, fire: 95, earth: 50 }, status: "on_mission", done: 3 },
      { id: "ben", name: "The Thing", element: "earth", abilities: { air: 30, water: 55, fire: 10, earth: 95 }, status: "on_mission", done: 1 }
    ],
    missions: [
      { id: "m1", title: "Seal the Negative Zone rift", description: "A portal under Midtown is widening. It needs sealing before dawn.", required: ["air", "water"], priority: "High", due: day(5), status: "pending", heroes: [] },
      { id: "m2", title: "Rescue crew from burning refinery", description: "Fourteen workers are trapped on the east platform.", required: ["fire", "water"], priority: "High", due: day(2), status: "pending", heroes: [] },
      { id: "m3", title: "Clear the collapsed Holland Tunnel", description: "Heavy debris is blocking both lanes with vehicles inside.", required: ["earth", "air"], priority: "Medium", due: day(8), status: "pending", heroes: [] },
      { id: "m4", title: "Stop the Doombot convoy", description: "Three armoured trucks are heading north on the interstate.", required: ["earth", "fire"], priority: "High", due: day(1), status: "ongoing", heroes: ["johnny", "ben"] },
      { id: "m5", title: "Decode the Skrull signal", description: "An unknown transmission was picked up over Baxter Building.", required: ["air"], priority: "Low", due: day(-6), status: "completed", heroes: ["reed"] },
      { id: "m6", title: "Shield the Chelsea evacuation", description: "A pier fire forced a district evacuation.", required: ["water"], priority: "Medium", due: day(-8), status: "completed", heroes: ["sue"] }
    ],
    emergencyAlerts: [],
    notifications: []
  };
}

let state = loadState();
let authToken = null;
const app = document.getElementById("app");
const dialog = document.getElementById("appDialog");
const dialogContent = document.getElementById("dialogContent");

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed.emergencyAlerts)) {
        parsed.emergencyAlerts = [];
      }

      if (!Array.isArray(parsed.notifications)) {
        parsed.notifications = [];
      }

      return parsed;
    }
  } catch (_) { }

  return seedState();
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function cssVariableForElement(element) {
  return elementInfo[element]?.color || "var(--ink)";
}

function stripFor(required) {
  if (!required.length) return "var(--line)";
  if (required.length === 1) return elementInfo[required[0]].color;
  const stops = required.map((element, index) => {
    const start = index * (100 / required.length);
    const end = (index + 1) * (100 / required.length);
    return `${elementInfo[element].color} ${start}% ${end}%`;
  });
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

function formatDate(iso) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function todayIso() { return day(0); }
function dayOffset(iso) {
  const start = new Date(`${todayIso()}T12:00:00`);
  const end = new Date(`${iso}T12:00:00`);
  return Math.round((end - start) / 86400000);
}

/* =====================================
   BAXTER EMERGENCY PROTOCOL
===================================== */

// Automatically detect hero fatigue
function syncFatigueAlerts() {

  if (!Array.isArray(state.emergencyAlerts)) {
    state.emergencyAlerts = [];
  }

  state.heroes.forEach(hero => {

    const existing = state.emergencyAlerts.find(alert =>
      alert.heroId === hero.id &&
      alert.type === "HERO FATIGUE"
    );

    if (hero.done >= 3 && !existing) {

      state.emergencyAlerts.push({
        id: `alert-${Date.now()}-${hero.id}`,
        type: "HERO FATIGUE",
        heroId: hero.id,
        heroName: hero.name,
        message: `${hero.name} has reached critical workload levels. Immediate rest is recommended.`,
        severity: "CRITICAL",
        status: "active",
        createdAt: new Date().toLocaleString()
      });

    }

    if (hero.done < 3 && existing && existing.status !== "resolved") {
      existing.status = "resolved";
    }

  });

  saveState();
}


// Count active emergencies
function getActiveAlerts() {
  return state.emergencyAlerts.filter(
    alert => alert.status !== "resolved"
  );
}


// Open emergency centre
function openEmergencyCenter() {

  const alerts = getActiveAlerts();

  dialogContent.innerHTML = `
    <div class="emergency-modal">

      <div class="emergency-modal-heading">
        <span>⚠ BAXTER EMERGENCY PROTOCOL</span>
        <button class="icon-button" data-close>×</button>
      </div>

      <div class="emergency-summary">
        <strong>${alerts.length}</strong>
        <span>ACTIVE EMERGENCY ALERTS</span>
      </div>

      <div class="emergency-alert-list">

        ${alerts.length ? alerts.map(alert => `
          <div class="emergency-alert-card">

            <div class="emergency-alert-top">
              <span class="emergency-severity">${escapeHtml(alert.severity)}</span>
              <span>${escapeHtml(alert.status.toUpperCase())}</span>
            </div>

            <h3>${escapeHtml(alert.type)}</h3>

            <p>${escapeHtml(alert.message)}</p>

            <small>${escapeHtml(alert.createdAt)}</small>

            <div class="emergency-actions">

              ${alert.status === "active" ? `
                <button class="acknowledge-alert" data-acknowledge="${alert.id}">
                  ACKNOWLEDGE
                </button>
              ` : ""}

              <button class="resolve-alert" data-resolve="${alert.id}">
                RESOLVE
              </button>

            </div>

          </div>
        `).join("") : `
          <div class="no-emergencies">
            <span>✓</span>
            <h3>ALL SYSTEMS STABLE</h3>
            <p>No active emergency alerts detected.</p>
          </div>
        `}

      </div>

      <button class="trigger-emergency" id="triggerEmergency">
        + TRIGGER MANUAL EMERGENCY
      </button>

    </div>
  `;

  dialog.showModal();

  dialogContent.querySelector("[data-close]")
    .addEventListener("click", () => dialog.close());

  dialogContent.querySelector("#triggerEmergency")
    .addEventListener("click", openManualEmergency);

  dialogContent.querySelectorAll("[data-acknowledge]").forEach(button => {
    button.addEventListener("click", () => {

      const alert = state.emergencyAlerts.find(
        item => item.id === button.dataset.acknowledge
      );

      if (alert) alert.status = "acknowledged";

      saveState();
      openEmergencyCenter();

    });
  });

  dialogContent.querySelectorAll("[data-resolve]").forEach(button => {
    button.addEventListener("click", () => {

      const alert = state.emergencyAlerts.find(
        item => item.id === button.dataset.resolve
      );

      if (alert) alert.status = "resolved";

      saveState();
      openEmergencyCenter();

    });
  });

}


// Manually create an emergency
function openManualEmergency() {

  dialogContent.innerHTML = `
    <div class="emergency-modal">

      <div class="emergency-modal-heading">
        <span>⚠ NEW EMERGENCY</span>
        <button class="icon-button" data-close>×</button>
      </div>

      <form id="emergencyForm">

        <label>EMERGENCY TYPE</label>

        <select name="type" required>
          <option value="GENERAL EMERGENCY">General Emergency</option>
          <option value="HERO INJURED">Hero Injured</option>
          <option value="CRITICAL MISSION">Critical Mission</option>
          <option value="SECURITY BREACH">Security Breach</option>
        </select>

        <label>DESCRIPTION</label>

        <textarea
          name="message"
          placeholder="Describe the emergency..."
          required
        ></textarea>

        <div class="emergency-actions">
          <button type="button" class="secondary-button" data-close>
            CANCEL
          </button>

          <button type="submit" class="trigger-emergency">
            ACTIVATE ALERT
          </button>
        </div>

      </form>

    </div>
  `;

  dialogContent.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => dialog.close());
  });

  dialogContent.querySelector("#emergencyForm")
    .addEventListener("submit", event => {

      event.preventDefault();

      const form = event.currentTarget;

      const type = form.elements.type.value;
      const message = form.elements.message.value.trim();

      if (!message) return;

      state.emergencyAlerts.push({
        id: `alert-${Date.now()}`,
        type,
        heroId: null,
        heroName: null,
        message,
        severity: "CRITICAL",
        status: "active",
        createdAt: new Date().toLocaleString()
      });

      saveState();

      openEmergencyCenter();

      showToast("Emergency protocol activated");

    });

}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function addNotification(title, message) {
  state.notifications.unshift({
    id: Date.now(),
    title,
    message,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })
  });

  saveState();
  updateNotificationCount();
}

function updateNotificationCount() {
  const badge = document.getElementById("notificationCount");

  if (badge) {
    badge.textContent = state.notifications.length;
    badge.hidden = state.notifications.length === 0;
  }
}

function openNotifications() {
  dialogContent.innerHTML = `
    <div class="dialog-head">
      <h2>🔔 Notifications</h2>
      <button class="icon-button" data-close>×</button>
    </div>

    <div class="notification-list">
      ${state.notifications.length
      ? state.notifications.map(item => `
          <div class="notification-item">
            <strong>${escapeHtml(item.title)}</strong>
            <p>${escapeHtml(item.message)}</p>
            <small>${escapeHtml(item.time)}</small>
          </div>
        `).join("")
      : `<p>No notifications yet.</p>`
    }
    </div>
  `;

  dialog.showModal();

  dialogContent.querySelector("[data-close]")
    .addEventListener("click", () => dialog.close());
}

function setView(view) {
  state.view = view;
  if (view !== "hub") state.selectedHero = null;
  saveState();
  document.querySelectorAll(".nav-pill[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  render();
}

function render() {
  if (!authToken) return;

  syncFatigueAlerts();
  document.body.classList.toggle("calm", state.calm);
  document.getElementById("calmButton").setAttribute("aria-pressed", String(state.calm));
  if (state.view === "missions") renderMissions();
  else if (state.view === "timeline") renderTimeline();
  else renderHub();
}

function orbMarkup(hero) {
  let effects = "";
  if (hero.element === "fire") effects = '<i class="spark one"></i><i class="spark two"></i><i class="spark three"></i>';
  if (hero.element === "air") effects = '<i class="orbit-dot one"></i><i class="orbit-dot two"></i>';
  return `<div class="orb" aria-hidden="true"><div class="core"></div>${effects}</div>`;
}

function renderHub() {
  const counts = {
    pending: state.missions.filter(m => m.status === "pending").length,
    ongoing: state.missions.filter(m => m.status === "ongoing").length,
    completed: state.missions.filter(m => m.status === "completed").length
  };

  let glowColor = "transparent";

  if (state.selectedHero) {
    const hero = state.heroes.find(h => h.id === state.selectedHero);

    if (hero) {
      glowColor = `color-mix(in srgb, ${elementInfo[hero.element].color} 25%, transparent)`;
    }
  }

  document.getElementById("pageGlow").style.background =
    `radial-gradient(70% 45% at 50% 100%, ${glowColor} 0, transparent 100%)`;

  const selectedHero = state.heroes.find(
    h => h.id === state.selectedHero
  );

  app.innerHTML = `
    <section class="control-room">

      <div class="cr-top-status">
        <span class="live-indicator"></span>
        SYSTEM ONLINE
      </div>

      <!-- DASHBOARD LAYOUT -->
      <div class="cr-dashboard-layout">

        <!-- LEFT: MISSION COUNTERS -->
        <section class="cr-stats">

          <div class="cr-stat-card pending-stat">
            <span class="cr-stat-label">PENDING MISSIONS</span>
            <strong>${counts.pending}</strong>
            <span class="cr-stat-footer">AWAITING DEPLOYMENT</span>
          </div>

          <div class="cr-stat-card ongoing-stat">
            <span class="cr-stat-label">ACTIVE MISSIONS</span>
            <strong>${counts.ongoing}</strong>
            <span class="cr-stat-footer">CURRENTLY IN PROGRESS</span>
          </div>

          <div class="cr-stat-card completed-stat">
            <span class="cr-stat-label">COMPLETED MISSIONS</span>
            <strong>${counts.completed}</strong>
            <span class="cr-stat-footer">SUCCESSFULLY RESOLVED</span>
          </div>

          <div class="cr-stat-card heroes-stat">
            <span class="cr-stat-label">REGISTERED HEROES</span>
            <strong>${state.heroes.length}</strong>
            <span class="cr-stat-footer">FORCE MEMBERS</span>
          </div>

        </section>


        <!-- RIGHT: MAIN COMMAND CENTER -->
        <section class="cr-main-grid">

          <!-- SYSTEM MONITOR -->
          <aside class="cr-side-panel">

            <div class="cr-panel-heading">
              <span class="cr-panel-dot"></span>
            </div>

            <div class="cr-terminal">
  <div class="terminal-heading">
    <span>COMMAND TERMINAL</span>
    <span>● LIVE</span>
  </div>

  <div class="terminal-content terminal-window">
  <div class="terminal-scroll">

    <div class="terminal-group">
      <p>> Initializing command system...</p>
      <p>> Establishing secure connection...</p>
      <p class="terminal-success">> Hero network connected.</p>
      <p>> Scanning mission database...</p>
      <p>> Monitoring global operations...</p>
      <p class="terminal-warning">> Unusual activity detected.</p>
      <p class="terminal-success">> Security protocols active.</p>
      <p>> Updating mission coordinates...</p>
    </div>

    <div class="terminal-group" aria-hidden="true">
      <p>> Initializing command system...</p>
      <p>> Establishing secure connection...</p>
      <p class="terminal-success">> Hero network connected.</p>
      <p>> Scanning mission database...</p>
      <p>> Monitoring global operations...</p>
      <p class="terminal-warning">> Unusual activity detected.</p>
      <p class="terminal-success">> Security protocols active.</p>
      <p>> Updating mission coordinates...</p>
    </div>

  </div>
</div>

            <div class="cr-mini-panel">
              <span class="cr-mini-label">NETWORK STATUS</span>

              <div class="network-status">
                <span class="live-indicator"></span>
                <span>HERO NETWORK</span>
                <strong>CONNECTED</strong>
              </div>

              <div class="network-status">
                <span class="live-indicator"></span>
                <span>DATABASE</span>
                <strong>ONLINE</strong>
              </div>
            </div>

          </aside>


          <!-- CENTRAL COMMAND -->
          <main class="cr-center-panel">


            <div class="cr-command-core">

              <div class="cr-orbit orbit-one"></div>
              <div class="cr-orbit orbit-two"></div>
              <div class="cr-orbit orbit-three"></div>

              <div class="cr-core-content">

                <img
                  src="./assets/HEARTREACTOR.png"
                  alt="Arc Reactor"
                  class="cr-arc-reactor"
                >

              </div>
            </div>

          <p class="cr-world-message">THE WORLD IS WAITING.</p>
          </main>


          <!-- FIELD INTELLIGENCE -->
          <aside class="cr-side-panel">

            <div class="cr-panel-heading">
              <span class="cr-panel-dot"></span>
            </div>

            <div class="cr-intel-card">
              <span class="cr-mini-label">OPERATION ZONE</span>

              <div class="cr-location-icon">⌖</div>

              <h3>GLOBAL NETWORK</h3>

              <p>MONITORING ACTIVE OPERATIONS</p>
            </div>

            <div class="cr-mini-panel">
              <span class="cr-mini-label">SELECTED HERO</span>

              ${selectedHero
      ? `
                  <div class="cr-selected-hero">
                    <strong>${escapeHtml(selectedHero.name)}</strong>
                    <span>${escapeHtml(elementInfo[selectedHero.element].label)}</span>
                    <span class="cr-hero-status">${statusLabels[selectedHero.status]}</span>
                  </div>
                `
      : `
                  <div class="cr-no-hero">
                    NO HERO SELECTED
                    <span>Select a hero below.</span>
                  </div>
                `
    }
            </div>

            <div class="cr-mini-panel emergency-panel"
     data-open-emergencies>

  <span class="cr-mini-label">EMERGENCY PROTOCOL</span>

  <div class="cr-emergency-status">

    <span class="emergency-dot"></span>

    <div>
      <strong>
        ${getActiveAlerts().length ? "ALERT ACTIVE" : "STANDBY"}
      </strong>

      <small>
        ${getActiveAlerts().length
      ? `${getActiveAlerts().length} ACTIVE ALERT(S)`
      : "ALL SYSTEMS STABLE"}
      </small>
    </div>

  </div>

  <small class="emergency-view-hint">CLICK TO VIEW ALERTS ↗</small>

</div>

          </aside>

        </section>

      </div>


      <!-- HERO PROFILES -->
      <section class="cr-heroes-section">

        <div class="hero-row hero-grid cr-hero-grid">

          ${state.heroes.map(hero => `
            <button
              class="hero-button element-${hero.element} status-${hero.status} ${state.selectedHero === hero.id ? "selected" : ""}"
              data-hero="${hero.id}"
              aria-label="${escapeHtml(hero.name)}, ${statusLabels[hero.status]}"
            >

              ${orbMarkup(hero)}

              <span class="hero-name">${escapeHtml(hero.name)}</span>

              <span class="hero-meta">
                ${hero.element === "air" ? "Air" : hero.element === "water" ? "Water" : hero.element === "fire" ? "Fire" : "Earth"}
              </span>

              <span class="hero-meta">
                ${escapeHtml(elementInfo[hero.element].label)}
              </span>

              <span class="status-pill status-${hero.status === "available" ? "available" : hero.status === "on_mission" ? "mission" : "resting"}">
                ${statusLabels[hero.status]}
              </span>


            </button>
          `).join("")}

        </div>

      </section>

    </section>
  `;


  // EMERGENCY PANEL
  app.querySelector("[data-open-emergencies]")
    .addEventListener("click", openEmergencyCenter);

  // HERO PROFILE BUTTONS
  app.querySelectorAll(".hero-button").forEach(button => {

    button.addEventListener("click", () => {

      const hero = state.heroes.find(
        h => h.id === button.dataset.hero
      );

      if (!hero) return;

      state.selectedHero = hero.id;
      saveState();

      renderHub();

      dialogContent.innerHTML = `
        <div class="hero-profile-modal">

          <button class="profile-close" type="button" aria-label="Close profile">
            ✕
          </button>

          ${renderProfile(hero)}

        </div>
      `;

      dialog.showModal();

      dialogContent.querySelector(".profile-close")
        .addEventListener("click", () => {
          dialog.close();
        });

    });

  });

}

function renderProfile(hero) {
  if (!hero) return "";
  const abilityRows = elementKeys.map(element => `
    <div class="ability-row">
      <label>${elementInfo[element].label}</label>
      <div class="progress-track" style="--element:${elementInfo[element].color}">
        <div class="progress-fill" style="width:${hero.abilities[element]}%;--element:${elementInfo[element].color}"></div>
      </div>
      <strong>${hero.abilities[element]}/100</strong>
    </div>`).join("");
  const past = state.missions.filter(m => m.status === "completed" && m.heroes.includes(hero.id));
  const warning = hero.done >= 3 ? `<div class="warning">Fatigue alert: this hero has done too many missions and should rest.</div>` : "";
  const restButton = hero.status === "available"
    ? `<button class="small-button" data-rest="${hero.id}">Send to rest</button>`
    : hero.status === "resting"
      ? `<button class="small-button" data-rest="${hero.id}">Mark available</button>`
      : "";
  return `
    <section class="profile" style="--element:${elementInfo[hero.element].color}">
      <div><h3>${escapeHtml(hero.name)}</h3>${abilityRows}</div>
      <div>
        <div class="workload-head"><strong>Workload</strong><strong>${Math.min(hero.done * 25, 100)}%</strong></div>
        <div class="progress-track" style="--element:${elementInfo[hero.element].color}"><div class="progress-fill" style="width:${Math.min(hero.done * 25, 100)}%"></div></div>
        ${warning}
        <div class="past-title">Past missions</div>
        ${past.length ? `<ul class="past-list">${past.map(m => `<li>${escapeHtml(m.title)}</li>`).join("")}</ul>` : `<p class="past-list">No completed missions yet.</p>`}
        ${restButton}
      </div>
    </section>`;
}

document.addEventListener("click", event => {
  const restButton = event.target.closest("[data-rest]");
  if (!restButton) return;
  const hero = state.heroes.find(h => h.id === restButton.dataset.rest);
  if (hero.status === "available") hero.status = "resting";
  else if (hero.status === "resting") {
    hero.status = "available";
    hero.done = Math.max(0, hero.done - 2);
  }
  saveState();
  render();
});

function heroNames(ids) {
  return ids.map(id => state.heroes.find(hero => hero.id === id)?.name).filter(Boolean).join(", ");
}

function isOverdue(mission) {
  return mission.status !== "completed" && mission.due < todayIso();
}

function renderMissions() {
  document.getElementById("pageGlow").style.background = "radial-gradient(70% 45% at 50% 100%, transparent 0, transparent 100%)";
  const columns = [
    ["pending", "Pending"],
    ["ongoing", "Ongoing"],
    ["completed", "Completed"]
  ];
  app.innerHTML = `<div class="board">${columns.map(([status, heading]) => {
    const missions = state.missions.filter(mission => mission.status === status);
    return `<section class="board-column" data-column="${status}">
      <div class="column-heading"><h2>${heading}</h2><span>${missions.length}</span></div>
      ${missions.length ? missions.map(renderMissionCard).join("") : `<div class="empty-column">Nothing here yet.</div>`}
    </section>`;
  }).join("")}</div>`;
  setupMissionInteractions();
}

function renderMissionCard(mission) {
  const overdue = isOverdue(mission);
  const strip = stripFor(mission.required);
  const chips = mission.required.map(element => `
    <span class="chip" style="--element:${elementInfo[element].color}">
      <span class="chip-dot">●</span>${escapeHtml(elementInfo[element].label)}
    </span>`).join("");
  const assigned = mission.heroes.length ? `Assigned: ${escapeHtml(heroNames(mission.heroes))}` : "Assigned: none";
  const button = mission.status === "pending"
    ? `<button class="card-button" data-find="${mission.id}">Find heroes</button>`
    : mission.status === "ongoing"
      ? `<button class="card-button" data-complete="${mission.id}">Mark complete</button>`
      : "";
  return `
    <article class="mission-card" draggable="${mission.status !== "completed"}" data-mission="${mission.id}" style="--strip:${strip}">
      <h3>${escapeHtml(mission.title)}</h3>
      <p class="mission-description">${escapeHtml(mission.description)}</p>
      <div class="chips">${chips}</div>
      <div class="mission-meta">
        <span>${escapeHtml(mission.priority)} priority</span>
        <span class="${overdue ? "due-overdue" : ""}">${overdue ? `Overdue, was due ${formatDate(mission.due)}` : `Due ${formatDate(mission.due)}`}</span>
      </div>
      <p class="assigned">${assigned}</p>
      ${button}
    </article>`;
}

function setupMissionInteractions() {
  app.querySelectorAll("[data-find]").forEach(button => button.addEventListener("click", () => openFindHeroes(button.dataset.find)));
  app.querySelectorAll("[data-complete]").forEach(button => button.addEventListener("click", () => completeMission(button.dataset.complete)));

  app.querySelectorAll(".mission-card").forEach(card => {
    card.addEventListener("dragstart", event => {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", card.dataset.mission);
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", () => {
      card.classList.remove("dragging");
      app.querySelectorAll(".board-column").forEach(column => column.classList.remove("drag-over"));
    });
  });
  app.querySelectorAll(".board-column").forEach(column => {
    column.addEventListener("dragover", event => {
      event.preventDefault();
      column.classList.add("drag-over");
    });
    column.addEventListener("dragleave", () => column.classList.remove("drag-over"));
    column.addEventListener("drop", event => {
      event.preventDefault();
      column.classList.remove("drag-over");
      const missionId = event.dataTransfer.getData("text/plain");
      dropMission(missionId, column.dataset.column);
    });
  });
}

function dropMission(missionId, targetStatus) {
  const mission = state.missions.find(item => item.id === missionId);
  if (!mission) return;
  if (mission.status === "completed") {
    showToast("Completed missions stay in history");
    return;
  }
  if (targetStatus === mission.status) return;
  if (targetStatus === "ongoing") {
    if (mission.status === "pending") openFindHeroes(missionId);
    return;
  }
  if (targetStatus === "completed") {
    if (mission.status === "pending") showToast("Assign heroes before completing");
    else completeMission(missionId);
    return;
  }
  if (targetStatus === "pending" && mission.status === "ongoing") {
    mission.heroes.forEach(heroId => {
      const hero = state.heroes.find(item => item.id === heroId);
      if (hero) hero.status = "available";
    });
    mission.heroes = [];
    mission.status = "pending";
    saveState();
    render();
    showToast("Back to pending, heroes are free");
  }
}

function completeMission(missionId) {
  const mission = state.missions.find(item => item.id === missionId);
  if (!mission || mission.status !== "ongoing") return;
  mission.heroes.forEach(heroId => {
    const hero = state.heroes.find(item => item.id === heroId);
    if (!hero) return;
    hero.done += 1;
    hero.status = hero.done >= 3 ? "resting" : "available";
  });
  mission.status = "completed";
  saveState();
  render();
  showToast("Mission completed");
  addNotification(
    "MISSION COMPLETED",
    `${mission.title} completed by ${heroNames(mission.heroes)}.`
  );
}

function renderTimeline() {
  document.getElementById("pageGlow").style.background = "radial-gradient(70% 45% at 50% 100%, transparent 0, transparent 100%)";
  const dueSoon = state.missions.filter(mission => mission.status === "pending" && dayOffset(mission.due) >= 0 && dayOffset(mission.due) <= 3).length;
  let warning = "";
  if (dueSoon) warning = `<div class="warning timeline-warning">${dueSoon} pending mission${dueSoon === 1 ? "" : "s"} due within 3 days and still unassigned.</div>`;

  const rows = [
    ...state.heroes.map(hero => ({ name: hero.name, hero, missions: state.missions.filter(mission => mission.status === "ongoing" && mission.heroes.includes(hero.id)) })),
    { name: "Unassigned", hero: null, missions: state.missions.filter(mission => mission.status === "pending") }
  ];
  app.innerHTML = `
    <h1 style="font-size:24px;margin:24px 0 16px">Timeline, next 14 days</h1>
    ${warning}
    <div class="timeline-shell"><div class="timeline-inner">
      <div class="timeline-header"><div></div><div class="timeline-days">${Array.from({ length: 14 }, (_, index) => `<span class="${index === 0 ? "today" : ""}">${index + 1}</span>`).join("")}</div></div>
      ${rows.map(row => {
    const bars = row.missions.map(mission => {
      const offset = dayOffset(mission.due);
      if (offset < 0 || offset > 13) return "";
      const width = Math.max(7, (offset + 1) * (100 / 14));
      const strip = stripFor(mission.required);
      return `<div class="timeline-bar ${isOverdue(mission) ? "overdue" : ""}" style="width:${width}%;--strip:${strip}" title="${escapeHtml(mission.title)}">${escapeHtml(mission.title)}</div>`;
    }).join("");
    return `<div class="timeline-row"><div class="timeline-name">${escapeHtml(row.name)}</div><div class="timeline-track">${bars || `<span class="free">Free</span>`}</div></div>`;
  }).join("")}
    </div></div>`;
}

function openNewMission() {
  dialogContent.innerHTML = `
    <div class="dialog-head"><h2>New mission</h2><button class="icon-button" data-close aria-label="Close">×</button></div>
    <form id="newMissionForm">
      <div class="field"><label for="missionTitle">Title</label><input id="missionTitle" name="title" maxlength="80" /></div>
      <div class="field"><label for="missionDescription">Description</label><textarea id="missionDescription" name="description"></textarea></div>
      <div class="field">
        <label>Required abilities</label>
        <div class="ability-pills">
          ${elementKeys.map(element => `
            <label class="ability-check" style="--element:${elementInfo[element].color}">
              <input type="checkbox" name="required" value="${element}" />
              <span>${escapeHtml(elementInfo[element].label)}</span>
            </label>`).join("")}
        </div>
      </div>
      <div class="mix-label" id="mixLabel">No abilities selected</div>
      <div class="mix-bar" id="mixBar"></div>
      <div class="field" style="margin-top:14px"><label for="priority">Priority</label><select id="priority" name="priority"><option>High</option><option selected>Medium</option><option>Low</option></select></div>
      <div class="field"><label for="deadline">Deadline</label><input id="deadline" name="deadline" type="date" value="${day(7)}" /></div>
      <div class="dialog-actions"><button type="button" class="secondary-button" data-close>Cancel</button><button type="submit" class="primary-button">Create mission</button></div>
    </form>`;
  dialog.showModal();
  dialogContent.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => dialog.close()));
  const form = dialogContent.querySelector("#newMissionForm");
  form.querySelectorAll("[name='required']").forEach(input => input.addEventListener("change", updateMix));
  form.addEventListener("submit", event => {
    event.preventEvent?.();
  });
  form.onsubmit = event => {
    event.preventDefault();
    const title = form.elements.title.value.trim();
    const description = form.elements.description.value.trim();
    const required = [...form.querySelectorAll("[name='required']:checked")].map(input => input.value);
    if (!title || !required.length) {
      showToast("Add a title and at least one ability");
      return;
    }
    state.missions.push({
      id: `m${Date.now()}`,
      title,
      description,
      required,
      priority: form.elements.priority.value,
      due: form.elements.deadline.value || day(7),
      status: "pending",
      heroes: []
    });
    dialog.close();
    setView("missions");
    saveState();
    showToast("Mission created");
    addNotification(
      "NEW MISSION CREATED",
      `${title} has been added to the mission board.`
    );
  };
}

function updateMix() {
  const selected = [...dialogContent.querySelectorAll("[name='required']:checked")].map(input => input.value);
  const mixBar = dialogContent.querySelector("#mixBar");
  const mixLabel = dialogContent.querySelector("#mixLabel");
  if (!selected.length) {
    mixBar.innerHTML = "";
    mixLabel.textContent = "No abilities selected";
    return;
  }
  const share = 100 / selected.length;
  mixBar.innerHTML = selected.map(element => `<span style="width:${share}%;background:${elementInfo[element].color}"></span>`).join("");
  mixLabel.textContent = selected.map(element => `${elementInfo[element].label} ${share}%`).join(", ");
}

function compatibilityScore(hero, mission) {
  if (hero.status !== "available") return null;
  const average = mission.required.reduce((sum, element) => sum + hero.abilities[element], 0) / mission.required.length;
  return Math.max(0, Math.round(average - Math.min(hero.done * 5, 25)));
}

function openFindHeroes(missionId) {
  const mission = state.missions.find(item => item.id === missionId);
  if (!mission) return;
  const matches = state.heroes.map(hero => ({ hero, score: compatibilityScore(hero, mission) }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const picked = new Set();
  const availableTop = matches.find(match => match.hero.status === "available");

  dialogContent.innerHTML = `
    <div class="dialog-head"><h2>Find heroes</h2><button class="icon-button" data-close aria-label="Close">×</button></div>
    <h3 style="margin:0 0 8px">${escapeHtml(mission.title)}</h3>
    <div class="chips">${mission.required.map(element => `<span class="chip" style="--element:${elementInfo[element].color}"><span class="chip-dot">●</span>${escapeHtml(elementInfo[element].label)}</span>`).join("")}</div>
    <div id="matchRows">${matches.map(({ hero, score }) => {
    const unavailable = score === null;
    let statusText = `${statusLabels[hero.status]}, unavailable`;
    if (hero.status === "available") statusText = hero.done >= 3 ? "Available, fatigue risk" : "Available";
    else if (hero.status === "resting") statusText = "Resting";
    const circumference = 94.25;
    const progress = score ?? 0;
    const ring = `<span class="score-ring"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="15" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="25" cy="25" r="15" fill="none" stroke="${elementInfo[hero.element].color}" stroke-width="4" stroke-dasharray="${circumference}" stroke-dashoffset="${circumference * (1 - progress / 100)}"/><text x="25" y="29">${progress}</text></svg></span>`;
    return `<div class="hero-match-row ${unavailable ? "unavailable" : ""}">
        ${ring}
        <div><div class="match-name">${escapeHtml(hero.name)}${availableTop?.hero.id === hero.id ? '<span class="best-fit">Best fit</span>' : ""}</div><div class="match-status">${statusText}</div></div>
        <button class="select-button" data-select="${hero.id}" ${unavailable ? "disabled" : ""}>Select</button>
      </div>`;
  }).join("")}</div>
    <div class="dialog-actions"><button type="button" class="secondary-button" data-close>Cancel</button><button type="button" class="primary-button" id="assignButton" disabled>Assign selected</button></div>`;
  dialog.showModal();
  dialogContent.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => dialog.close()));
  dialogContent.querySelectorAll("[data-select]").forEach(button => {
    button.addEventListener("click", () => {
      const heroId = button.dataset.select;
      if (picked.has(heroId)) picked.delete(heroId);
      else picked.add(heroId);
      button.classList.toggle("selected", picked.has(heroId));
      button.textContent = picked.has(heroId) ? "Selected" : "Select";
      dialogContent.querySelector("#assignButton").disabled = picked.size === 0;
    });
  });
  dialogContent.querySelector("#assignButton").addEventListener("click", () => {
    const selected = [...picked];
    const stillAvailable = selected.every(heroId => state.heroes.find(hero => hero.id === heroId)?.status === "available");
    if (!stillAvailable) {
      showToast("A selected hero is no longer available");
      openFindHeroes(missionId);
      return;
    }
    selected.forEach(heroId => {
      const hero = state.heroes.find(item => item.id === heroId);
      if (hero) hero.status = "on_mission";
    });
    mission.heroes = selected;
    mission.status = "ongoing";
    dialog.close();
    saveState();
    setView("missions");
    showToast(`${heroNames(selected)} alerted`);
    addNotification(
      "HEROES DEPLOYED",
      `${heroNames(selected)} assigned to ${mission.title}.`
    );
  });
}

document.querySelectorAll(".nav-pill[data-view]").forEach(button => {
  button.addEventListener("click", () => setView(button.dataset.view));
});
document.getElementById("brandButton").addEventListener("click", () => setView("hub"));
document.getElementById("newMissionButton").addEventListener("click", openNewMission);
document.getElementById("emergencyButton")
  .addEventListener("click", openEmergencyCenter);
document.getElementById("notificationButton")
  .addEventListener("click", openNotifications);
document.getElementById("calmButton").addEventListener("click", event => {
  state.calm = !state.calm;
  event.currentTarget.setAttribute("aria-pressed", String(state.calm));
  saveState();
  render();
});
document.getElementById("resetButton").addEventListener("click", () => {
  state = seedState();
  saveState();
  setView("hub");
  showToast("Demo reset");
});
dialog.addEventListener("cancel", event => {
  event.preventDefault();
  dialog.close();
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const accessButton = document.getElementById("accessButton");
const emailInput = document.getElementById("commanderEmail");
const passwordInput = document.getElementById("securityPassword");
const rememberMe = document.getElementById("rememberMe");

try {
  const rememberedEmail = localStorage.getItem("baxter.rememberedEmail");
  if (rememberedEmail) {
    emailInput.value = rememberedEmail;
    rememberMe.checked = true;
  }
} catch (error) {
  console.warn("Could not restore the remembered commander email.", error);
}

document.getElementById("passwordToggle").addEventListener("click", event => {
  const button = event.currentTarget;
  const showing = passwordInput.type === "password";
  passwordInput.type = showing ? "text" : "password";
  button.setAttribute("aria-pressed", String(showing));
  button.setAttribute("aria-label", showing ? "Hide password" : "Show password");
});

document.getElementById("forgotPassword").addEventListener("click", () => {
  loginError.textContent = "For password assistance, contact your Baxter Command administrator.";
  loginError.hidden = false;
});

loginForm.addEventListener("input", () => {
  loginError.hidden = true;
  loginError.textContent = "";
  loginError.classList.remove("success");
});

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginError.hidden = true;
  loginError.textContent = "";
  loginError.classList.remove("success");

  if (!loginForm.checkValidity()) {
    loginForm.reportValidity();
    return;
  }

  accessButton.disabled = true;
  accessButton.classList.add("loading");
  accessButton.querySelector(".access-label").textContent = "VERIFYING CREDENTIALS";

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ email: emailInput.value.trim(), password: passwordInput.value })
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch (error) {
      if (response.ok) throw new Error("The authentication service returned an invalid response.");
    }

    if (!response.ok) {
      const serverMessage = typeof payload?.message === "string" ? payload.message.trim() : "";
      if (response.status === 401 || response.status === 403) {
        throw new Error("Email ID or security password is incorrect.");
      }
      if (response.status === 429) {
        throw new Error("Too many access attempts. Please wait before trying again.");
      }
      throw new Error(serverMessage.slice(0, 180) || "Command authentication is unavailable. Please try again.");
    }

    const token = payload?.token || payload?.accessToken || payload?.access_token;
    if (typeof token !== "string" || !token.trim()) {
      throw new Error("The authentication service did not return an access token.");
    }

    authToken = token;
    try {
      if (rememberMe.checked) localStorage.setItem("baxter.rememberedEmail", emailInput.value.trim());
      else localStorage.removeItem("baxter.rememberedEmail");
    } catch (error) {
      console.warn("Could not save the remembered commander email.", error);
    }

    document.getElementById("loginScreen").hidden = true;
    document.getElementById("dashboard").hidden = false;
    document.body.classList.remove("login-mode");
    document.title = "BAXTER COMMAND | Operations";
    passwordInput.value = "";
    render();
  } catch (error) {
    loginError.textContent = error instanceof TypeError
      ? "Unable to reach the authentication service. Check your connection and try again."
      : error.message;
    loginError.hidden = false;
  } finally {
    accessButton.disabled = false;
    accessButton.classList.remove("loading");
    accessButton.querySelector(".access-label").textContent = "ACCESS COMMAND CENTER";
  }
});

const registrationScreen = document.getElementById("registrationScreen");
const loginScreen = document.getElementById("loginScreen");
const registrationForm = document.getElementById("registrationForm");
const registrationError = document.getElementById("registrationError");
const registrationButton = document.getElementById("registerButton");
const fullNameInput = document.getElementById("commanderFullName");
const registrationEmailInput = document.getElementById("registrationEmail");
const registrationPasswordInput = document.getElementById("registrationPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");

document.getElementById("showRegistration").addEventListener("click", () => {
  loginScreen.hidden = true;
  registrationScreen.hidden = false;
  loginError.hidden = true;
  document.title = "BAXTER COMMAND | Commander Registration";
  fullNameInput.focus();
});

document.getElementById("showLogin").addEventListener("click", () => {
  registrationScreen.hidden = true;
  loginScreen.hidden = false;
  registrationError.hidden = true;
  document.title = "BAXTER COMMAND | Secure Access";
  emailInput.focus();
});

function attachPasswordToggle(buttonId, input) {
  document.getElementById(buttonId).addEventListener("click", event => {
    const button = event.currentTarget;
    const showing = input.type === "password";
    input.type = showing ? "text" : "password";
    button.setAttribute("aria-pressed", String(showing));
    button.setAttribute("aria-label", showing ? "Hide password" : "Show password");
  });
}

attachPasswordToggle("registrationPasswordToggle", registrationPasswordInput);
attachPasswordToggle("confirmPasswordToggle", confirmPasswordInput);

registrationForm.addEventListener("input", () => {
  registrationError.hidden = true;
  registrationError.textContent = "";
});

registrationForm.addEventListener("submit", async event => {
  event.preventDefault();
  registrationError.hidden = true;
  registrationError.textContent = "";

  if (!registrationForm.checkValidity()) {
    registrationForm.reportValidity();
    return;
  }

  const fullName = fullNameInput.value.trim();
  const email = registrationEmailInput.value.trim();
  const password = registrationPasswordInput.value;
  if (!fullName) {
    registrationError.textContent = "Enter your full name.";
    registrationError.hidden = false;
    fullNameInput.focus();
    return;
  }
  if (password.length < 8) {
    registrationError.textContent = "Password must be at least 8 characters.";
    registrationError.hidden = false;
    registrationPasswordInput.focus();
    return;
  }
  if (password !== confirmPasswordInput.value) {
    registrationError.textContent = "Passwords do not match.";
    registrationError.hidden = false;
    confirmPasswordInput.focus();
    return;
  }

  registrationButton.disabled = true;
  registrationButton.classList.add("loading");
  registrationButton.querySelector(".access-label").textContent = "CREATING ACCOUNT";

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ fullName, email, password })
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch (error) {
      if (!response.ok) payload = null;
    }

    if (!response.ok) {
      const serverMessage = [payload?.message, payload?.error]
        .find(message => typeof message === "string")?.trim() || "";
      if (response.status === 409 || /already|exists|registered/i.test(serverMessage)) {
        throw new Error("An account with this email is already registered.");
      }
      if (response.status === 400 && serverMessage) {
        throw new Error(serverMessage.slice(0, 180));
      }
      if (response.status === 429) {
        throw new Error("Too many registration attempts. Please wait and try again.");
      }
      throw new Error(serverMessage.slice(0, 180) || "Commander registration failed. Please try again.");
    }

    registrationForm.reset();
    emailInput.value = email;
    passwordInput.value = "";
    registrationScreen.hidden = true;
    loginScreen.hidden = false;
    document.title = "BAXTER COMMAND | Secure Access";
    loginError.textContent = "Commander Account Created Successfully";
    loginError.classList.add("success");
    loginError.hidden = false;
    emailInput.focus();
  } catch (error) {
    registrationError.textContent = error instanceof TypeError
      ? "Unable to reach the registration service. Check that the backend is running and allows this site through CORS."
      : error.message;
    registrationError.hidden = false;
  } finally {
    registrationButton.disabled = false;
    registrationButton.classList.remove("loading");
    registrationButton.querySelector(".access-label").textContent = "CREATE COMMANDER ACCOUNT";
  }
});

saveState();
render();
