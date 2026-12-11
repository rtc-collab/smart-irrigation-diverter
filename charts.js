// Dependency-free SVG line chart for H1 and H2 history.

const W = 800;
const H = 300;
const PAD = { l: 56, r: 16, t: 16, b: 44 };

export function drawLineChart(svg, history) {
  if (!history.length) {
    svg.innerHTML = '';
    return;
  }
  const n = history.length;
  const max = Math.max(...history.flatMap((p) => [p.H1, p.H2]));
  const yMax = Math.max(10, Math.ceil(max / 10) * 10);
  const x = (i) => PAD.l + (n <= 1 ? 0 : (i * (W - PAD.l - PAD.r)) / (n - 1));
  const y = (v) => H - PAD.b - (v / yMax) * (H - PAD.t - PAD.b);
  const path = (key) =>
    history.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join(' ');

  let grid = '';
  for (let k = 0; k <= 4; k++) {
    const v = (yMax / 4) * k;
    grid += `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.08)"/>`;
    grid += `<text x="${PAD.l - 8}" y="${y(v) + 4}" text-anchor="end" fill="#a39c91" font-size="12">${Math.round(v)}</text>`;
  }
  let xLabels = '';
  for (let k = 0; k < 4; k++) {
    const i = Math.round(((n - 1) * k) / 3);
    xLabels += `<text x="${x(i)}" y="${H - PAD.b + 18}" text-anchor="middle" fill="#a39c91" font-size="11">${history[i].time}</text>`;
  }

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `
    ${grid}
    <line x1="${PAD.l}" x2="${PAD.l}" y1="${PAD.t}" y2="${H - PAD.b}" stroke="rgba(255,255,255,.2)"/>
    ${xLabels}
    <text x="${W / 2}" y="${H - 4}" text-anchor="middle" fill="#a39c91" font-size="12">Time</text>
    <text transform="translate(14 ${H / 2}) rotate(-90)" text-anchor="middle" fill="#a39c91" font-size="12">Water level (cm)</text>
    <path d="${path('H1')}" fill="none" stroke="#cfc5b0" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="${path('H2')}" fill="none" stroke="#8fae84" stroke-width="2.5" stroke-linejoin="round"/>
    <g font-size="12" fill="#cfc8bc">
      <rect x="${W - 210}" y="${PAD.t}" width="12" height="12" fill="#cfc5b0"/><text x="${W - 192}" y="${PAD.t + 11}">H1 inlet</text>
      <rect x="${W - 110}" y="${PAD.t}" width="12" height="12" fill="#8fae84"/><text x="${W - 92}" y="${PAD.t + 11}">H2 rice field</text>
    </g>`;
}
