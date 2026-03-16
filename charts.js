/**
 * charts.js – Divergence chart logic for NeonBackup
 *
 * Uses Chart.js (bundled locally as chart.umd.js).  All data is synthetic / demo
 * data illustrating how real backup-divergence metrics would look.
 */

/* ── Colour palette (mirrors CSS vars) ──────────────────────── */
const C = {
  pink:   '#ff2d78',
  cyan:   '#00f5ff',
  lime:   '#b6ff00',
  purple: '#c060ff',
  orange: '#ff8c00',
  text:   '#e0e0f0',
  muted:  '#7070a0',
  bg:     '#0e0e1a',
  border: '#2a2a44',
};

/* ── Helpers ─────────────────────────────────────────────────── */
function rgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Generate the last N day-labels (e.g. "Mar 01") */
function lastNDays(n) {
  const labels = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    labels.push(d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }));
  }
  return labels;
}

/** Seeded, deterministic pseudo-random walk */
function randomWalk(length, start, stepMin, stepMax, floor = 0) {
  const data = [start];
  for (let i = 1; i < length; i++) {
    const step = stepMin + Math.random() * (stepMax - stepMin);
    data.push(Math.max(floor, +(data[i - 1] + step).toFixed(1)));
  }
  return data;
}

/* ── Shared Chart.js defaults ────────────────────────────────── */
Chart.defaults.color = C.text;
Chart.defaults.borderColor = C.border;
Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";

const tooltipDefaults = {
  backgroundColor: '#1a1a2e',
  borderColor: C.border,
  borderWidth: 1,
  titleColor: C.cyan,
  bodyColor: C.text,
  padding: 10,
};

/* ── Data ────────────────────────────────────────────────────── */
const DAYS = 30;
const labels30 = lastNDays(DAYS);

// Cumulative divergence from baseline (MB)
const divergenceSeries = randomWalk(DAYS, 0, 15, 80, 0);

// Per-source divergence totals
const sources = ['DB-primary', 'DB-replica', 'FS-home', 'FS-logs', 'Object-store', 'Config'];
const sourceDivergence = sources.map(() => +(Math.random() * 800 + 50).toFixed(0));

// Daily deltas: written vs. removed
const dailyWritten = Array.from({ length: DAYS }, () => +(Math.random() * 120 + 10).toFixed(1));
const dailyRemoved = Array.from({ length: DAYS }, () => +(Math.random() * 40 + 5).toFixed(1));

// Doughnut breakdown
const changeTypes = ['New files', 'Modified files', 'Deleted files', 'Permission changes', 'Metadata only'];
const changeTotals = changeTypes.map(() => +(Math.random() * 400 + 20).toFixed(0));

/* ── Summary Cards ───────────────────────────────────────────── */
document.getElementById('currentDivergence').textContent =
  divergenceSeries[divergenceSeries.length - 1].toFixed(0) + ' MB';

document.getElementById('peakDivergence').textContent =
  Math.max(...divergenceSeries).toFixed(0) + ' MB';

document.getElementById('sourcesCount').textContent = sources.length;

const totalWritten = dailyWritten.reduce((a, b) => a + b, 0);
document.getElementById('avgDrift').textContent =
  (totalWritten / DAYS).toFixed(1) + ' MB';

/* ── Chart 1: Divergence Over Time (Line) ────────────────────── */
new Chart(document.getElementById('divergenceLineChart'), {
  type: 'line',
  data: {
    labels: labels30,
    datasets: [
      {
        label: 'Cumulative divergence (MB)',
        data: divergenceSeries,
        borderColor: C.cyan,
        backgroundColor: rgba(C.cyan, 0.08),
        borderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 6,
        pointBackgroundColor: C.cyan,
        fill: true,
        tension: 0.35,
      },
    ],
  },
  options: {
    responsive: true,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: tooltipDefaults,
    },
    scales: {
      x: {
        grid: { color: rgba(C.border, 0.4) },
        ticks: { color: C.muted, maxTicksLimit: 8 },
      },
      y: {
        grid: { color: rgba(C.border, 0.4) },
        ticks: { color: C.muted, callback: v => v + ' MB' },
        title: { display: true, text: 'Divergence (MB)', color: C.muted },
      },
    },
  },
});

/* ── Chart 2: Per-Source Bar ─────────────────────────────────── */
const barColors = [C.pink, C.cyan, C.lime, C.purple, C.orange, C.cyan];

new Chart(document.getElementById('divergenceBarChart'), {
  type: 'bar',
  data: {
    labels: sources,
    datasets: [
      {
        label: 'Divergence (MB)',
        data: sourceDivergence,
        backgroundColor: barColors.map(c => rgba(c, 0.75)),
        borderColor: barColors,
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  },
  options: {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltipDefaults,
        callbacks: { label: ctx => ` ${ctx.parsed.y} MB` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: C.muted } },
      y: {
        grid: { color: rgba(C.border, 0.4) },
        ticks: { color: C.muted, callback: v => v + ' MB' },
      },
    },
  },
});

/* ── Chart 3: Doughnut ───────────────────────────────────────── */
new Chart(document.getElementById('divergenceDoughnutChart'), {
  type: 'doughnut',
  data: {
    labels: changeTypes,
    datasets: [
      {
        data: changeTotals,
        backgroundColor: [
          rgba(C.cyan,   0.8),
          rgba(C.pink,   0.8),
          rgba(C.purple, 0.8),
          rgba(C.lime,   0.8),
          rgba(C.orange, 0.8),
        ],
        borderColor: C.bg,
        borderWidth: 2,
        hoverOffset: 8,
      },
    ],
  },
  options: {
    responsive: true,
    cutout: '65%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: C.muted,
          padding: 14,
          boxWidth: 12,
          font: { size: 11 },
        },
      },
      tooltip: {
        ...tooltipDefaults,
        callbacks: {
          label: ctx => ` ${ctx.label}: ${ctx.parsed} MB`,
        },
      },
    },
  },
});

/* ── Chart 4: Daily Delta (Stacked Bar) ─────────────────────── */
new Chart(document.getElementById('divergenceDeltaChart'), {
  type: 'bar',
  data: {
    labels: labels30,
    datasets: [
      {
        label: 'Written (MB)',
        data: dailyWritten,
        backgroundColor: rgba(C.cyan, 0.7),
        borderColor: C.cyan,
        borderWidth: 1,
        borderRadius: 2,
      },
      {
        label: 'Removed (MB)',
        data: dailyRemoved.map(v => -v),
        backgroundColor: rgba(C.pink, 0.7),
        borderColor: C.pink,
        borderWidth: 1,
        borderRadius: 2,
      },
    ],
  },
  options: {
    responsive: true,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        labels: { color: C.text, boxWidth: 12, font: { size: 11 } },
      },
      tooltip: {
        ...tooltipDefaults,
        callbacks: {
          label: ctx => {
            const v = Math.abs(ctx.parsed.y).toFixed(1);
            return ` ${ctx.dataset.label}: ${v} MB`;
          },
        },
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { color: C.muted, maxTicksLimit: 8 },
      },
      y: {
        stacked: true,
        grid: { color: rgba(C.border, 0.4) },
        ticks: {
          color: C.muted,
          callback: v => Math.abs(v) + ' MB',
        },
      },
    },
  },
});
