import { NODES, PHASES } from './flow.js';
import { stepStatus } from './model.js';

const STATUS_LABEL = {
  todo: '未着手',
  progress: '記入中',
  done: '完了',
};

function shape(node, cls) {
  const layout = node.layout;
  if (layout.shape === 'circle') {
    return `<circle class="node-shape ${cls}" cx="${layout.cx}" cy="${layout.cy}" r="${layout.r}" />`;
  }
  if (layout.shape === 'ellipse') {
    return `<ellipse class="node-shape ${cls}" cx="${layout.cx}" cy="${layout.cy}" rx="${layout.rx}" ry="${layout.ry}" />`;
  }
  const rx = layout.rx ?? 2;
  return `<rect class="node-shape ${cls}" x="${layout.x}" y="${layout.y}" width="${layout.w}" height="${layout.h}" rx="${rx}" />`;
}

function textBlock(node) {
  const layout = node.layout;
  if (layout.shape === 'circle') {
    const lines = node.lines ?? [node.label];
    const dy = lines.length > 1 ? -8 : 0;
    return lines
      .map(
        (line, i) =>
          `<text class="node-label" x="${layout.cx}" y="${layout.cy + dy + i * 16}" text-anchor="middle" dominant-baseline="middle">${line}</text>`,
      )
      .join('');
  }
  if (layout.shape === 'ellipse') {
    return `<text class="node-label" x="${layout.cx}" y="${layout.cy + 1}" text-anchor="middle" dominant-baseline="middle">${node.label}</text>`;
  }

  const cx = layout.x + layout.w / 2;
  const cy = layout.y + layout.h / 2;
  if (node.sub) {
    return [
      `<text class="node-label" x="${cx}" y="${cy - 7}" text-anchor="middle" dominant-baseline="middle">${node.label}</text>`,
      `<text class="node-sub" x="${cx}" y="${cy + 11}" text-anchor="middle" dominant-baseline="middle">${node.sub}</text>`,
    ].join('');
  }
  return `<text class="node-label" x="${cx}" y="${cy + 1}" text-anchor="middle" dominant-baseline="middle">${node.label}</text>`;
}

function badge(node) {
  if (!node.no) return '';
  const layout = node.layout;
  let x;
  let y;
  if (layout.shape === 'circle') {
    x = layout.cx - layout.r + 8;
    y = layout.cy - layout.r + 8;
  } else if (layout.shape === 'ellipse') {
    x = layout.cx - layout.rx + 8;
    y = layout.cy - layout.ry + 8;
  } else {
    x = layout.x + 10;
    y = layout.y + 10;
  }
  return [
    `<circle class="node-badge" cx="${x}" cy="${y}" r="8" />`,
    `<text class="node-badge-text" x="${x}" y="${y + 0.5}" text-anchor="middle" dominant-baseline="middle">${node.no}</text>`,
  ].join('');
}

function nodeMarkup(project, node, activeId) {
  const status = stepStatus(project, node.id);
  const active = node.id === activeId ? ' active' : '';
  const gate = node.id === 'mission' || node.id === 'failure' ? ' gate' : '';
  const cls = `${status}${active}${gate}`;
  return `<g class="node ${cls}" data-node="${node.id}" role="button" tabindex="0" aria-label="${node.label}（${STATUS_LABEL[status]}）">
    <title>${node.label} — ${STATUS_LABEL[status]}</title>
    ${shape(node, cls)}
    ${badge(node)}
    ${textBlock(node)}
  </g>`;
}

export function renderChart(project, activeId = '') {
  const nodes = NODES.map((n) => nodeMarkup(project, n, activeId)).join('\n');

  const phases = PHASES.map((phase, i) => {
    const x = [0, 430, 810][i];
    const w = [430, 380, 390][i];
    const cx = x + w / 2;
    return `<g class="phase-head">
      <rect class="phase-tint phase-${phase.id}" x="${x}" y="52" width="${w}" height="553" />
      <text class="phase-title" x="${cx}" y="28" text-anchor="middle">${phase.no}. ${phase.label}</text>
      <text class="phase-en" x="${cx}" y="45" text-anchor="middle">${phase.en}</text>
    </g>`;
  }).join('\n');

  const arrows = [
    'M95 195 V268',
    'M95 405 V328',
    'M170 298 H195',
    'M305 298 H330',
    'M250 349 V328',
    'M420 298 H455 V196 H570',
    'M632 217 V225',
    'M632 267 V275',
    'M632 317 V325',
    'M632 367 V445',
    'M695 471 H760 V281 H860',
    'M960 281 H985',
    'M1085 281 H1104',
    'M1035 307 V549 H980',
    'M830 549 H10 V298 H19',
  ]
    .map((d) => `<path class="flow-line" d="${d}" marker-end="url(#arrow)" />`)
    .join('\n');

  return `<svg class="chart-svg" viewBox="0 0 1200 620" role="group" aria-label="創造性組織工学のフローチャート。引いて考える、組み合わせ、試すの3局面。">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#1e3a5f" />
      </marker>
    </defs>
    ${phases}
    <line class="phase-divider" x1="430" y1="52" x2="430" y2="605" />
    <line class="phase-divider" x1="810" y1="52" x2="810" y2="605" />
    ${arrows}
    ${nodes}
    <text class="gate-label" x="375" y="255" text-anchor="middle">関門</text>
    <text class="gate-label" x="632" y="512" text-anchor="middle">関門</text>
  </svg>`;
}

export function renderLegend() {
  return `<div class="legend">
    <span class="legend-item"><span class="legend-swatch todo"></span>未着手</span>
    <span class="legend-item"><span class="legend-swatch progress"></span>記入中</span>
    <span class="legend-item"><span class="legend-swatch done"></span>完了</span>
    <span class="legend-note">節点をクリックすると、その作業画面へ移ります。</span>
  </div>`;
}
