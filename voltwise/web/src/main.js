import './index.css';
import Chart from 'chart.js/auto';

// Navigation Logic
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

// Chart.js Default Config
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = '#1e293b';

// 1. Dashboard Charts
const currentCtx = document.getElementById('currentChart')?.getContext('2d');
let currentChart;

if (currentCtx) {
    currentChart = new Chart(currentCtx, {
        type: 'line',
        data: {
            labels: Array.from({ length: 10 }, (_, i) => `${i}:00`),
            datasets: [{
                label: 'Amperes (A)',
                data: [4.2, 4.5, 4.1, 4.8, 4.3, 4.2, 4.6, 4.4, 4.2, 4.1],
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: false } }
        }
    });
}

const tempCtx = document.getElementById('tempChart')?.getContext('2d');
if (tempCtx) {
    new Chart(tempCtx, {
        type: 'line',
        data: {
            labels: Array.from({ length: 10 }, (_, i) => `${i}:00`),
            datasets: [{
                label: 'Temperature (°C)',
                data: [42, 43, 42, 44, 45, 46, 45, 44, 43, 42],
                borderColor: '#f97316',
                backgroundColor: 'rgba(249, 115, 22, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: false } }
        }
    });
}

// 2. Live Sensor Chart
const liveCtx = document.getElementById('liveChart')?.getContext('2d');
let liveChart;
const maxDataPoints = 20;

if (liveCtx) {
    liveChart = new Chart(liveCtx, {
        type: 'line',
        data: {
            labels: Array(maxDataPoints).fill(''),
            datasets: [
                {
                    label: 'Current',
                    data: Array(maxDataPoints).fill(4.2),
                    borderColor: '#6366f1',
                    tension: 0.4,
                    pointRadius: 0
                },
                {
                    label: 'Load (%)',
                    data: Array(maxDataPoints).fill(65),
                    borderColor: '#10b981',
                    tension: 0.4,
                    pointRadius: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 0 },
            scales: { y: { beginAtZero: true, max: 100 } }
        }
    });
}

// 3. Insights Bar Chart
const insightsCtx = document.getElementById('insightsChart')?.getContext('2d');
if (insightsCtx) {
    new Chart(insightsCtx, {
        type: 'bar',
        data: {
            labels: ['Normal', 'Underloaded', 'Inefficient', 'Fault-Risk'],
            datasets: [{
                label: 'kWh Waste per 24h',
                data: [1.2, 5.8, 12.4, 28.5],
                backgroundColor: [
                    'rgba(16, 185, 129, 0.6)',
                    'rgba(245, 158, 11, 0.6)',
                    'rgba(249, 115, 22, 0.6)',
                    'rgba(239, 68, 68, 0.6)'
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

// Simulation Loop
let timeCounter = 0;
setInterval(() => {
    // Generate simulated data
    const current = (4 + Math.random() * 0.5).toFixed(2);
    const temp = (40 + Math.random() * 5).toFixed(1);
    const vib = (0.3 + Math.random() * 0.2).toFixed(2);
    const load = (60 + Math.random() * 10).toFixed(0);

    // Update real-time text
    const elCurrent = document.getElementById('val-current');
    const elTemp = document.getElementById('val-temp');
    const elVib = document.getElementById('val-vibration');
    const elLoad = document.getElementById('val-load');

    if (elCurrent) elCurrent.textContent = current;
    if (elTemp) elTemp.textContent = temp + '°C';
    if (elVib) elVib.textContent = vib;
    if (elLoad) elLoad.textContent = load + '%';

    // Update Live Chart
    if (liveChart) {
        liveChart.data.datasets[0].data.push(parseFloat(current));
        liveChart.data.datasets[1].data.push(parseFloat(load));
        liveChart.data.datasets[0].data.shift();
        liveChart.data.datasets[1].data.shift();
        liveChart.update();
    }

    // Update efficiency ring every 2 seconds
    if (timeCounter % 2 === 0) {
        const eff = (90 + Math.random() * 5).toFixed(1);
        const ring = document.getElementById('efficiency-ring');
        const effVal = document.getElementById('efficiency-value');
        const mainEff = document.getElementById('main-efficiency');
        const mainLoad = document.getElementById('main-load');

        if (ring) {
            const offset = 502.65 - (eff / 100) * 502.65;
            ring.style.strokeDashoffset = offset;
        }
        if (effVal) effVal.textContent = Math.round(eff);
        if (mainEff) mainEff.textContent = eff + '%';
        if (mainLoad) mainLoad.textContent = load + '%';
    }

    timeCounter++;
}, 1000);

// Initialize icons on first load
window.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) {
        window.lucide.createIcons();
    }
});
