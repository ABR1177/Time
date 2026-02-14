// Fallback for crypto.randomUUID() for older browsers
function generateUUID() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    // Fallback implementation
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// Time-based Greeting
function updateGreeting() {
    const greetingEl = document.getElementById('greeting-text');
    if (!greetingEl) return;

    const hour = new Date().getHours();
    let greeting = 'Guten Tag!';

    if (hour >= 5 && hour < 11) {
        greeting = 'Guten Morgen!';
    } else if (hour >= 11 && hour < 14) {
        greeting = 'Mahlzeit!';
    } else if (hour >= 14 && hour < 18) {
        greeting = 'Guten Tag!';
    } else if (hour >= 18 && hour < 22) {
        greeting = 'Guten Abend!';
    } else {
        greeting = 'Abendschicht?';
    }

    greetingEl.textContent = greeting;
}

// Weather Integration (using Open-Meteo API)
async function fetchWeather() {
    const widget = document.getElementById('weather-header');
    if (!widget) return;

    try {
        // Default location (Berlin)
        const lat = 51.21;
        const lon = 10.45;
        // Extended fetch to include humidity and wind for the detail popover
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m&timezone=Europe%2FBerlin`);

        if (!response.ok) throw new Error('Weather API error');

        const data = await response.json();
        const current = data.current;

        // Update Header DOM (Compact)
        const tempEl = document.getElementById('weather-temp-header');
        const iconContainer = document.getElementById('weather-icon-header');
        const weatherInfo = getWeatherInfo(current.weather_code, current.is_day);

        if (tempEl) tempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
        if (iconContainer) {
            iconContainer.innerHTML = `<i data-lucide="${weatherInfo.icon}" class="w-4 h-4"></i>`;
        }

        // Update Popover DOM (Details)
        const detailIcon = document.getElementById('weather-icon-detail');
        const detailTemp = document.getElementById('weather-temp-detail');
        const detailDesc = document.getElementById('weather-desc-detail');
        const detailWind = document.getElementById('weather-wind-detail');
        const detailHumidity = document.getElementById('weather-humidity-detail');

        if (detailIcon) detailIcon.innerHTML = `<i data-lucide="${weatherInfo.icon}" class="w-8 h-8"></i>`;
        if (detailTemp) detailTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
        if (detailDesc) detailDesc.textContent = weatherInfo.text;
        if (detailWind) detailWind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
        if (detailHumidity) detailHumidity.textContent = `${current.relative_humidity_2m}%`;

        widget.classList.remove('hidden');
        lucide.createIcons();
    } catch (e) {
        console.error("Weather fetch failed:", e);
        widget.classList.add('hidden');
    }
}

function toggleWeatherDetails(event) {
    if (event) event.stopPropagation();
    const popover = document.getElementById('weather-details-popover');
    if (!popover) return;

    const isHidden = popover.classList.contains('hidden');

    if (isHidden) {
        popover.classList.remove('hidden');
        // Add one-time listener to close when clicking outside
        const closeHandler = (e) => {
            if (!popover.contains(e.target)) {
                popover.classList.add('hidden');
                document.removeEventListener('click', closeHandler);
            }
        };
        setTimeout(() => document.addEventListener('click', closeHandler), 1);
    } else {
        popover.classList.add('hidden');
    }
}

function getWeatherInfo(code, isDay) {
    const mapping = {
        0: { text: 'Klarer Himmel', icon: isDay ? 'sun' : 'moon' },
        1: { text: 'Heiter', icon: isDay ? 'cloud-sun' : 'cloud-moon' },
        2: { text: 'Leicht bewölkt', icon: 'cloud' },
        3: { text: 'Bewölkt', icon: 'cloud' },
        45: { text: 'Nebel', icon: 'cloud-fog' },
        48: { text: 'Raureifnebel', icon: 'cloud-fog' },
        51: { text: 'Leichter Niesel', icon: 'cloud-drizzle' },
        53: { text: 'Nieselregen', icon: 'cloud-drizzle' },
        55: { text: 'Starker Niesel', icon: 'cloud-drizzle' },
        61: { text: 'Leichter Regen', icon: 'cloud-rain' },
        63: { text: 'Regen', icon: 'cloud-rain' },
        65: { text: 'Starker Regen', icon: 'cloud-rain' },
        71: { text: 'Leichter Schneefall', icon: 'cloud-snow' },
        73: { text: 'Schneefall', icon: 'cloud-snow' },
        75: { text: 'Starker Schneefall', icon: 'cloud-snow' },
        80: { text: 'Leichte Regenschauer', icon: 'cloud-rain-wind' },
        81: { text: 'Regenschauer', icon: 'cloud-rain-wind' },
        82: { text: 'Starke Regenschauer', icon: 'cloud-rain' },
        95: { text: 'Gewitter', icon: 'cloud-lightning' }
    };

    return mapping[code] || { text: 'Unbekannt', icon: 'cloud' };
}

// Focus Mode Theme Toggle
function toggleFocusTheme(enable) {
    const body = document.getElementById('app-body');
    if (!body) return;

    if (enable) {
        // Darker, reduced theme for focus mode
        body.style.background = 'radial-gradient(circle at top center, #0f172a 0%, #020617 100%)';
        body.style.transition = 'background 0.5s ease';
    } else {
        // Normal theme
        body.style.background = '';
        body.style.transition = 'background 0.5s ease';
    }
}

// Focus Mode Presets (Pomodoro-style)
const FOCUS_PRESETS = {
    klassik: {
        name: 'Klassik',
        icon: 'clock',
        workDuration: 25 * 60,      // 25 minutes
        breakDuration: 5 * 60,       // 5 minutes
        sessions: 4,                 // 4 sessions before long break
        longBreak: 15 * 60,          // 15 minutes
        color: 'indigo',
        description: 'Pomodoro-Technik'
    },
    tiefgang: {
        name: 'Tiefgang',
        icon: 'brain',
        workDuration: 60 * 60,      // 60 minutes
        breakDuration: 10 * 60,      // 10 minutes
        sessions: 2,                 // 2 sessions before long break
        longBreak: 20 * 60,          // 20 minutes
        color: 'violet',
        description: 'Deep Work'
    },
    power: {
        name: 'Power-Start',
        icon: 'zap',
        workDuration: 10 * 60,      // 10 minutes
        breakDuration: 2 * 60,       // 2 minutes
        sessions: 6,                 // 6 sessions before long break
        longBreak: 10 * 60,          // 10 minutes
        color: 'amber',
        description: 'Schneller Sprint'
    },
    kids: {
        name: 'Flitzer-Zeit',
        icon: 'bike',
        workDuration: 15 * 60,      // 15 minutes
        breakDuration: 5 * 60,       // 5 minutes
        sessions: 4,                 // 4 sessions before long break
        longBreak: 20 * 60,          // 20 minutes
        color: 'emerald',
        description: 'Hausaufgaben & Bewegung'
    },
    custom: {
        name: 'Individuell',
        icon: 'settings-2',
        workDuration: 30 * 60,
        breakDuration: 5 * 60,
        sessions: 4,
        longBreak: 15 * 60,
        color: 'slate',
        description: 'Eigene Zeit festlegen'
    }
};



// State
let state = {
    projects: [], // Now "Bereiche"
    activities: [], // New "Projekte/Aktivitäten"
    entries: [],
    activeEntry: null,
    templates: [],
    focus: {
        activePreset: 'klassik',     // Current preset ID
        active: false,                // Timer running
        paused: false,                // Timer paused
        isBreak: false,               // Currently in break
        currentSession: 0,            // Current session number (0-based)
        completedSessions: [],        // Array of completed session timestamps
        remainingSeconds: 25 * 60,    // Time left
        totalSeconds: 25 * 60,        // Total time for current phase
        interval: null,               // Timer interval ID
        reason: 'concentration',      // Legacy field
        stars: 0                      // Earned stars counter
    },
    priorityTasks: [
        { text: '', completed: false },
        { text: '', completed: false },
        { text: '', completed: false }
    ],
    silentRoomActive: false,
    userMode: 'child', // 'adult' or 'child'
    activeChecklist: [], // Array of active bubbles: { id, text, icon, active }
    activeNoise: null, // 'rain', 'white', 'cafe' or null
    settings: {
        focusLength: 30,
        dailyTargetMinutes: 480 // Default 8h
    }
};

// Init
document.addEventListener('DOMContentLoaded', () => {
    init();
});

function init() {
    console.log('=== INIT STARTED ===');
    loadData();
    if (state.projects.length === 0) initDefaultProjects();
    if (!state.activities || state.activities.length === 0) initDefaultActivities();
    if (state.templates.length === 0) initDefaultTemplates();

    updateGreeting(); // New: Time-based greeting
    fetchWeather(); // New: Weather integration
    renderDate();
    startClock();
    renderProjects();
    renderActivities();
    renderTemplates();
    setupEventListeners();

    // Initialize Focus Timer Display and Theme
    updateFocusDisplay();
    updateFocusTheme();

    // Initialize Calendar
    initCalendar();

    // Set Settings UI
    const hoursSelect = document.getElementById('settings-hours');
    if (hoursSelect) hoursSelect.value = state.settings.dailyTargetMinutes;

    // Load Priority Tasks
    loadPriorityTasks();

    // Update Dragon Slayer Badge
    updateDragonSlayerBadge();

    // Initialize Star Counter (Kids Gamification)
    if (typeof updateStarCounterUI === 'function') {
        updateStarCounterUI();
    }

    // Initialize Lock State for Focus Button
    updateFocusLockUI();

    // Initialize User Mode UI (Adult/Child)
    updateUserModeUI();

    // Initialize Dynamic Checklist
    if (typeof renderDynamicChecklist === 'function') {
        renderDynamicChecklist();
    }

    // Initialize PWA Features
    initPWA();

    // Show dashboard by default
    switchView('dashboard');
}

// PWA Features: Service Worker, Badging & Notifications
function initPWA() {
    // 1. Register Service Worker
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js')
                .then(reg => console.log('Service Worker registered:', reg))
                .catch(err => console.error('Service Worker registration failed:', err));
        });
    }

    // 2. Initialize UI States
    updateNotificationUI();

    // 3. Online/Offline Listeners
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();
}

function requestNotificationPermission() {
    if (!("Notification" in window)) {
        alert("Dieser Browser unterstützt leider keine Benachrichtigungen.");
        return;
    }

    Notification.requestPermission().then(permission => {
        updateNotificationUI();
        if (permission === "granted") {
            sendNotification("TimeHub", "Benachrichtigungen sind jetzt aktiv! 🎉");
        }
    });
}

function updateNotificationUI() {
    const btn = document.getElementById('btn-pwa-notif');
    if (!btn) return;

    if (Notification.permission === "granted") {
        btn.textContent = "Aktiviert";
        btn.classList.replace('bg-indigo-500/20', 'bg-emerald-500/20');
        btn.classList.replace('text-indigo-400', 'text-emerald-400');
        btn.disabled = true;
    } else if (Notification.permission === "denied") {
        btn.textContent = "Blockiert";
        btn.classList.replace('bg-indigo-500/20', 'bg-red-500/20');
        btn.classList.replace('text-indigo-400', 'text-red-400');
    }
}

function updateOnlineStatus() {
    const isOnline = navigator.onLine;
    const statusEl = document.getElementById('offline-indicator');
    if (statusEl) {
        if (isOnline) {
            statusEl.classList.add('hidden');
        } else {
            statusEl.classList.remove('hidden');
        }
    }
}

function updateAppBadge(count) {
    if ('setAppBadge' in navigator) {
        if (count > 0) {
            navigator.setAppBadge(count).catch(err => console.error('Badging failed:', err));
        } else {
            navigator.clearAppBadge().catch(err => console.error('Clear badge failed:', err));
        }
    }
}

function sendNotification(title, body) {
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, {
            body: body,
            icon: '/icon-192.png'
        });
    }
}


function initDefaultProjects() {
    state.projects = [
        { id: 'work', name: 'Arbeit', color: 'blue' },
        { id: 'school', name: 'Schule', color: 'orange' },
        { id: 'leisure', name: 'Freizeit', color: 'emerald' }
    ];
    saveData();
}

function initDefaultActivities() {
    state.activities = [
        { id: 'dev', name: 'Entwicklung' },
        { id: 'meeting', name: 'Meeting' },
        { id: 'concept', name: 'Konzeption' },
        { id: 'org', name: 'Orga / Admin' }
    ];
    saveData();
}

function initDefaultTemplates() {
    state.templates = [
        { id: 't1', name: 'Urlaub', type: 'full_day' },
        { id: 't2', name: 'Krank', type: 'full_day' },
        { id: 't3', name: 'Gleitzeit', type: 'full_day' },
        { id: 't4', name: 'Feiertag', type: 'full_day' }
    ];
    saveData();
}

function loadData() {
    const data = localStorage.getItem('time_tracker_data');
    if (data) {
        const parsed = JSON.parse(data);
        state.projects = parsed.projects || [];
        state.activities = parsed.activities || [];
        state.entries = parsed.entries || [];
        state.activeEntry = parsed.activeEntry || null;
        state.templates = parsed.templates || [];
        state.settings = parsed.settings || { focusLength: 25, dailyTargetMinutes: 480 };
    }
}

function saveData() {
    localStorage.setItem('time_tracker_data', JSON.stringify({
        projects: state.projects,
        activities: state.activities,
        entries: state.entries,
        activeEntry: state.activeEntry,
        templates: state.templates,
        settings: state.settings
    }));
}

function saveSettings() {
    const hoursSelect = document.getElementById('settings-hours');
    if (hoursSelect) {
        let val = hoursSelect.value;
        if (val === 'custom') {
            const input = prompt("Bitte Minuten pro Tag eingeben (z.B. 480 für 8h):", "480");
            val = parseInt(input);
        }
        state.settings.dailyTargetMinutes = parseInt(val);
        saveData();
        alert("Einstellungen gespeichert!");
    }
}

// User Mode Switching (Adult vs Child)
function toggleUserMode() {
    state.userMode = state.userMode === 'adult' ? 'child' : 'adult';
    updateUserModeUI();
    updateFocusLockUI(); // Re-check lock based on mode
    saveData();
}

function updateUserModeUI() {
    const isAdult = state.userMode === 'adult';
    const icon = document.getElementById('user-mode-icon');
    const label = document.getElementById('user-mode-label');
    const priorityTitle = document.getElementById('priority-title');
    const prioritySub = document.getElementById('priority-subtitle');

    // Update Toggle Icon & Label
    if (icon) icon.innerHTML = isAdult ? '<i data-lucide="user"></i>' : '<i data-lucide="smile"></i>';
    if (label) label.textContent = isAdult ? 'Erwachsener' : 'Kind';

    // Body class for CSS targeting
    if (isAdult) {
        document.body.classList.add('user-mode-adult');
    } else {
        document.body.classList.remove('user-mode-adult');
    }

    // Update Priority Section Text
    if (priorityTitle) priorityTitle.textContent = isAdult ? 'Wichtige Tagesziele' : 'Deine 3 Abenteuer';
    if (prioritySub) prioritySub.textContent = isAdult ? 'Konzentriere dich auf das Wesentliche' : 'Sterne verdienen durch Aufgaben';

    // Update Input Placeholders
    for (let i = 0; i < 3; i++) {
        const input = document.getElementById(`priority-task-${i}`);
        if (input) {
            input.placeholder = isAdult ? `Ziel ${i + 1}...` : `Abenteuer ${i + 1}...`;
        }
    }

    lucide.createIcons();
}

// View Switching
function switchView(viewId) {
    // Hard Lock: Check if 3 priorities are set before allowing Focus View
    // BYPASS if Adult Mode
    if (viewId === 'focus' && state.userMode === 'child') {
        const setPriorities = state.priorityTasks.filter(t => t.text && t.text.trim() !== '').length;
        if (setPriorities < 3) {
            updateFocusLockUI(true);
            return; // Block navigation
        }
    }

    updateFocusLockUI(false);

    // Hide all views
    const views = ['view-dashboard', 'view-tracker', 'view-focus', 'view-history', 'view-settings'];
    views.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add('hidden');
        }
    });

    // Show target view
    const targetView = document.getElementById('view-' + viewId);
    if (targetView) {
        targetView.classList.remove('hidden');
    }

    // Update navigation highlighting
    const navButtons = {
        dashboard: 'nav-dashboard',
        tracker: 'nav-tracker',
        focus: 'nav-focus',
        history: 'nav-history',
        settings: 'nav-settings'
    };

    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(navButtons[viewId]);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }

    // Apply focus mode theme if switching to focus view
    if (viewId === 'focus') {
        toggleFocusTheme(true);
    } else {
        toggleFocusTheme(false);
    }

    // Refresh specific views
    if (viewId === 'history') {
        renderStats();
        renderCalendar();
        renderCharts();
        updateGamificationUI();
        if (typeof renderHeatmap === 'function') renderHeatmap();
    }

    lucide.createIcons();
    console.log('=== View switch complete ===');
}


// ... (renderDate, renderProjects, setupEventListeners existing code) ...

function renderTemplates() {
    const container = document.getElementById('templates-list');
    if (!container) return;

    container.innerHTML = '';
    state.templates.forEach(t => {
        const div = document.createElement('div');
        div.className = 'flex justify-between items-center bg-slate-800/30 p-3 rounded-lg border border-slate-700/50';
        div.innerHTML = `
            <span class="text-sm font-medium text-slate-300">${t.name}</span>
            <div class="flex gap-2">
                <button onclick="applyTemplate('${t.id}')" class="text-xs bg-indigo-500/20 text-indigo-400 px-2 py-1 rounded hover:bg-indigo-500/30 transition-colors">
                    Buchen
                </button>
                <button onclick="deleteTemplate('${t.id}')" class="text-slate-500 hover:text-red-400">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
            </div>
        `;
        container.appendChild(div);
    });

    if (window.lucide) lucide.createIcons();
}

function addTemplate() {
    const input = document.getElementById('new-template-name');
    const name = input.value.trim();
    if (name) {
        state.templates.push({ id: 't-' + Date.now(), name: name, type: 'full_day' });
        saveData();
        renderTemplates();
        input.value = '';
    }
}

function deleteTemplate(id) {
    if (confirm('Vorlage wirklich löschen?')) {
        state.templates = state.templates.filter(t => t.id !== id);
        saveData();
        renderTemplates();
    }
}

function applyTemplate(id) {
    const t = state.templates.find(temp => temp.id === id);
    if (t) {
        const minutes = state.settings.dailyTargetMinutes;
        const now = new Date();
        // Create entry for today with full duration
        const entry = {
            id: generateUUID(),
            projectId: 'template', // Special ID or mapped to a "General" project?
            projectName: t.name,   // Store name directly for simplicity
            start: new Date(now.setHours(8, 0, 0, 0)).toISOString(),
            end: new Date(now.setHours(8 + Math.floor(minutes / 60), minutes % 60, 0, 0)).toISOString(),
            description: `Vorlage: ${t.name}`,
            isTemplate: true
        };
        state.entries.push(entry);
        saveData();
        alert(`${t.name} für heute gebucht (${Math.floor(minutes / 60)}h ${minutes % 60}m).`);
    }
}

function exportData() {
    let csv = "Datum,Start,Ende,Bereich,Aktivität,Beschreibung,Dauer(Min)\n";
    state.entries.forEach(e => {
        if (e.end) {
            const start = new Date(e.start);
            const end = new Date(e.end);
            const duration = Math.round((end - start) / 60000);
            csv += `${start.toLocaleDateString()},${start.toLocaleTimeString()},${end.toLocaleTimeString()},${e.areaName || '-'},${e.projectName || '-'},${e.description},${duration}\n`;
        }
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zeit_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
}

// switchView function is defined below (line 796) - this duplicate has been removed

function renderDate() {
    const el = document.getElementById('current-date');
    if (el) {
        const now = new Date();
        el.textContent = now.toLocaleDateString('de-DE', {
            weekday: 'short',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }
}

function startClock() {
    const update = () => {
        const el = document.getElementById('current-clock');
        if (el) {
            const now = new Date();
            el.textContent = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }
    };
    update();
    setInterval(update, 1000);
}

function renderProjects() {
    const select = document.getElementById('project-select');
    if (!select) return;

    select.innerHTML = '<option value="">Projekt wählen...</option>';

    state.projects.forEach(p => {
        const option = document.createElement('option');
        option.value = p.id;
        option.textContent = p.name;
        select.appendChild(option);
    });

    const customOpt = document.createElement('option');
    customOpt.value = 'create_new';
    customOpt.textContent = '+ Neues Projekt...';
    customOpt.classList.add('font-bold', 'text-indigo-400');
    select.appendChild(customOpt);
}

function renderActivities() {
    const select = document.getElementById('activity-select');
    if (!select) return;

    select.innerHTML = '<option value="">Projekt / Aktivität...</option>';

    if (!state.activities) state.activities = [];

    state.activities.forEach(a => {
        const option = document.createElement('option');
        option.value = a.id;
        option.textContent = a.name;
        select.appendChild(option);
    });

    const customOpt = document.createElement('option');
    customOpt.value = 'create_new';
    customOpt.textContent = '+ Neu...';
    customOpt.classList.add('font-bold', 'text-indigo-400');
    select.appendChild(customOpt);
}

function setupEventListeners() {
    const select = document.getElementById('project-select');
    if (select) {
        select.addEventListener('change', (e) => {
            if (e.target.value === 'create_new') {
                const name = prompt('Name des neuen Bereichs:');
                if (name) {
                    const id = 'custom-' + Date.now();
                    state.projects.push({ id, name, color: 'purple' });
                    saveData();
                    renderProjects();
                    select.value = id;
                } else {
                    select.value = '';
                }
            }
        });
    }

    const activitySelect = document.getElementById('activity-select');
    if (activitySelect) {
        activitySelect.addEventListener('change', (e) => {
            if (e.target.value === 'create_new') {
                const name = prompt('Name der neuen Aktivität:');
                if (name) {
                    const id = 'act-' + Date.now();
                    state.activities.push({ id, name });
                    saveData();
                    renderActivities();
                    activitySelect.value = id;
                } else {
                    activitySelect.value = '';
                }
            }
        });
    }

    const btnSettings = document.getElementById('btn-settings');
    if (btnSettings) {
        btnSettings.addEventListener('click', () => {
            switchView('settings');
        });
    }
}

// Placeholder functions for buttons
// Time Clock Logic
function handleTimeClock(action) {
    const now = new Date().toISOString();
    const areaSelect = document.getElementById('project-select'); // This is now Area
    const activitySelect = document.getElementById('activity-select'); // This is now Activity
    const descInput = document.getElementById('task-desc');

    // Stop current entry if exists
    if (state.activeEntry) {
        state.activeEntry.end = now;
        state.entries.push(state.activeEntry);
        state.activeEntry = null;
    }

    if (action === 'out') {
        saveData();
        renderUI();
        return;
    }

    // Get Values
    let areaId = areaSelect.value;
    let areaName = areaSelect.options[areaSelect.selectedIndex]?.text || '';

    let activityId = activitySelect ? activitySelect.value : '';
    let activityName = activitySelect && activitySelect.selectedIndex >= 0 ? activitySelect.options[activitySelect.selectedIndex].text : '';

    let description = descInput.value;

    if (action === 'break_start') {
        // Break is special
        areaId = 'break';
        areaName = 'Pause';
        activityId = 'break';
        activityName = 'Pause';
        description = 'Pause';
    } else if (action === 'break_end') {
        // For pause resume, we strictly require the user to have selected an area/activity visually
        // OR we could try to resume previous, but simple is better: Read current UI
        if (areaId === 'default' || !areaId) {
            alert("Bitte Bereich wählen um fortzufahren.");
            return;
        }
    } else if (action === 'in') {
        if (areaId === 'default' || !areaId) {
            alert("Bitte zumindest einen Bereich wählen.");
            return;
        }
    }

    // Start new entry
    state.activeEntry = {
        id: generateUUID(),
        areaId: areaId,
        areaName: areaName,
        projectId: activityId || areaId, // Fallback to area if no activity
        projectName: activityId ? activityName : areaName, // Display Name
        start: now,
        end: null,
        description: description
    };

    saveData();
    renderUI();
}

function renderUI() {
    // Update Timer Display State (Pulse)
    const pulse = document.getElementById('tracker-pulse');
    const timerDisplay = document.getElementById('timer-display');

    if (state.activeEntry) {
        if (state.activeEntry.projectId === 'break') {
            pulse.className = 'absolute inset-0 bg-amber-500/5 transition-opacity duration-500 opacity-100';
            timerDisplay.classList.add('text-amber-400');
            timerDisplay.classList.remove('text-white');
        } else {
            pulse.className = 'absolute inset-0 bg-indigo-500/5 transition-opacity duration-500 opacity-100';
            timerDisplay.classList.add('text-white');
            timerDisplay.classList.remove('text-amber-400');
        }
    } else {
        pulse.style.opacity = '0';
        timerDisplay.classList.remove('text-amber-400');
        timerDisplay.classList.add('text-white');
    }

    renderHistoryList();
}
// Timer Interval
setInterval(() => {
    if (state.activeEntry) {
        const start = new Date(state.activeEntry.start);
        const now = new Date();
        const diff = now - start;

        const hrs = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);

        const el = document.getElementById('timer-display');
        if (el) el.textContent = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    updateDailyStats();
    updateHistoryStats();
    updateVisualizations();
}, 1000);

// Focus Logic
function setFocusDuration(minutes) {
    let duration = minutes;

    if (minutes === 'custom') {
        const input = prompt("Bitte Fokus-Dauer in Minuten eingeben:", "30");
        if (!input) return; // Cancelled
        duration = parseInt(input);
        if (isNaN(duration) || duration <= 0) {
            alert("Ungültige Eingabe!");
            return;
        }
    }

    // Update Settings
    state.settings.focusLength = duration;
    saveData();

    // Reset Timer with new duration
    clearInterval(state.focus.interval);
    state.focus.active = false;
    state.focus.remainingSeconds = duration * 60;
    state.focus.totalSeconds = duration * 60;

    updateFocusDisplay();
    updateFocusTheme(); // Reset UI state
}

function setFocusReason(reason) {
    // Update state
    state.focus.reason = reason;
    saveData();

    // Update UI theme (colors)
    updateFocusTheme();

    // Update button highlighting
    const buttons = document.querySelectorAll('.focus-reason-btn');
    buttons.forEach(btn => {
        btn.classList.remove('ring-2', 'ring-offset-2', 'ring-offset-slate-900');
        btn.classList.remove('ring-indigo-400', 'ring-emerald-400', 'ring-violet-400', 'ring-amber-400');
    });

    // Highlight selected button
    const selectedBtn = document.getElementById(`focus-reason-${reason}`);
    if (selectedBtn) {
        const colorMap = {
            'concentration': 'ring-indigo-400',
            'learning': 'ring-emerald-400',
            'deep_work': 'ring-violet-400',
            'reading': 'ring-amber-400'
        };
        selectedBtn.classList.add('ring-2', 'ring-offset-2', 'ring-offset-slate-900', colorMap[reason]);
    }
}

const FOCUS_THEMES = {
    concentration: { color: 'indigo', icon: 'zap' },
    learning: { color: 'emerald', icon: 'book-open' },
    deep_work: { color: 'violet', icon: 'anchor' },
    reading: { color: 'amber', icon: 'coffee' }
};

function updateFocusTheme() {
    // Get reason from state
    const reason = state.focus.reason || 'concentration';
    const theme = FOCUS_THEMES[reason] || FOCUS_THEMES.concentration;
    const color = theme.color;

    // Update Timer Display Text Color
    const timerDisplay = document.getElementById('focus-timer-display');
    if (timerDisplay) {
        // Remove all possible text colors
        timerDisplay.classList.remove('text-indigo-400', 'text-emerald-400', 'text-violet-400', 'text-amber-400');
        timerDisplay.classList.add(`text-${color}-400`);
        // Update Glow
        timerDisplay.style.textShadow = `0 0 20px var(--color-${color}-400)`;
        // Note: Tailwind arbitrary values support needed for var, but let's stick to standard classes for now:
        // We can just set the style directly for the glow if needed, or rely on text color.
    }

    // Update Toggle Button Color (if inactive, it's the theme color. If active, it's typically "Stop" or "Pause")
    const btn = document.getElementById('btn-focus-toggle');
    if (btn) {
        const isActive = state.focus.active;
        const icon = btn.querySelector('i');

        // Add null check for icon
        if (!icon) return;

        // Remove old bg classes
        btn.classList.remove('bg-indigo-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500', 'hover:bg-indigo-400', 'hover:bg-emerald-400', 'hover:bg-violet-400', 'hover:bg-amber-400');

        if (isActive) {
            // Active state: Show "Pause" (maybe standardized color or keep theme?)
            // Let's keep theme color but maybe Pulse?
            // Or typically "Stop/Pause" is Amber/Red? 
            // Previous code used Amber for Active. Let's make it consistent:
            // Active = Amber (Pause), Inactive = Theme Color (Start)

            // Actually, "Pause" usually implies waiting.
            // Let's stick to: Green/Theme = Go, Amber/Red = Stop?
            // Let's use:
            // Running: Button is "Pause" (Yellow/Amber)
            // Stopped: Button is "Play" (Theme Color)

            btn.classList.add('bg-slate-700', 'hover:bg-slate-600'); // Neutral for pause? Or Amber?
            // Revert to previous logic: Active = Amber (Pause action)
            btn.classList.add('bg-amber-500', 'hover:bg-amber-400');
            icon.setAttribute('data-lucide', 'pause');
        } else {
            // Inactive: Show "Play" (Theme Color)
            btn.classList.add(`bg-${color}-500`, `hover:bg-${color}-400`);
            icon.setAttribute('data-lucide', 'play');
        }
        lucide.createIcons();
    }
}

function toggleFocusTimer() {
    const btn = document.getElementById('btn-focus-toggle');
    if (!btn) return;

    if (state.focus.active) {
        // Pause
        clearInterval(state.focus.interval);
        state.focus.active = false;
        updateAppBadge(0); // Clear badge on pause
    } else {
        // Start
        state.focus.active = true;
        state.focus.interval = setInterval(tickFocus, 1000);
        updateAppBadge(Math.floor(state.focus.remainingSeconds / 60));
    }

    updateFocusTheme(); // Re-render button state
}

function resetFocusTimer() {
    clearInterval(state.focus.interval);
    state.focus.active = false;
    state.focus.remainingSeconds = state.settings.focusLength * 60;
    state.focus.totalSeconds = state.focus.remainingSeconds;

    updateFocusDisplay();
    updateAppBadge(0); // Clear badge on reset

    // Reset Icon
    const btn = document.getElementById('btn-focus-toggle');
    if (btn) {
        const icon = btn.querySelector('i');
        icon.setAttribute('data-lucide', 'play');
        btn.classList.remove('bg-amber-500', 'hover:bg-amber-400');
        btn.classList.add('bg-indigo-500', 'hover:bg-indigo-400');
        lucide.createIcons();
    }
}

function tickFocus() {
    if (state.focus.remainingSeconds > 0) {
        state.focus.remainingSeconds--;
        updateFocusDisplay();

        // Update Badge every minute
        if (state.focus.remainingSeconds % 60 === 0) {
            updateAppBadge(Math.floor(state.focus.remainingSeconds / 60));
        }
    } else {
        // Finished
        clearInterval(state.focus.interval);
        state.focus.active = false;
        updateAppBadge(0); // Clear badge on finish

        // Notify
        sendNotification("Fokus beendet!", "Zeit für eine Pause.");
        if (!("Notification" in window && Notification.permission === "granted")) {
            alert("Fokus Zeit beendet!");
        }

        resetFocusTimer();
    }
}

function updateFocusDisplay() {
    const el = document.getElementById('focus-timer-display');
    if (!el) return;

    const m = Math.floor(state.focus.remainingSeconds / 60);
    const s = state.focus.remainingSeconds % 60;
    el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Priority Tasks (Three-Star System)
function savePriorityTask(index, text) {
    if (index >= 0 && index < 3) {
        state.priorityTasks[index].text = text;
        updatePriorityTaskUI(index);
        updateFocusLockUI(); // Re-check if we can unlock focus button
        saveData();
    }
}

function togglePriorityTask(index) {
    if (index >= 0 && index < 3) {
        state.priorityTasks[index].completed = !state.priorityTasks[index].completed;
        updatePriorityTaskUI(index);
        saveData();
    }
}

function updatePriorityTaskUI(index) {
    const button = document.getElementById(`star-btn-${index}`);
    const input = document.getElementById(`priority-task-${index}`);

    if (!button || !input) return;

    const task = state.priorityTasks[index];

    // Handle Button State (Star vs Check)
    if (task.completed) {
        button.classList.remove('empty');
        button.classList.add('bg-amber-500/20', 'border-amber-500/60');
        button.innerHTML = '<i data-lucide="check" class="w-8 h-8 text-amber-500"></i>';
        input.classList.add('line-through', 'text-slate-500');
    } else {
        button.classList.remove('bg-amber-500/20', 'border-amber-500/60');

        if (task.text && task.text.trim() !== '') {
            button.classList.remove('empty');
            button.innerHTML = '<i data-lucide="star" class="w-8 h-8 text-amber-500/40"></i>';
        } else {
            button.classList.add('empty');
            button.innerHTML = '<i data-lucide="star" class="w-8 h-8 text-amber-500/10"></i>';
        }

        input.classList.remove('line-through', 'text-slate-500');
    }

    lucide.createIcons();
}

function updateFocusLockUI(showAlert = false) {
    const focusBtn = document.getElementById('btn-dashboard-focus');
    const lockMsg = document.getElementById('focus-lock-msg');
    const subtitle = document.getElementById('focus-btn-subtitle');

    if (!focusBtn || !lockMsg || !subtitle) return;

    const setPriorities = state.priorityTasks.filter(t => t.text && t.text.trim() !== '').length;
    const isLocked = state.userMode === 'child' && setPriorities < 3;

    if (isLocked) {
        focusBtn.classList.add('btn-blocked');
        lockMsg.classList.remove('hidden');
        subtitle.classList.add('hidden');

        if (showAlert) {
            // Smoothly scroll to priorities if someone clicks while locked
            document.querySelector('.glass-card.border-b-4.border-amber-500\\/20').scrollIntoView({ behavior: 'smooth' });

            // Temporary flash effect on empty stars
            document.querySelectorAll('.priority-star.empty').forEach(el => {
                el.style.transform = 'scale(1.1)';
                setTimeout(() => el.style.transform = 'scale(1)', 300);
            });
        }
    } else {
        focusBtn.classList.remove('btn-blocked');
        lockMsg.classList.add('hidden');
        subtitle.classList.remove('hidden');
    }
}

function loadPriorityTasks() {
    for (let i = 0; i < 3; i++) {
        const input = document.getElementById(`priority-task-${i}`);
        if (input && state.priorityTasks[i]) {
            input.value = state.priorityTasks[i].text;
            updatePriorityTaskUI(i);
        }
    }
}

// Dragon Slayer Mode (Eat the Frog)
function isFirstSessionToday() {
    const today = new Date().toISOString().split('T')[0];

    // Check if we have any completed sessions today
    const todaySessions = state.focus.completedSessions.filter(timestamp => {
        const sessionDate = new Date(timestamp).toISOString().split('T')[0];
        return sessionDate === today;
    });

    return todaySessions.length === 0;
}

function updateDragonSlayerBadge() {
    const badge = document.getElementById('dragon-slayer-badge');
    if (!badge) return;

    if (isFirstSessionToday() && !state.focus.active) {
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

// Silent Room Mode (Fullscreen Focus)
function toggleSilentRoom() {
    state.silentRoomActive = !state.silentRoomActive;
    const overlay = document.getElementById('silent-room-overlay');

    if (!overlay) return;

    if (state.silentRoomActive) {
        // Enter Silent Room
        overlay.classList.remove('hidden');
        updateSilentRoomDisplay();

        // Request fullscreen (optional, may fail on some browsers)
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log('Fullscreen not available:', err);
            });
        }
    } else {
        // Exit Silent Room
        overlay.classList.add('hidden');

        // Exit fullscreen
        if (document.fullscreenElement) {
            document.exitFullscreen();
        }
    }
}

function updateSilentRoomDisplay() {
    const timer = document.getElementById('silent-room-timer');
    const session = document.getElementById('silent-room-session');

    if (timer) {
        const m = Math.floor(state.focus.remainingSeconds / 60);
        const s = state.focus.remainingSeconds % 60;
        timer.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    if (session) {
        const preset = FOCUS_PRESETS[state.focus.activePreset];
        const current = state.focus.currentSession + 1;
        const total = preset.sessions;
        const presetName = preset.name || 'Klassik';
        session.textContent = `Session ${current}/${total} · ${presetName}`;
    }
}

// ESC key handler for Silent Room
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.silentRoomActive) {
        toggleSilentRoom();
    }
});// Kids Gamification Logic (Confetti, Stars, Treasure Chest)
function launchConfetti() {
    const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4caf50', '#8bc34a', '#cddc39', '#ffeb3b', '#ffc107', '#ff9800', '#ff5722'];

    for (let i = 0; i < 100; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = Math.random() * 100 + 'vw';
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
        piece.style.animation = `fall ${Math.random() * 3 + 2}s linear forwards`;
        document.body.appendChild(piece);

        // Remove after animation
        setTimeout(() => piece.remove(), 5000);
    }
}

function updateStarCounterUI() {
    const el = document.getElementById('focus-star-count');
    if (el) {
        el.textContent = state.focus.stars || 0;
        el.parentElement.classList.add('animate-bounce');
        setTimeout(() => el.parentElement.classList.remove('animate-bounce'), 1000);
    }
}

function showTreasureChest() {
    const overlay = document.getElementById('treasure-chest-overlay');
    const chest = document.getElementById('treasure-chest');
    const reward = document.getElementById('reward-display');

    if (!overlay || !chest || !reward) return;

    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
    setTimeout(() => {
        overlay.style.opacity = '1';
        overlay.style.pointerEvents = 'auto';
    }, 10);

    chest.classList.remove('hidden');
    reward.classList.add('hidden');
}

function openTreasureChest() {
    const chest = document.getElementById('treasure-chest');
    const reward = document.getElementById('reward-display');
    const emoji = document.getElementById('reward-emoji');

    if (!chest || !reward || !emoji) return;

    // Rewards pool
    const rewards = ['🦖', '🍦', '🚀', '🦄', '🎮', '🍕', '🦁', '🍭', '🎨', '⚽', '🎸', '🍩'];
    const randomReward = rewards[Math.floor(Math.random() * rewards.length)];

    chest.classList.add('hidden');
    reward.classList.remove('hidden');
    emoji.textContent = randomReward;

    // Add star
    state.focus.stars = (state.focus.stars || 0) + 1;
    updateStarCounterUI();
    saveData();

    // Sound effect (optional if we had a coin sound)
    const sound = document.getElementById('break-sound');
    if (sound) sound.play();
}

// Focus Extensions: Dynamic Checklists & Bubbles
const CHECKLIST_POOLS = {
    klassik: [
        { text: "Schreibtisch frei? 🧹", icon: "trash-2" },
        { text: "Nachrichten aus? 🔕", icon: "bell-off" },
        { text: "Licht & Luft okay? 🌿", icon: "wind" },
        { text: "Sitzposition geprüft? 🪑", icon: "user-check" },
        { text: "Wasser bereit? 💧", icon: "droplets" }
    ],
    power: [
        { text: "Schlimmste Aufgabe gewählt? 🐉", icon: "target" },
        { text: "Timer im Blick? ⏱️", icon: "timer" },
        { text: "Keine Ausreden mehr? 🚫", icon: "x-circle" },
        { text: "Belohnung nachher klar? ☕", icon: "gift" },
        { text: "Tief durchgeatmet? 🌬️", icon: "activity" }
    ],
    kids: [
        { text: "Raketentreibstoff getrunken? 🥛", icon: "rocket" },
        { text: "Stifte gespitzt? ✏️", icon: "edit-3" },
        { text: "Sitzkissen gemütlich? ☁️", icon: "tent" },
        { text: "Stör-Geister vertrieben? 👻", icon: "ghost" },
        { text: "Bereit zum Flitzen? ⚡", icon: "zap" }
    ]
};

function renderDynamicChecklist() {
    const container = document.getElementById('focus-checklist-bubbles');
    if (!container) return;

    const presetId = state.focus.activePreset || 'klassik';
    const pool = CHECKLIST_POOLS[presetId] || CHECKLIST_POOLS.klassik;

    // Shuffle and pick 3
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    state.activeChecklist = shuffled.slice(0, 3).map((item, idx) => ({
        ...item,
        id: idx,
        active: false
    }));

    // Render Bubbles
    container.innerHTML = state.activeChecklist.map((item, idx) => `
        <button onclick="toggleChecklistBubble(${idx})" 
            id="bubble-${idx}"
            class="bubble-item flex flex-col items-center gap-2 p-4 glass-card transition-all group scale-90 hover:scale-100">
            <div class="bubble-icon-bg w-12 h-12 rounded-full flex items-center justify-center bg-slate-800 text-slate-500 group-hover:text-slate-300 transition-colors">
                <i data-lucide="${item.icon}" class="w-6 h-6"></i>
            </div>
            <span class="text-[10px] uppercase font-bold tracking-tighter text-slate-500 text-center max-w-[80px] leading-tight group-hover:text-slate-400">
                ${item.text}
            </span>
        </button>
    `).join('');

    lucide.createIcons();
    updateChecklistValidation();
}

function toggleChecklistBubble(index) {
    if (!state.activeChecklist[index]) return;

    state.activeChecklist[index].active = !state.activeChecklist[index].active;

    const bubble = document.getElementById(`bubble-${index}`);
    if (bubble) {
        if (state.activeChecklist[index].active) {
            bubble.classList.add('bubble-active');
            bubble.querySelector('.bubble-icon-bg').classList.replace('bg-slate-800', 'bg-indigo-500/20');
            bubble.querySelector('.bubble-icon-bg').classList.replace('text-slate-500', 'text-indigo-400');
        } else {
            bubble.classList.remove('bubble-active');
            bubble.querySelector('.bubble-icon-bg').classList.replace('bg-indigo-500/20', 'bg-slate-800');
            bubble.querySelector('.bubble-icon-bg').classList.replace('text-indigo-400', 'text-slate-500');
        }
    }

    updateChecklistValidation();
}

function updateChecklistValidation() {
    const allActive = state.activeChecklist.every(item => item.active === true);
    const playBtn = document.getElementById('focus-play-btn');

    if (playBtn) {
        if (allActive) {
            playBtn.classList.remove('btn-blocked', 'opacity-50', 'cursor-not-allowed');
            playBtn.disabled = false;
        } else {
            playBtn.classList.add('btn-blocked', 'opacity-50', 'cursor-not-allowed');
            playBtn.disabled = true;
        }
    }
}

function toggleAmbientNoise(type) {
    const audioIds = { rain: 'audio-rain', birds: 'audio-birds', waves: 'audio-waves' };
    const audioId = audioIds[type];
    const audio = document.getElementById(audioId);

    if (!audio) {
        console.error(`Audio element not found: ${audioId}`);
        return;
    }

    // If clicking same noise, stop it
    if (state.activeNoise === type) {
        audio.pause();
        state.activeNoise = null;
        console.log(`Paused ambient noise: ${type}`);
        updateNoiseUI();
        return;
    }

    // Stop any current noise
    if (state.activeNoise) {
        const prevAudioId = audioIds[state.activeNoise];
        const prevAudio = document.getElementById(prevAudioId);
        if (prevAudio) {
            prevAudio.pause();
            console.log(`Stopped previous noise: ${state.activeNoise}`);
        }
    }

    // Play new noise
    console.log(`Attempting to play: ${type} from ${audio.src}`);
    audio.currentTime = 0;

    // Some browsers require explicit load if src changed or on first play
    audio.load();

    const playPromise = audio.play();

    if (playPromise !== undefined) {
        playPromise.then(() => {
            state.activeNoise = type;
            console.log(`Successfully playing: ${type}`);
            updateNoiseUI();
        }).catch(error => {
            console.error(`Playback failed for ${type}:`, error);
            state.activeNoise = null;
            updateNoiseUI();

            // Helpful hint for user interaction requirements
            if (error.name === 'NotAllowedError') {
                console.warn('Playback blocked by browser. Please click on the page first.');
            }
        });
    }
}

function updateNoiseUI() {
    document.querySelectorAll('.noise-btn').forEach(btn => {
        btn.classList.remove('bg-indigo-500/20', 'text-indigo-400', 'ring-2', 'ring-indigo-500/50');
    });

    if (state.activeNoise) {
        const activeBtn = document.getElementById(`noise-${state.activeNoise}`);
        if (activeBtn) {
            activeBtn.classList.add('bg-indigo-500/20', 'text-indigo-400', 'ring-2', 'ring-indigo-500/50');
        }
    }
}

const MOTIVATIONAL_QUOTES = [
    "Starke Session! Du warst richtig fokussiert. 🌟",
    "Gute Arbeit! Dein Gehirn verdient eine kurze Pause. 🧠",
    "Geschafft! Ein weiterer Schritt in Richtung deiner Ziele. 🚀",
    "Fokus-Level: Experte! Zeit zum Durchatmen. ✨",
    "Hervorragend! Du hast deine Aufmerksamkeit voll im Griff. 💪",
    "Super gemacht! Jeder Fokus-Moment zählt. 🎯",
    "Das war pure Konzentration. Du bist on fire! 🔥",
    "Pause verdient! Du hast heute schon viel geschafft. 🌈"
];

function showRandomQuote() {
    const quoteContainer = document.getElementById('focus-quote-container');
    const quoteText = document.getElementById('focus-quote-text');

    if (!quoteContainer || !quoteText) return;

    const randomQuote = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
    quoteText.textContent = `"${randomQuote}"`;

    quoteContainer.classList.remove('hidden');
    setTimeout(() => {
        quoteContainer.classList.add('animate-fade-in');
    }, 10);

    // Hide after 10 seconds
    setTimeout(() => {
        quoteContainer.classList.add('hidden');
    }, 15000);
}

function closeTreasureChest() {
    const overlay = document.getElementById('treasure-chest-overlay');
    if (!overlay) return;

    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('flex');
    }, 500);
}

function updateDailyStats() {
    const todayStr = new Date().toISOString().split('T')[0];
    const todaysEntries = state.entries.filter(e => e.start.startsWith(todayStr));

    // 1. Calculate Worked Time (Net)
    let workedMinutes = 0;

    // Past entries works
    todaysEntries.forEach(e => {
        if (e.projectId !== 'break' && e.end) {
            const fc = (new Date(e.end) - new Date(e.start)) / 60000;
            workedMinutes += fc;
        }
    });

    // Active entry (if work)
    if (state.activeEntry && state.activeEntry.projectId !== 'break') {
        const diff = (new Date() - new Date(state.activeEntry.start)) / 60000;
        workedMinutes += diff;
    }

    const targetMinutes = state.settings.dailyTargetMinutes;
    const progress = Math.min((workedMinutes / targetMinutes) * 100, 100);

    // 2. Determine Start Time
    let startTimeStr = '--:--';
    const allToday = [...todaysEntries];
    if (state.activeEntry) allToday.push(state.activeEntry);

    // Sort to find earliest
    allToday.sort((a, b) => new Date(a.start) - new Date(b.start));

    if (allToday.length > 0) {
        const first = new Date(allToday[0].start);
        startTimeStr = first.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

        // 3. Calculate Estimated End Time
        const remainingMinutes = Math.max(0, targetMinutes - workedMinutes);
        const now = new Date();
        const estimatedEnd = new Date(now.getTime() + remainingMinutes * 60000);
        const endTimeStr = estimatedEnd.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

        const elEnd = document.getElementById('stats-end-time');
        if (elEnd) elEnd.textContent = endTimeStr;
    } else {
        const elEnd = document.getElementById('stats-end-time');
        if (elEnd) elEnd.textContent = '--:--';
    }

    // Update DOM
    const elProgBar = document.getElementById('stats-progress-bar');
    const elProgText = document.getElementById('stats-percentage');
    const elStart = document.getElementById('stats-start-time');
    const elTarget = document.getElementById('stats-target');

    if (elProgBar) elProgBar.style.width = `${progress}%`;
    if (elProgText) elProgText.textContent = `${Math.round(progress)}% (${Math.round(workedMinutes)}/${targetMinutes}m)`;
    if (elStart) elStart.textContent = startTimeStr;
    if (elTarget) elTarget.textContent = `${(targetMinutes / 60).toFixed(1)}h`;
}

function updateHistoryStats() {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // Helper: Get start of week (Monday)
    const getWeekStart = (date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
        return new Date(d.setDate(diff)).toISOString().split('T')[0];
    };

    // Helper: Get start of month
    const getMonthStart = (date) => {
        const d = new Date(date);
        return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
    };

    const weekStart = getWeekStart(now);
    const monthStart = getMonthStart(now);

    // Calculate Today
    let todayMinutes = 0;
    state.entries.filter(e => e.start.startsWith(todayStr)).forEach(e => {
        if (e.end && e.projectId !== 'break') {
            todayMinutes += (new Date(e.end) - new Date(e.start)) / 60000;
        }
    });
    if (state.activeEntry && state.activeEntry.projectId !== 'break') {
        todayMinutes += (new Date() - new Date(state.activeEntry.start)) / 60000;
    }

    // Calculate This Week
    let weekMinutes = 0;
    const weekDays = new Set();
    state.entries.filter(e => e.start >= weekStart).forEach(e => {
        if (e.end && e.projectId !== 'break') {
            weekMinutes += (new Date(e.end) - new Date(e.start)) / 60000;
            weekDays.add(e.start.split('T')[0]);
        }
    });
    if (state.activeEntry && state.activeEntry.projectId !== 'break') {
        weekMinutes += (new Date() - new Date(state.activeEntry.start)) / 60000;
        weekDays.add(state.activeEntry.start.split('T')[0]);
    }
    const weekAvg = weekDays.size > 0 ? weekMinutes / weekDays.size : 0;

    // Calculate This Month
    let monthMinutes = 0;
    const monthDays = new Set();
    state.entries.filter(e => e.start >= monthStart).forEach(e => {
        if (e.end && e.projectId !== 'break') {
            monthMinutes += (new Date(e.end) - new Date(e.start)) / 60000;
            monthDays.add(e.start.split('T')[0]);
        }
    });
    if (state.activeEntry && state.activeEntry.projectId !== 'break') {
        monthMinutes += (new Date() - new Date(state.activeEntry.start)) / 60000;
        monthDays.add(state.activeEntry.start.split('T')[0]);
    }
    const monthAvg = monthDays.size > 0 ? monthMinutes / monthDays.size : 0;

    // Calculate Top Activities (last 30 days)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const activityTime = {};
    state.entries.filter(e => e.start >= thirtyDaysAgo && e.end && e.projectId !== 'break').forEach(e => {
        const name = e.projectName || e.areaName || 'Unbekannt';
        const minutes = (new Date(e.end) - new Date(e.start)) / 60000;
        activityTime[name] = (activityTime[name] || 0) + minutes;
    });

    const topActivities = Object.entries(activityTime)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

    // Format time as H:MM
    const formatTime = (minutes) => {
        const h = Math.floor(minutes / 60);
        const m = Math.round(minutes % 60);
        return `${h}:${m.toString().padStart(2, '0')}`;
    };

    // Update DOM
    const elToday = document.getElementById('stats-today-hours');
    const elWeek = document.getElementById('stats-week-hours');
    const elWeekAvg = document.getElementById('stats-week-avg');
    const elMonth = document.getElementById('stats-month-hours');
    const elMonthAvg = document.getElementById('stats-month-avg');
    const elTopActivities = document.getElementById('stats-top-activities');

    if (elToday) elToday.textContent = formatTime(todayMinutes);
    if (elWeek) elWeek.textContent = formatTime(weekMinutes);
    if (elWeekAvg) elWeekAvg.textContent = formatTime(weekAvg);
    if (elMonth) elMonth.textContent = formatTime(monthMinutes);
    if (elMonthAvg) elMonthAvg.textContent = formatTime(monthAvg);

    if (elTopActivities) {
        if (topActivities.length === 0) {
            elTopActivities.innerHTML = '<div class="text-slate-500">Keine Daten</div>';
        } else {
            elTopActivities.innerHTML = topActivities.map(([name, minutes]) =>
                `<div class="flex justify-between items-center text-slate-300">
                    <span class="truncate">${name}</span>
                    <span class="font-mono text-slate-400 ml-2">${formatTime(minutes)}</span>
                </div>`
            ).join('');
        }
    }
}

function renderHistoryList() {
    const list = document.getElementById('history-list');
    if (!list) return;

    list.innerHTML = '';

    // Combine active entry and saved entries
    const allEntries = [...state.entries];
    if (state.activeEntry) {
        allEntries.push(state.activeEntry);
    }

    // Sort by start time (newest first)
    allEntries.sort((a, b) => new Date(b.start) - new Date(a.start));

    // Only show for today in the tracker view
    const todayStr = new Date().toISOString().split('T')[0];
    const displayEntries = allEntries.filter(e => e.start.startsWith(todayStr)).slice(0, 5); // Max 5 recent

    if (displayEntries.length === 0) {
        list.innerHTML = '<div class="text-center py-4 text-slate-500 text-xs">Keine Einträge für heute</div>';
        return;
    }

    displayEntries.forEach(entry => {
        const start = new Date(entry.start);
        const end = entry.end ? new Date(entry.end) : new Date();
        const diff = end - start;
        const mins = Math.floor(diff / 60000);
        const hrs = (mins / 60).toFixed(1);

        // Find project color
        const areaId = entry.areaId || entry.projectId;
        const areaColor = state.projects.find(p => p.id === areaId)?.color || 'indigo';
        const areaName = entry.areaName || state.projects.find(p => p.id === areaId)?.name || 'Bereich';
        const activityName = entry.projectName || entry.projectId;

        const div = document.createElement('div');
        div.className = `glass-card p-4 flex items-center justify-between border-l-4 border-${areaColor}-500 hover:bg-white/5 transition-colors cursor-pointer group`;
        div.innerHTML = `
            <div>
                <div class="flex items-center gap-2 mb-1">
                    <span class="text-xs font-bold text-white uppercase tracking-wider">${activityName}</span>
                    <span class="text-[10px] text-slate-500">•</span>
                    <span class="text-[10px] text-slate-400 capitalize">${areaName}</span>
                </div>
                <div class="text-[10px] text-slate-500 font-mono">
                    ${start.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} - ${entry.end ? new Date(entry.end).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : 'läuft...'}
                </div>
            </div>
            <div class="text-right">
                <div class="text-lg font-bold text-white">${hrs}h</div>
                <div class="text-[10px] text-slate-500">${mins} min ${!entry.end ? ' (aktiv)' : ''}</div>
            </div>
        `;
        list.appendChild(div);
    });
}

// --- Manual Entry Logic ---

function openManualEntryModal() {
    const modal = document.getElementById('modal-manual-entry');
    if (!modal) return;

    // Set default date to today
    const dateInput = document.getElementById('manual-date');
    if (dateInput) {
        dateInput.value = new Date().toISOString().split('T')[0];
    }

    // Populate project select
    const projSelect = document.getElementById('manual-project');
    if (projSelect) {
        projSelect.innerHTML = '<option value="">Bereich wählen...</option>';
        state.projects.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = p.name;
            projSelect.appendChild(opt);
        });
    }

    // Populate activity select
    const actSelect = document.getElementById('manual-activity');
    if (actSelect) {
        actSelect.innerHTML = '<option value="">Projekt / Aktivität...</option>';
        if (state.activities) {
            state.activities.forEach(a => {
                const opt = document.createElement('option');
                opt.value = a.id;
                opt.textContent = a.name;
                actSelect.appendChild(opt);
            });
        }
    }

    modal.classList.remove('hidden');
}

function closeManualEntryModal() {
    const modal = document.getElementById('modal-manual-entry');
    if (modal) modal.classList.add('hidden');
}

function saveManualEntry(event) {
    event.preventDefault();

    const date = document.getElementById('manual-date').value;
    const start = document.getElementById('manual-start').value;
    const end = document.getElementById('manual-end').value;
    const areaId = document.getElementById('manual-project').value;
    const activityId = document.getElementById('manual-activity').value;
    const note = document.getElementById('manual-note').value;

    if (!date || !start || !end || !areaId || !activityId) {
        alert("Bitte alle Pflichtfelder ausfüllen!");
        return;
    }

    const startTimeStr = `${date}T${start}:00`;
    const endTimeStr = `${date}T${end}:00`;

    const startObj = new Date(startTimeStr);
    const endObj = new Date(endTimeStr);

    if (endObj <= startObj) {
        alert("Endzeit muss nach Startzeit liegen!");
        return;
    }

    const areaSelect = document.getElementById('manual-project');
    const activitySelect = document.getElementById('manual-activity');

    const areaName = areaSelect.options[areaSelect.selectedIndex].text;
    const activityName = activitySelect.options[activitySelect.selectedIndex].text;

    const newEntry = {
        id: Date.now().toString(),
        areaId,
        areaName,
        projectId: activityId,
        projectName: activityName,
        start: startTimeStr,
        end: endTimeStr,
        description: note || ''
    };

    state.entries.push(newEntry);
    saveData();
    closeManualEntryModal();

    // Reset form
    document.getElementById('form-manual-entry').reset();

    // Update UI
    renderUI();
    if (typeof updateHistoryStats === 'function') updateHistoryStats();
    if (typeof updateVisualizations === 'function') updateVisualizations();
    if (typeof renderCalendar === 'function') renderCalendar();

    alert("Eintrag erfolgreich gespeichert!");
}
// Gamification: Levels, XP & Streaks
const LEVELS = [
    { name: "Novize 🧑‍🎓", minXP: 0 },
    { name: "Fokus-Schüler 📚", minXP: 300 },
    { name: "Konzentrations-Künstler 🎨", minXP: 1200 },
    { name: "Deep-Work-Pro 🚀", minXP: 6000 },
    { name: "Fokus-Meister 🧠", minXP: 15000 },
    { name: "Zen-Großmeister 🧘", minXP: 30000 }
];

function calculateGamificationStats() {
    let totalMinutes = 0;
    const focusEntries = state.entries.filter(e => e.projectId !== 'break' && e.end);

    // XP Calculation (1 Min = 1 XP)
    focusEntries.forEach(e => {
        totalMinutes += (new Date(e.end) - new Date(e.start)) / 60000;
    });

    // Level Calculation
    let currentLevel = LEVELS[0];
    let nextLevel = LEVELS[1];

    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (totalMinutes >= LEVELS[i].minXP) {
            currentLevel = LEVELS[i];
            nextLevel = LEVELS[i + 1] || null;
            break;
        }
    }

    // Streak Calculation
    const dates = [...new Set(focusEntries.map(e => e.start.split('T')[0]))].sort().reverse();
    let streak = 0;
    let today = new Date().toISOString().split('T')[0];
    let yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    // Check if streak is still alive (worked today or yesterday)
    if (dates.length > 0 && (dates[0] === today || dates[0] === yesterday)) {
        streak = 1;
        for (let i = 0; i < dates.length - 1; i++) {
            const d1 = new Date(dates[i]);
            const d2 = new Date(dates[i + 1]);
            const diff = (d1 - d2) / (1000 * 60 * 60 * 24);

            if (diff === 1) {
                streak++;
            } else {
                break;
            }
        }
    }

    return { totalMinutes, currentLevel, nextLevel, streak };
}

function updateGamificationUI() {
    const stats = calculateGamificationStats();

    // Update Level UI
    const nameEl = document.getElementById('user-level-name');
    const xpEl = document.getElementById('user-level-xp');
    const barEl = document.getElementById('user-level-bar');

    if (nameEl) nameEl.textContent = stats.currentLevel.name;

    if (xpEl && barEl) {
        if (stats.nextLevel) {
            const currentXP = Math.floor(stats.totalMinutes);
            const range = stats.nextLevel.minXP - stats.currentLevel.minXP;
            const progress = currentXP - stats.currentLevel.minXP;
            const percent = (progress / range) * 100;

            xpEl.textContent = `${currentXP} / ${stats.nextLevel.minXP} Min`;
            barEl.style.width = `${percent}%`;
        } else {
            xpEl.textContent = `${Math.floor(stats.totalMinutes)} Min (Max Level)`;
            barEl.style.width = '100%';
        }
    }

    // Update Streak UI
    const streakEl = document.getElementById('user-streak-count');
    if (streakEl) {
        streakEl.textContent = stats.streak;
        // Animated effect if streak > 0
        if (stats.streak > 0) {
            streakEl.parentElement.parentElement.classList.add('animate-pulse');
        }
    }
}
