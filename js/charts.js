// Lightweight SVG charts. No charting dependency or build step.
const NS = 'http://www.w3.org/2000/svg';

function el(tag, attributes = {}, content) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  if (content !== undefined) node.textContent = content;
  return node;
}

function frame(container, max, steps, unitFormat) {
  container.replaceChildren();
  const svg = el('svg', { viewBox: '0 0 550 255', role: 'img', 'aria-label': container.getAttribute('aria-label') || 'Historical chart' });
  const plot = { left: 55, right: 535, top: 15, bottom: 222 };
  const y = value => plot.bottom - (value / max) * (plot.bottom - plot.top);
  for (let i = 0; i <= steps; i++) {
    const value = max * i / steps, yy = y(value);
    svg.append(el('line', { x1: plot.left, x2: plot.right, y1: yy, y2: yy, class: 'gridline' }));
    svg.append(el('text', { x: 45, y: yy + 4, 'text-anchor': 'end', class: 'tick' }, unitFormat(value)));
  }
  container.append(svg);
  return { svg, plot, y };
}

function empty(container) { container.innerHTML = '<p class="empty">No historical data available</p>'; }
function numeric(value) { return typeof value === 'number' && Number.isFinite(value); }
function meanLine(svg, plot, y, mean) {
  if (numeric(mean)) svg.append(el('line', { x1: plot.left, x2: plot.right, y1: y(mean), y2: y(mean), class: 'mean' }));
}

export function renderStepsChart(container, records, mean) {
  const items = Array.isArray(records) ? records.filter(item => item && numeric(item.value)) : [];
  if (!items.length) return empty(container);
  const maxValue = Math.max(...items.map(item => item.value), numeric(mean) ? mean : 0, 1);
  const max = Math.ceil(maxValue / 3000) * 3000;
  const { svg, plot, y } = frame(container, max, 4, n => n >= 1000 ? `${n / 1000}k` : String(n));
  const width = (plot.right - plot.left) / items.length;
  const barWidth = Math.min(30, width * .53);
  items.forEach((item, i) => {
    const x = plot.left + i * width + (width - barWidth) / 2;
    const yy = y(item.value);
    const bar = el('rect', { x, y: yy, width: barWidth, height: Math.max(0, plot.bottom - yy), rx: 3, class: `bar ${i === items.length - 1 ? 'latest' : ''}` });
    bar.append(el('title', {}, `${item.date}: ${item.value.toLocaleString()} steps`));
    svg.append(bar);
    svg.append(el('text', { x: x + barWidth / 2, y: 245, 'text-anchor': 'middle', class: 'tick' }, dayLabel(item.date)));
  });
  meanLine(svg, plot, y, mean);
}

function dayLabel(value) {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
}

// Return the position of a local HH:mm reading on a fixed 00:00-24:00 axis.
function minutesSinceMidnight(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function renderBatteryChart(container, records) {
  const items = (Array.isArray(records) ? records : [])
    .map(item => ({
      time: item?.time,
      minutes: minutesSinceMidnight(item?.time),
      value: item?.value
    }))
    .filter(item => item.minutes !== null && numeric(item.value) && item.value >= 0 && item.value <= 100)
    .sort((a, b) => a.minutes - b.minutes);

  // Keep the fixed time axis even if data is not available.
  const { svg, plot, y } = frame(container, 100, 4, String);
  const x = minutes => plot.left + (minutes / 1440) * (plot.right - plot.left);

  for (const hour of [0, 6, 12, 18, 24]) {
    svg.append(el('text', {
      x: x(hour * 60),
      y: 245,
      'text-anchor': hour === 0 ? 'start' : hour === 24 ? 'end' : 'middle',
      class: 'tick'
    }, `${String(hour).padStart(2, '0')}:00`));
  }

  if (!items.length) {
    svg.append(el('text', {
      x: (plot.left + plot.right) / 2,
      y: (plot.top + plot.bottom) / 2,
      'text-anchor': 'middle',
      class: 'tick'
    }, 'No Body Battery readings available'));
    return;
  }

  const coords = items.map(item => [x(item.minutes), y(item.value)]);
  const path = coords.map(([px, py], index) =>
    `${index === 0 ? 'M' : 'L'}${px} ${py}`
  ).join(' ');
  const first = coords[0];
  const last = coords[coords.length - 1];

  // The series and shading end at the last observed time, not at 24:00.
  svg.append(el('path', {
    d: `${path} L${last[0]} ${plot.bottom} L${first[0]} ${plot.bottom} Z`,
    class: 'area'
  }));
  svg.append(el('path', { d: path, class: 'series' }));

  for (const item of items) {
    const point = el('circle', {
      cx: x(item.minutes), cy: y(item.value), r: 4,
      class: 'point', opacity: 0
    });
    point.append(el('title', {}, `${item.time}: ${item.value}/100`));
    svg.append(point);
  }
  // Highlight the last available reading.
  const lastItem = items[items.length - 1];
  const lastPoint = el('circle', {
    cx: x(lastItem.minutes), cy: y(lastItem.value), r: 4, class: 'point'
  });
  lastPoint.append(el('title', {}, `${lastItem.time}: ${lastItem.value}/100`));
  svg.append(lastPoint);
}
