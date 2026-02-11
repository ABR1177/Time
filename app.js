// State
let state = {
    projects: [], // Now "Bereiche"
    activities: [], // New "Pojekte/Aktivitäten"
    entries: [],
    activeEntry: null,
    templates: [],
    focus: {
        active: false,
        remainingSeconds: 30 * 60,
        totalSeconds: 30 * 60,
        interval: null,
        reason: 'concentration'
    },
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
    loadData();
    if (state.projects.length === 0) initDefaultProjects();
    if (!state.activities || state.activities.length === 0) initDefaultActivities();
    if (state.templates.length === 0) initDefaultTemplates();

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
            id: crypto.randomUUID(),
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

function switchView(viewId) {
    // Hide all views (simple approach for now, assuming view-tracker, view-settings etc.)
    ['tracker-card', 'view-settings'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });

    if (viewId === 'settings') {
        document.getElementById('view-settings').classList.remove('hidden');
    } else if (viewId === 'tracker') {
        document.getElementById('tracker-card').classList.remove('hidden');
    }
    // ... handle other views
}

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
        console.log("Settings button found, attaching listener");
        btnSettings.addEventListener('click', () => {
            console.log("Settings button clicked");
            switchView('settings');
        });
    } else {
        console.error("Settings button NOT found during init");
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
        id: crypto.randomUUID(),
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
    } else {
        // Start
        state.focus.active = true;
        state.focus.interval = setInterval(tickFocus, 1000);
    }

    updateFocusTheme(); // Re-render button state
}

function resetFocusTimer() {
    clearInterval(state.focus.interval);
    state.focus.active = false;
    state.focus.remainingSeconds = state.settings.focusLength * 60;
    state.focus.totalSeconds = state.focus.remainingSeconds;

    updateFocusDisplay();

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
    } else {
        // Finished
        clearInterval(state.focus.interval);
        state.focus.active = false;

        // Notify
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification("Fokus beendet!", { body: "Zeit für eine Pause." });
        } else {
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
    el.textContent = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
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

function switchView(viewId) {
    console.log("Switching to view:", viewId);

    // Hide all main views
    const views = ['view-tracker', 'view-settings', 'view-focus', 'view-history'];
    views.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });

    // Determine target ID
    let targetId = '';

    if (viewId === 'tracker') targetId = 'view-tracker';
    else if (viewId === 'focus') targetId = 'view-focus';
    else if (viewId === 'settings') targetId = 'view-settings';
    else if (viewId === 'history') targetId = 'view-history';

    // Show target
    if (targetId) {
        const el = document.getElementById(targetId);
        if (el) el.classList.remove('hidden');
    }

    // Update Navigation highlighting using IDs
    const navMap = {
        'tracker': 'nav-tracker',
        'focus': 'nav-focus',
        'history': 'nav-history'
    };

    // Remove active class from all nav buttons
    Object.values(navMap).forEach(navId => {
        const btn = document.getElementById(navId);
        if (btn) {
            btn.classList.remove('active');
            // Reset colors to default (slate)
            const icon = btn.querySelector('.icon-container');
            const text = btn.querySelector('span');
            if (icon) {
                icon.classList.remove('bg-indigo-500/20', 'text-indigo-400', 'text-emerald-400', 'text-amber-400');
                icon.classList.add('text-slate-500');
            }
            if (text) {
                text.classList.remove('text-indigo-400', 'text-emerald-400', 'text-amber-400');
                text.classList.add('text-slate-500');
            }
        }
    });

    // Add active class to current nav button
    const activeNavId = navMap[viewId];
    if (activeNavId) {
        const activeBtn = document.getElementById(activeNavId);
        if (activeBtn) {
            activeBtn.classList.add('active');
            const icon = activeBtn.querySelector('.icon-container');
            const text = activeBtn.querySelector('span');

            // Apply appropriate color based on view
            if (viewId === 'tracker') {
                if (icon) {
                    icon.classList.remove('text-slate-500');
                    icon.classList.add('bg-indigo-500/20', 'text-indigo-400');
                }
                if (text) {
                    text.classList.remove('text-slate-500');
                    text.classList.add('text-indigo-400');
                }
            } else if (viewId === 'focus') {
                if (icon) {
                    icon.classList.remove('text-slate-500');
                    icon.classList.add('text-amber-400');
                }
                if (text) {
                    text.classList.remove('text-slate-500');
                    text.classList.add('text-amber-400');
                }
            } else if (viewId === 'history') {
                if (icon) {
                    icon.classList.remove('text-slate-500');
                    icon.classList.add('text-emerald-400');
                }
                if (text) {
                    text.classList.remove('text-slate-500');
                    text.classList.add('text-emerald-400');
                }
            }
        }
    }

    // Re-render UI if switching to tracker
    if (viewId === 'tracker') {
        renderUI();
    }

    // Update visualizations if switching to history
    if (viewId === 'history') {
        updateHistoryStats();
        updateVisualizations();
        renderCalendar();
    }

    // Update focus theme if switching to focus
    if (viewId === 'focus') {
        updateFocusTheme();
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
