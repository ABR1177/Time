// Focus Preset Management Functions
// These functions handle Pomodoro-style focus sessions with breaks

function selectFocusPreset(presetId) {
    if (!FOCUS_PRESETS[presetId]) return;

    const preset = FOCUS_PRESETS[presetId];
    state.focus.activePreset = presetId;
    state.focus.remainingSeconds = preset.workDuration;
    state.focus.totalSeconds = preset.workDuration;
    state.focus.currentSession = 0;
    state.focus.completedSessions = [];
    state.focus.isBreak = false;

    // Sync inputs if custom
    if (presetId === 'custom') {
        const totalSecs = FOCUS_PRESETS.custom.workDuration;
        const h = Math.floor(totalSecs / 3600);
        const m = Math.floor((totalSecs % 3600) / 60);
        const hoursInput = document.getElementById('custom-focus-hours');
        const minsInput = document.getElementById('custom-focus-minutes');
        if (hoursInput) hoursInput.value = h;
        if (minsInput) minsInput.value = m;
    }

    // Update UI
    updateFocusPresetUI();
    updateFocusTimerDisplay();
    if (typeof renderDynamicChecklist === 'function') {
        renderDynamicChecklist();
    }
    if (typeof updateStarCounterUI === 'function') {
        updateStarCounterUI();
    }
    saveData();
}

function updateFocusPresetUI() {
    // Update preset button highlighting
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    const activeBtn = document.getElementById(`preset-${state.focus.activePreset}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }

    // Toggle Custom Duration Panel
    const customPanel = document.getElementById('custom-duration-panel');
    if (customPanel) {
        if (state.focus.activePreset === 'custom') {
            customPanel.classList.remove('hidden');
        } else {
            customPanel.classList.add('hidden');
        }
    }

    // Update session counter
    const preset = FOCUS_PRESETS[state.focus.activePreset];
    const sessionCounter = document.getElementById('focus-session-counter');
    if (sessionCounter && preset) {
        const current = state.focus.currentSession + 1;
        const total = preset.sessions;
        sessionCounter.textContent = `Session ${current}/${total}`;
    }

    // Update Kid Visual & Title
    const isKids = state.focus.activePreset === 'kids';
    const isCustom = state.focus.activePreset === 'custom';
    const kidVisual = document.getElementById('kid-visual');
    const checklistTitle = document.getElementById('checklist-title');

    if (kidVisual) {
        isKids ? kidVisual.classList.remove('hidden') : kidVisual.classList.add('hidden');
    }

    if (checklistTitle) {
        if (isKids) {
            checklistTitle.textContent = "Vorbereitung: Flitzer-Check! 🚀";
        } else if (state.focus.activePreset === 'power') {
            checklistTitle.textContent = "Vorbereitung: Drachentöter-Check! 🐉";
        } else if (isCustom) {
            checklistTitle.textContent = "Vorbereitung: Dein eigener Rhythmus ⏱️";
        } else {
            checklistTitle.textContent = "Vorbereitung: Leuchtende Bubbles ✨";
        }
    }
}

function applyCustomDuration() {
    const hoursInput = document.getElementById('custom-focus-hours');
    const minutesInput = document.getElementById('custom-focus-minutes');

    if (!hoursInput || !minutesInput) return;

    let h = parseInt(hoursInput.value) || 0;
    let m = parseInt(minutesInput.value) || 0;

    // Bounds check
    if (h < 0) h = 0;
    if (h > 23) h = 23;
    if (m < 0) m = 0;
    if (m > 59) m = 59;

    // Minimum 1 minute total
    if (h === 0 && m === 0) m = 1;

    const totalSeconds = (h * 3600) + (m * 60);

    // Update Preset Data (temporarily for this session)
    FOCUS_PRESETS.custom.workDuration = totalSeconds;

    // Update State
    state.focus.remainingSeconds = totalSeconds;
    state.focus.totalSeconds = totalSeconds;

    updateFocusTimerDisplay();
    updateCircularProgress();

    // Provide feedback
    const btn = event.currentTarget;
    if (btn) {
        const originalText = btn.textContent;
        btn.textContent = "Gespeichert! ✅";
        btn.classList.replace('bg-indigo-500', 'bg-emerald-500');
        setTimeout(() => {
            btn.textContent = originalText;
            btn.classList.replace('bg-emerald-500', 'bg-indigo-500');
        }, 2000);
    }

    saveData();
}

function startFocusSession() {
    if (state.focus.active) return; // Already running

    const preset = FOCUS_PRESETS[state.focus.activePreset];
    if (!preset) return;

    // If starting fresh or after break, set work duration
    if (!state.focus.isBreak && state.focus.remainingSeconds === 0) {
        state.focus.remainingSeconds = preset.workDuration;
        state.focus.totalSeconds = preset.workDuration;
    }

    state.focus.active = true;
    state.focus.paused = false;

    // Start Ambient Noise if selected
    if (state.activeNoise && typeof toggleAmbientNoise === 'function') {
        const audio = document.getElementById(`audio-${state.activeNoise}`);
        if (audio) audio.play();
    }

    // Start countdown
    state.focus.interval = setInterval(() => {
        if (state.focus.remainingSeconds > 0) {
            state.focus.remainingSeconds--;
            updateFocusTimerDisplay();
            updateCircularProgress();
        } else {
            // Session complete
            completeCurrentPhase();
        }
    }, 1000);

    updateFocusDisplay();
    saveData();
}

function pauseFocusSession() {
    if (!state.focus.active) return;

    state.focus.active = false;
    state.focus.paused = true;

    if (state.focus.interval) {
        clearInterval(state.focus.interval);
        state.focus.interval = null;
    }

    // Pause Ambient Noise
    if (state.activeNoise) {
        const audio = document.getElementById(`audio-${state.activeNoise}`);
        if (audio) audio.pause();
    }

    updateFocusDisplay();
    saveData();
}

function stopFocusSession() {
    state.focus.active = false;
    state.focus.paused = false;
    state.focus.isBreak = false;
    state.focus.currentSession = 0;

    // Stop Ambient Noise
    if (state.activeNoise) {
        const audio = document.getElementById(`audio-${state.activeNoise}`);
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
    }

    // Reset Checklist
    if (typeof state.focusChecklist !== 'undefined') {
        state.focusChecklist = { phone: false, water: false, task: false };
        // Reset HTML checkboxes
        document.querySelectorAll('#focus-checklist-container input[type="checkbox"]').forEach(cb => cb.checked = false);
        updateChecklist('', false); // Refresh play button state
    }

    if (state.focus.interval) {
        clearInterval(state.focus.interval);
        state.focus.interval = null;
    }

    const preset = FOCUS_PRESETS[state.focus.activePreset];
    state.focus.remainingSeconds = preset.workDuration;
    state.focus.totalSeconds = preset.workDuration;

    updateFocusTimerDisplay();
    updateFocusDisplay();
    updateCircularProgress();
    saveData();
}

function completeCurrentPhase() {
    const preset = FOCUS_PRESETS[state.focus.activePreset];

    // Stop timer
    if (state.focus.interval) {
        clearInterval(state.focus.interval);
        state.focus.interval = null;
    }

    state.focus.active = false;

    if (state.focus.isBreak) {
        // Break complete, ready for next session
        state.focus.isBreak = false;
        state.focus.remainingSeconds = preset.workDuration;
        state.focus.totalSeconds = preset.workDuration;

        // Show "Ready for next session" message
        showBreakComplete();
    } else {
        // Work session complete
        state.focus.completedSessions.push(Date.now());
        state.focus.currentSession++;

        // Check if we need long break
        const isLongBreak = state.focus.currentSession >= preset.sessions;
        const breakDuration = isLongBreak ? preset.longBreak : preset.breakDuration;

        // Reset session counter if long break
        if (isLongBreak) {
            state.focus.currentSession = 0;
        }

        // Start break
        state.focus.isBreak = true;
        state.focus.remainingSeconds = breakDuration;
        state.focus.totalSeconds = breakDuration;

        // Show break screen
        showBreakScreen(isLongBreak);

        // Kids Gamification Celebration
        if (typeof launchConfetti === 'function') {
            launchConfetti();
        }
        if (typeof showTreasureChest === 'function') {
            showTreasureChest();
        }

        // Show Motivational Quote
        if (typeof showRandomQuote === 'function') {
            showRandomQuote();
        }
    }

    updateFocusPresetUI();
    updateFocusTimerDisplay();
    updateCircularProgress();

    // Update Dragon Slayer Badge (hide after first session)
    if (typeof updateDragonSlayerBadge === 'function') {
        updateDragonSlayerBadge();
    }

    saveData();
}

function updateCircularProgress() {
    const circle = document.querySelector('.progress-ring-circle');
    if (!circle) return;

    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;

    const progress = state.focus.remainingSeconds / state.focus.totalSeconds;
    const offset = circumference - (progress * circumference);

    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    circle.style.strokeDashoffset = offset;
}

function showBreakScreen(isLongBreak) {
    const breakScreen = document.getElementById('focus-break-screen');
    const timerScreen = document.getElementById('focus-timer-screen');

    if (breakScreen && timerScreen) {
        timerScreen.classList.add('hidden');
        breakScreen.classList.remove('hidden');

        const breakTitle = document.getElementById('break-title');
        if (breakTitle) {
            breakTitle.textContent = isLongBreak ? 'Lange Pause! 🎉' : 'Kurze Pause! ☕';
        }
    }
}

function showBreakComplete() {
    const breakScreen = document.getElementById('focus-break-screen');
    const timerScreen = document.getElementById('focus-timer-screen');

    if (breakScreen && timerScreen) {
        breakScreen.classList.add('hidden');
        timerScreen.classList.remove('hidden');
    }
}

function updateFocusTimerDisplay() {
    const display = document.getElementById('focus-timer-display');
    if (!display) return;

    const minutes = Math.floor(state.focus.remainingSeconds / 60);
    const seconds = state.focus.remainingSeconds % 60;
    display.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    // Also update Silent Room if active
    if (state.silentRoomActive && typeof updateSilentRoomDisplay === 'function') {
        updateSilentRoomDisplay();
    }
}

