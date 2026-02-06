import './index.css';
import Chart from 'chart.js/auto';

// ==========================================
// WEBSOCKET CONNECTION FOR REAL-TIME DATA
// ==========================================
const WS_URL = 'ws://localhost:8000/ws/monitor/';
const API_URL = 'http://localhost:8000/api/status/';
let socket = null;
let isConnected = false;

// Global chart instances
let currentChart = null;
let tempChart = null;
let liveChart = null;
let insightsChart = null;
let importanceChart = null;
let distributionChart = null;

// Telemetry history for export
const telemetryHistory = [];

function connectWebSocket() {
    socket = new WebSocket(WS_URL);

    socket.onopen = () => {
        console.log('✅ Connected to Voltwise backend');
        isConnected = true;
        updateConnectionStatus(true);
    };

    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'sensor_update') {
            updateDashboard(data);
        }
    };

    socket.onclose = () => {
        console.log('❌ Disconnected from backend. Reconnecting...');
        isConnected = false;
        updateConnectionStatus(false);
        // Reconnect after 3 seconds
        setTimeout(connectWebSocket, 3000);
    };

    socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        updateConnectionStatus(false);
    };
}

function updateConnectionStatus(connected) {
    const badge = document.getElementById('status-badge');
    if (!badge) return;

    if (connected) {
        badge.innerHTML = `
            <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            LIVE
        `;
        badge.className = 'px-4 py-1.5 rounded-full bg-green-500/20 text-green-400 border border-green-500/30 flex items-center gap-2';
    } else {
        badge.innerHTML = `
            <span class="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
            CONNECTING...
        `;
        badge.className = 'px-4 py-1.5 rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 flex items-center gap-2';
    }
}

function updateDashboard(data) {
    console.log('📊 Update received:', data);
    const { readings, prediction } = data;

    // Update sensor values
    const elCurrent = document.getElementById('val-current');
    const elTemp = document.getElementById('val-temp');
    const elVib = document.getElementById('val-vibration');
    const elLoad = document.getElementById('val-load');
    const elVolt = document.getElementById('val-voltage');

    if (elCurrent) elCurrent.textContent = readings.current;
    if (elTemp) elTemp.textContent = readings.temperature + '°C';
    if (elVib) elVib.textContent = readings.vibration;
    if (elLoad) elLoad.textContent = readings.load + '%';
    if (elVolt) elVolt.textContent = readings.voltage + 'V';

    // Update status badge with ML prediction
    const badge = document.getElementById('status-badge');
    if (badge && prediction) {
        const condition = prediction.condition;
        const color = prediction.color;

        let bgClass, textClass, borderClass;
        switch (condition) {
            case 'Normal':
                bgClass = 'bg-green-500/20';
                textClass = 'text-green-400';
                borderClass = 'border-green-500/30';
                break;
            case 'Underloaded':
                bgClass = 'bg-blue-500/20';
                textClass = 'text-blue-400';
                borderClass = 'border-blue-500/30';
                break;
            case 'Inefficient':
                bgClass = 'bg-amber-500/20';
                textClass = 'text-amber-400';
                borderClass = 'border-amber-500/30';
                break;
            case 'Fault-Risk':
                bgClass = 'bg-red-500/20';
                textClass = 'text-red-400';
                borderClass = 'border-red-500/30';
                break;
            default:
                bgClass = 'bg-gray-500/20';
                textClass = 'text-gray-400';
                borderClass = 'border-gray-500/30';
        }

        badge.innerHTML = `
            <span class="w-2 h-2 rounded-full animate-pulse" style="background-color: ${color}"></span>
            ${condition.toUpperCase()}
        `;
        badge.className = `px-4 py-1.5 rounded-full ${bgClass} ${textClass} border ${borderClass} flex items-center gap-2`;
    }

    // Update Live Chart
    if (liveChart) {
        const timeLabel = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
        liveChart.data.labels.push(timeLabel);
        liveChart.data.datasets[0].data.push(readings.current);
        liveChart.data.datasets[1].data.push(readings.load);

        liveChart.data.labels.shift();
        liveChart.data.datasets[0].data.shift();
        liveChart.data.datasets[1].data.shift();
        liveChart.update();
    }

    // Update Dashboard charts
    if (currentChart) {
        currentChart.data.datasets[0].data.push(readings.current);
        currentChart.data.datasets[0].data.shift();
        currentChart.update();
    }

    if (tempChart) {
        const timeLabel = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
        tempChart.data.labels.push(timeLabel);
        tempChart.data.datasets[0].data.push(readings.temperature);
        tempChart.data.labels.shift();
        tempChart.data.datasets[0].data.shift();
        tempChart.update();
    }

    // Update efficiency ring
    const efficiency = (100 - (readings.vibration * 2)).toFixed(1);
    const ring = document.getElementById('efficiency-ring');
    const effVal = document.getElementById('efficiency-value');
    const mainEff = document.getElementById('main-efficiency');
    const mainLoad = document.getElementById('main-load');

    if (ring) {
        const offset = 502.65 - (efficiency / 100) * 502.65;
        ring.style.strokeDashoffset = offset;
    }
    if (effVal) effVal.textContent = Math.round(efficiency);
    if (mainEff) mainEff.textContent = efficiency + '%';
    if (mainLoad) mainLoad.textContent = readings.load.toFixed(0) + '%';

    // Store for export
    telemetryHistory.push({
        timestamp: new Date().toISOString(),
        voltage: readings.voltage,
        current: readings.current,
        temperature: readings.temperature,
        vibration: readings.vibration,
        load: readings.load,
        condition: prediction?.condition || 'Unknown'
    });
    // Keep last 1000 points
    if (telemetryHistory.length > 1000) telemetryHistory.shift();

    // Update distribution chart occasionally
    if (distributionChart && telemetryHistory.length % 5 === 0) {
        const counts = telemetryHistory.reduce((acc, curr) => {
            acc[curr.condition] = (acc[curr.condition] || 0) + 1;
            return acc;
        }, {});

        distributionChart.data.datasets[0].data = [
            counts['Normal'] || 0,
            counts['Underloaded'] || 0,
            counts['Inefficient'] || 0,
            counts['Fault-Risk'] || 0
        ];
        distributionChart.update('none');
    }

    // Update insights (waste) chart occasionally
    if (insightsChart && (telemetryHistory.length === 1 || telemetryHistory.length % 10 === 0)) {
        const wasteSummary = {
            'Normal': { total: 0, count: 0 },
            'Underloaded': { total: 0, count: 0 },
            'Inefficient': { total: 0, count: 0 },
            'Fault-Risk': { total: 0, count: 0 }
        };

        telemetryHistory.forEach(point => {
            if (wasteSummary[point.condition]) {
                // Realistic waste calculation: (Voltage * Current) * (Loss Factor)
                const power = (point.voltage * point.current) / 1000; // kW
                let lossFactor = 0.08; // 8% baseline losses for induction motors
                if (point.condition === 'Underloaded') lossFactor = 0.25; // 25% due to fixed magnetizing losses
                if (point.condition === 'Inefficient') lossFactor = 0.18; // 18% due to thermal/vibration friction
                if (point.condition === 'Fault-Risk') lossFactor = 0.42;  // 42% significant mechanical/electrical dissipation

                wasteSummary[point.condition].total += (power * lossFactor);
                wasteSummary[point.condition].count++;
            }
        });

        const wasteData = [
            'Normal', 'Underloaded', 'Inefficient', 'Fault-Risk'
        ].map(cond => {
            const avg = wasteSummary[cond].count > 0 ? (wasteSummary[cond].total / wasteSummary[cond].count) : 0;
            // Project average instantaneous waste over 24h
            return (avg * 24).toFixed(2);
        });

        insightsChart.data.datasets[0].data = wasteData;
        insightsChart.update('none');
    }

    // Generate contextual health message
    const healthMsgEl = document.getElementById('live-health-msg');
    if (healthMsgEl && prediction) {
        const cond = prediction.condition;
        let msg = "System monitoring active. No anomalies detected.";
        if (cond === 'Underloaded') msg = "Low load detected. Operating efficiency below optimal threshold.";
        if (cond === 'Inefficient') msg = "High thermal/vibration variance detected. Check alignment and lubrication.";
        if (cond === 'Fault-Risk') msg = "CRITICAL: Severe harmonic distortion. Immediate maintenance recommended.";

        healthMsgEl.textContent = msg;
        healthMsgEl.className = `text-base text-slate-400 font-medium tracking-tight leading-snug ${cond === 'Normal' ? '' :
            cond === 'Underloaded' ? 'text-indigo-400/80 italic' : 'text-rose-400 font-bold'
            }`;
    }
}

// ==========================================
// NAVIGATION LOGIC
// ==========================================
const navButtons = document.querySelectorAll('[data-page]');
const pages = document.querySelectorAll('.page-content');

navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const pageId = btn.getAttribute('data-page');

        // Update button states
        navButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Update page visibility
        pages.forEach(p => p.classList.add('hidden'));
        document.getElementById(`page-${pageId}`).classList.remove('hidden');

        // Create icons again for new content
        if (window.lucide) {
            window.lucide.createIcons();
        }
    });
});

// ==========================================
// CHART.JS DEFAULTS & INITIALIZATION
// ==========================================
Chart.defaults.font.family = "'Outfit', sans-serif";
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = '#1e293b';

// 1. Dashboard Charts
const currentCtx = document.getElementById('currentChart')?.getContext('2d');

if (currentCtx) {
    currentChart = new Chart(currentCtx, {
        type: 'line',
        data: {
            labels: Array.from({ length: 10 }, (_, i) => `${i}:00`),
            datasets: [{
                label: 'Amperes (A)',
                data: Array(10).fill(5),
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 0 },
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: false } }
        }
    });
}

const tempCtx = document.getElementById('tempChart')?.getContext('2d');
if (tempCtx) {
    const gradient = tempCtx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(249, 115, 22, 0.4)');
    gradient.addColorStop(1, 'rgba(239, 68, 68, 0.1)');

    tempChart = new Chart(tempCtx, {
        type: 'line',
        data: {
            labels: Array(10).fill(''),
            datasets: [{
                label: 'Temperature (°C)',
                data: Array(10).fill(40),
                borderColor: '#f97316',
                backgroundColor: gradient,
                fill: true,
                tension: 0.5,
                borderWidth: 3,
                pointRadius: 2,
                pointBackgroundColor: '#f97316'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 0 },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (context) => `Temp: ${context.raw}°C`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    });
}

// 2. Live Sensor Chart
const liveCtx = document.getElementById('liveChart')?.getContext('2d');
const maxDataPoints = 20;

if (liveCtx) {
    const currentGradient = liveCtx.createLinearGradient(0, 0, 0, 400);
    currentGradient.addColorStop(0, 'rgba(99, 102, 241, 0.2)');
    currentGradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    const loadGradient = liveCtx.createLinearGradient(0, 0, 0, 400);
    loadGradient.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
    loadGradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    liveChart = new Chart(liveCtx, {
        type: 'line',
        data: {
            labels: Array(maxDataPoints).fill(''),
            datasets: [
                {
                    label: 'Current (A)',
                    data: Array(maxDataPoints).fill(5),
                    borderColor: '#6366f1',
                    backgroundColor: currentGradient,
                    fill: true,
                    yAxisID: 'y',
                    tension: 0.4,
                    pointRadius: 0,
                    borderWidth: 2
                },
                {
                    label: 'Load (%)',
                    data: Array(maxDataPoints).fill(50),
                    borderColor: '#10b981',
                    backgroundColor: loadGradient,
                    fill: true,
                    yAxisID: 'y1',
                    tension: 0.4,
                    pointRadius: 0,
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 400,
                easing: 'linear'
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        boxWidth: 25,
                        boxHeight: 12,
                        usePointStyle: false,
                        borderRadius: 4,
                        font: { size: 10, weight: 'bold' }
                    }
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    beginAtZero: true,
                    max: 15,
                    title: {
                        display: true,
                        text: 'CURRENT (A)',
                        font: { size: 10, weight: 'bold', family: 'monospace' }
                    },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    beginAtZero: true,
                    max: 100,
                    grid: { drawOnChartArea: false },
                    title: {
                        display: true,
                        text: 'LOAD (%)',
                        font: { size: 10, weight: 'bold', family: 'monospace' }
                    }
                }
            }
        }
    });
}

// 3. Insights Bar Chart
const insightsCtx = document.getElementById('insightsChart')?.getContext('2d');
if (insightsCtx) {
    insightsChart = new Chart(insightsCtx, {
        type: 'bar',
        data: {
            labels: ['Normal', 'Underloaded', 'Inefficient', 'Fault-Risk'],
            datasets: [{
                label: 'kWh Waste per 24h',
                data: [1.2, 5.8, 12.4, 28.5],
                backgroundColor: [
                    'rgba(16, 185, 129, 0.6)', // Normal
                    'rgba(59, 130, 246, 0.6)', // Underloaded (Blue)
                    'rgba(245, 158, 11, 0.6)', // Inefficient
                    'rgba(239, 68, 68, 0.6)'  // Fault-Risk
                ],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });
}

// 4. Feature Importance Chart
const importanceCtx = document.getElementById('importanceChart')?.getContext('2d');
if (importanceCtx) {
    importanceChart = new Chart(importanceCtx, {
        type: 'bar',
        indexAxis: 'y',
        data: {
            labels: ['Load', 'Current', 'Vibration', 'Temperature'],
            datasets: [{
                label: 'Weight',
                data: [42, 28, 18, 12],
                backgroundColor: '#fb923c',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true, max: 100 } }
        }
    });
}

// 5. Condition Distribution (Donut)
const distCtx = document.getElementById('distributionChart')?.getContext('2d');
if (distCtx) {
    distributionChart = new Chart(distCtx, {
        type: 'doughnut',
        data: {
            labels: ['Normal', 'Underloaded', 'Inefficient', 'Fault-Risk'],
            datasets: [{
                data: [1, 0, 0, 0],
                backgroundColor: [
                    '#22c55e',
                    '#3b82f6',
                    '#f59e0b',
                    '#ef4444'
                ],
                borderWidth: 0,
                cutout: '75%'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 15 } } }
        }
    });
}

// Modal Helpers
function showModal() {
    const modal = document.getElementById('export-modal');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    modal.classList.remove('hidden');
    // Force reflow
    modal.offsetHeight;
    modal.classList.add('opacity-100');
    content.classList.remove('scale-95');
    content.classList.add('scale-100');
}

function hideModal() {
    const modal = document.getElementById('export-modal');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100');
    content.classList.add('scale-95');

    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

// Export Functionality
document.getElementById('btn-export')?.addEventListener('click', () => {
    if (telemetryHistory.length === 0) {
        showModal();
        return;
    }

    const headers = Object.keys(telemetryHistory[0]).join(',');
    const rows = telemetryHistory.map(row => Object.values(row).join(','));
    const csvContent = [headers, ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voltwise_telemetry_${new Date().getTime()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
});

document.getElementById('close-modal')?.addEventListener('click', hideModal);
document.getElementById('export-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'export-modal') hideModal();
});

// Periodic status check
async function fetchStatus() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (data.accuracy) {
            const accEl = document.getElementById('accuracy-display');
            if (accEl) {
                const accPercent = (data.accuracy * 100).toFixed(1);
                accEl.textContent = accPercent;
            }
        }
    } catch (err) {
        console.error('Failed to fetch status:', err);
    }
}

// ==========================================
// INITIALIZATION
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide icons
    if (window.lucide) {
        window.lucide.createIcons();
    }

    // Connect to WebSocket backend
    connectWebSocket();

    // Initial and periodic status fetch
    fetchStatus();
    setInterval(fetchStatus, 5000);
});
