import { renderStepsChart, renderBatteryChart } from './charts.js';

const byId = id => document.getElementById(id);
const valid = value => typeof value === 'number' && Number.isFinite(value);
const number = value => valid(value) ? Math.round(value).toLocaleString() : '—';
const percent = value => valid(value)
  ? `${value > 0 ? '+' : ''}${value.toFixed(1)}%`
  : '—';

// Only display backend-calculated metrics. No frontend telemetry aggregation.
function renderMetric(prefix, metric, unit = '') {
  byId(`${prefix}-value`).textContent = number(metric?.current);
  byId(`${prefix}-average`).textContent = valid(metric?.average7d)
    ? `${number(metric.average7d)}${unit}` : '—';
  byId(`${prefix}-delta`).textContent = percent(metric?.deltaPercent7d);
}

export function renderDashboard(data, { demo = false } = {}) {
  const metrics = data.metrics || {};
  const history = data.history || {};

  renderMetric('steps', metrics.steps);
  renderMetric('sleep', metrics.sleepScore);
  renderMetric('heart', metrics.restingHeartRate, ' bpm');
  // Body Battery intentionally has only a current reading.
  byId('battery-value').textContent = number(metrics.bodyBattery?.current);

  const stepMean = metrics.steps?.average7d ?? null;
  byId('steps-chart-average').textContent = number(stepMean);
  renderStepsChart(byId('steps-chart'), history.steps7d, stepMean);
  renderBatteryChart(byId('battery-chart'), history.bodyBattery24h);

  const date = data.updatedAt ? new Date(data.updatedAt) : null;
  byId('updated-at').textContent = date && !Number.isNaN(date.getTime())
    ? date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : 'Not available';

  byId('status-dot').className = 'status-dot online';
  byId('status-text').textContent = demo ? 'DEMO DATA' : 'API CONNECTED';
  byId('data-note').textContent = demo
    ? 'Showing illustrative values. Not live telemetry.'
    : 'Data loaded from telemetry API.';
}

export function renderError(error) {
  byId('status-dot').className = 'status-dot error';
  byId('status-text').textContent = 'DATA UNAVAILABLE';
  byId('data-note').textContent = error.message;
  console.error('Dashboard error:', error);
}
