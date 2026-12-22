import { ITOKAWA_PLACES } from './itokawa.js';
import {
  JAPAN_PATH,
  MIDDLE_EAST_LAND_PATH,
  MIDDLE_EAST_PATHS,
  JAPAN_LABELS,
  MIDDLE_EAST_LABELS,
} from './map-data.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function renderLabels(labels) {
  return labels
    .map(
      (label) =>
        `<text class="map-label ${esc(label.cls)}" x="${label.x}" y="${label.y}" text-anchor="middle">${esc(label.text)}</text>`,
    )
    .join('');
}

export function renderItokawaMap() {
  const pins = ITOKAWA_PLACES.filter((place) => place.map)
    .map((place) => {
      const { x, y, labelX, labelY, anchor = 'start' } = place.map;
      const unverified = place.unverified ? ' unverified' : '';
      const note = place.unverified ? '（記憶・要確認）' : '';
      const dot = place.unverified
        ? 'fill="none" stroke="#b4432e" stroke-width="2.2" stroke-dasharray="3 2"'
        : 'fill="#b4432e" stroke="#fffdf7" stroke-width="2"';
      const core = place.unverified ? '#b4432e' : '#fffdf7';
      const lines = place.mapLabelLines ?? [place.mapLabel ?? place.name];
      const label = lines
        .map(
          (line, index) =>
            `<tspan x="${labelX}" dy="${index === 0 ? 0 : 11}">${esc(line)}</tspan>`,
        )
        .join('');
      return `<g class="map-pin${unverified}" data-map-place="${esc(place.id)}" role="button" tabindex="0" aria-label="${esc(place.name + note)}">
        <title>${esc(place.name + note)} — ピンを押すと、この場所のメモへ</title>
        <circle class="map-pin-hit" cx="${x}" cy="${y}" r="18" fill="none" pointer-events="all"/>
        <circle class="map-pin-dot" cx="${x}" cy="${y}" r="7" ${dot}/>
        <circle cx="${x}" cy="${y}" r="2.4" fill="${core}"/>
        <text class="map-pin-label" x="${labelX}" y="${labelY}" text-anchor="${anchor}">${label}</text>
      </g>`;
    })
    .join('');

  const middleEast = MIDDLE_EAST_PATHS.map((country) => {
    const focus = country.name === 'Israel' || country.name === 'Kuwait';
    return `<path class="map-country${focus ? ' is-focus' : ''}" data-country="${esc(country.name)}" d="${country.d}" fill-rule="evenodd"/>`;
  }).join('');

  return `<svg class="itokawa-map" viewBox="0 0 1000 560" role="group" aria-label="糸川英夫ゆかりの地の地図。日本と中東の7地点。ピンを押すと、その場所のメモへ移ります。">
    <title>糸川英夫ゆかりの地の地図</title>
    <desc>日本と中東の国境・海岸線を示す地図。東京、上田、道川海岸、内之浦、種子島、ベエルシェバ／セデボケル、クウェート南部にピンがある。クウェート南部は記憶・要確認。</desc>
    <rect width="1000" height="560" fill="#fffdf7"/>

    <rect class="map-panel" x="20" y="58" width="480" height="458" rx="8"/>
    <rect class="map-panel" x="530" y="58" width="450" height="458" rx="8"/>
    <text class="map-panel-title" x="260" y="36" text-anchor="middle">日本</text>
    <text class="map-panel-title" x="755" y="36" text-anchor="middle">中東</text>
    <text class="map-compass" x="486" y="82" text-anchor="end">北 ↑</text>
    <text class="map-compass" x="966" y="82" text-anchor="end">北 ↑</text>

    <defs>
      <clipPath id="middle-east-clip">
        <rect x="530" y="58" width="450" height="458" rx="8"/>
      </clipPath>
    </defs>

    <g aria-hidden="true">
      <path class="map-country" d="${JAPAN_PATH}" fill-rule="evenodd"/>
      <g clip-path="url(#middle-east-clip)">
        <path class="map-land" d="${MIDDLE_EAST_LAND_PATH}" fill-rule="evenodd"/>
        ${middleEast}
      </g>
    </g>

    <g class="map-labels" aria-hidden="true">
      ${renderLabels(JAPAN_LABELS)}
      ${renderLabels(MIDDLE_EAST_LABELS)}
    </g>

    ${pins}

    <text class="map-note" x="500" y="545" text-anchor="middle">
      地図: Natural Earth（パブリックドメイン） / ピンを押すと、その場所のメモへ移ります。
    </text>
  </svg>`;
}
