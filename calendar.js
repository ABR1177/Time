// Calendar State
let calendarState = {
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear()
};

function initCalendar() {
    renderCalendar();
}

function previousMonth() {
    calendarState.currentMonth--;
    if (calendarState.currentMonth < 0) {
        calendarState.currentMonth = 11;
        calendarState.currentYear--;
    }
    renderCalendar();
}

function nextMonth() {
    calendarState.currentMonth++;
    if (calendarState.currentMonth > 11) {
        calendarState.currentMonth = 0;
        calendarState.currentYear++;
    }
    renderCalendar();
}

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const monthYearEl = document.getElementById('cal-month-year');

    if (!grid || !monthYearEl) return;

    const year = calendarState.currentYear;
    const month = calendarState.currentMonth;

    // Update header
    const monthNames = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
        'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    monthYearEl.textContent = `${monthNames[month]} ${year}`;

    // Get first day of month (0 = Sunday, 1 = Monday, etc.)
    const firstDay = new Date(year, month, 1).getDay();
    // Adjust so Monday = 0
    const firstDayAdjusted = firstDay === 0 ? 6 : firstDay - 1;

    // Get number of days in month
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Calculate work hours for each day
    const dayHours = {};
    state.entries.forEach(entry => {
        if (!entry.end || entry.projectId === 'break') return;

        const entryDate = new Date(entry.start);
        if (entryDate.getMonth() === month && entryDate.getFullYear() === year) {
            const day = entryDate.getDate();
            const minutes = (new Date(entry.end) - new Date(entry.start)) / 60000;
            dayHours[day] = (dayHours[day] || 0) + minutes;
        }
    });

    // Include active entry if it's in current month
    if (state.activeEntry && state.activeEntry.projectId !== 'break') {
        const activeDate = new Date(state.activeEntry.start);
        if (activeDate.getMonth() === month && activeDate.getFullYear() === year) {
            const day = activeDate.getDate();
            const minutes = (new Date() - new Date(state.activeEntry.start)) / 60000;
            dayHours[day] = (dayHours[day] || 0) + minutes;
        }
    }

    // Clear grid
    grid.innerHTML = '';

    // Add empty cells for days before month starts
    for (let i = 0; i < firstDayAdjusted; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'aspect-square';
        grid.appendChild(emptyCell);
    }

    // Add day cells
    const today = new Date();
    const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;

    for (let day = 1; day <= daysInMonth; day++) {
        const hours = (dayHours[day] || 0) / 60;
        const isToday = isCurrentMonth && today.getDate() === day;

        // Determine color based on hours worked
        let bgColor = 'bg-slate-800/50'; // No work
        let textColor = 'text-slate-500';

        if (hours > 0) {
            if (hours >= 8) {
                bgColor = 'bg-emerald-500/30';
                textColor = 'text-emerald-300';
            } else if (hours >= 6) {
                bgColor = 'bg-indigo-500/30';
                textColor = 'text-indigo-300';
            } else if (hours >= 3) {
                bgColor = 'bg-amber-500/30';
                textColor = 'text-amber-300';
            } else {
                bgColor = 'bg-slate-600/30';
                textColor = 'text-slate-300';
            }
        }

        const dayCell = document.createElement('div');
        dayCell.className = `aspect-square flex flex-col items-center justify-center rounded-lg ${bgColor} ${textColor} hover:bg-white/10 transition-all cursor-pointer relative group`;

        if (isToday) {
            dayCell.classList.add('ring-2', 'ring-indigo-400', 'ring-offset-1', 'ring-offset-slate-900');
        }

        dayCell.innerHTML = `
            <div class="text-sm font-bold">${day}</div>
            ${hours > 0 ? `<div class="text-[10px] opacity-75">${hours.toFixed(1)}h</div>` : ''}
        `;

        // Tooltip on hover
        if (hours > 0) {
            dayCell.title = `${day}. ${monthNames[month]}: ${hours.toFixed(1)} Stunden`;
        }

        grid.appendChild(dayCell);
    }

    // Re-render lucide icons
    lucide.createIcons();
}
