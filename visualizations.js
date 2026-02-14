function updateVisualizations() {
    update7DayChart();
    updatePieChart();
}

function update7DayChart() {
    const now = new Date();
    const days = [];

    // Get last 7 days
    for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];

        // Calculate hours for this day
        let minutes = 0;
        state.entries.filter(e => e.start.startsWith(dateStr)).forEach(e => {
            if (e.end && e.projectId !== 'break') {
                minutes += (new Date(e.end) - new Date(e.start)) / 60000;
            }
        });

        // Add active entry if today
        if (i === 0 && state.activeEntry && state.activeEntry.projectId !== 'break') {
            minutes += (new Date() - new Date(state.activeEntry.start)) / 60000;
        }

        days.push({
            date: date,
            dateStr: dateStr,
            hours: minutes / 60,
            label: date.toLocaleDateString('de-DE', { weekday: 'short' })
        });
    }

    const maxHours = Math.max(...days.map(d => d.hours), 8); // At least 8h scale

    // Render bars
    const chartContainer = document.getElementById('chart-7days');
    const labelsContainer = document.getElementById('chart-7days-labels');

    if (chartContainer) {
        chartContainer.innerHTML = days.map(day => {
            const heightPercent = maxHours > 0 ? (day.hours / maxHours) * 100 : 0;
            const isToday = day.dateStr === now.toISOString().split('T')[0];
            const color = isToday ? 'bg-indigo-500' : 'bg-indigo-500/60';

            return `
                <div class="flex-1 flex flex-col items-center gap-1 group">
                    <div class="text-[10px] text-slate-400 font-mono">${day.hours.toFixed(1)}h</div>
                    <div class="w-full ${color} rounded-t transition-all duration-300 group-hover:bg-indigo-400" 
                         style="height: ${heightPercent}%"
                         title="${day.label}: ${day.hours.toFixed(1)}h">
                    </div>
                </div>
            `;
        }).join('');
    }

    if (labelsContainer) {
        labelsContainer.innerHTML = days.map(day =>
            `<div class="flex-1 text-center">${day.label}</div>`
        ).join('');
    }
}

function updatePieChart() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Calculate time per area
    const areaTime = {};
    state.entries.filter(e => e.start >= thirtyDaysAgo && e.end && e.projectId !== 'break').forEach(e => {
        const area = e.areaName || 'Unbekannt';
        const minutes = (new Date(e.end) - new Date(e.start)) / 60000;
        areaTime[area] = (areaTime[area] || 0) + minutes;
    });

    const total = Object.values(areaTime).reduce((sum, val) => sum + val, 0);
    if (total === 0) {
        // No data
        const pieChart = document.getElementById('pie-chart');
        const pieLegend = document.getElementById('pie-legend');
        if (pieChart) pieChart.style.background = 'conic-gradient(#374151 0deg, #374151 360deg)';
        if (pieLegend) pieLegend.innerHTML = '<div class="text-slate-500">Keine Daten</div>';
        return;
    }

    // Sort by time
    const areas = Object.entries(areaTime).sort((a, b) => b[1] - a[1]);

    // Color palette
    const colors = ['#6366f1', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

    // Build conic gradient
    let currentDeg = 0;
    const gradientStops = [];
    const legendItems = [];

    areas.forEach(([area, minutes], index) => {
        const percent = (minutes / total) * 100;
        const deg = (percent / 100) * 360;
        const color = colors[index % colors.length];

        gradientStops.push(`${color} ${currentDeg}deg`);
        currentDeg += deg;
        gradientStops.push(`${color} ${currentDeg}deg`);

        legendItems.push(`
            <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-sm" style="background: ${color}"></div>
                <span class="truncate flex-1 text-slate-300">${area}</span>
                <span class="font-mono text-slate-400">${percent.toFixed(1)}%</span>
            </div>
        `);
    });

    const pieChart = document.getElementById('pie-chart');
    const pieLegend = document.getElementById('pie-legend');

    if (pieChart) {
        pieChart.style.background = `conic-gradient(${gradientStops.join(', ')})`;
    }

    if (pieLegend) {
        pieLegend.innerHTML = legendItems.join('');
    }
}

function renderHeatmap() {
    const container = document.getElementById('productivity-heatmap');
    if (!container) return;

    container.innerHTML = '';
    const now = new Date();
    const daysToShow = 90; // Last 3 months
    const data = {};

    // Aggregate data
    state.entries.forEach(e => {
        if (e.end && e.projectId !== 'break') {
            const date = e.start.split('T')[0];
            const mins = (new Date(e.end) - new Date(e.start)) / 60000;
            data[date] = (data[date] || 0) + mins;
        }
    });

    // Create 13 columns (weeks)
    for (let w = 0; w < 13; w++) {
        const column = document.createElement('div');
        column.className = 'flex flex-col gap-1';

        // 7 days per week
        for (let d = 0; d < 7; d++) {
            const dayOffset = (12 - w) * 7 + (6 - d);
            const date = new Date(now);
            date.setDate(date.getDate() - dayOffset);
            const dateStr = date.toISOString().split('T')[0];
            const mins = data[dateStr] || 0;

            const cell = document.createElement('div');
            cell.className = 'w-3 h-3 rounded-sm transition-all hover:scale-125 cursor-help';
            cell.title = `${date.toLocaleDateString('de-DE')}: ${Math.round(mins)} Min`;

            // Color intensity
            if (mins === 0) cell.className += ' bg-slate-800';
            else if (mins < 60) cell.className += ' bg-emerald-900';
            else if (mins < 180) cell.className += ' bg-emerald-700';
            else if (mins < 300) cell.className += ' bg-emerald-500';
            else cell.className += ' bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.3)]';

            column.appendChild(cell);
        }
        container.appendChild(column);
    }
}
