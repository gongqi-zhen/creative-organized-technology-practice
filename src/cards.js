import { BRAND } from './brand.js';
import { failureGate, formatDate, rankedCombos, topRisk } from './model.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function candidateRows(project) {
  const ranked = rankedCombos(project);
  const picked = ranked.filter((row) => row.shortlisted);
  return picked.length ? picked : ranked.slice(0, 5);
}

function risks(project, comboId, limit = 3) {
  return (project.steps.failure.byCombo[comboId] ?? [])
    .filter((factor) => factor.text.trim())
    .sort(
      (a, b) =>
        Number(b.impact) * Number(b.likelihood) -
          Number(a.impact) * Number(a.likelihood) ||
        Number(b.impact) - Number(a.impact),
    )
    .slice(0, limit);
}

function picks(project, row) {
  return Object.values(row.picks)
    .map((altId) =>
      project.steps.alternative.items.find((a) => a.id === altId),
    )
    .filter(Boolean)
    .map((a) => a.text);
}

function renderCard(project, row) {
  const top = topRisk(project, row.id);
  const note = project.steps.analysis.notes[row.id] || '';
  const gate = failureGate(project, row.id);
  const topRisks = risks(project, row.id);
  return `<article class="candidate-card">
    <header class="candidate-card-head">
      <span class="card-kicker">CANDIDATE</span>
      <span class="card-project">${esc(project.title)}</span>
    </header>
    <h1>${esc(row.name)}</h1>
    <p class="card-mission">使命：${esc(project.steps.mission.statement || '未記入')}</p>
    <div class="card-meta">
      <span>加重 ${row.score ?? '—'}</span>
      <span>網羅 ${row.coverage}/6</span>
      <span class="${gate.passed ? 'ok' : 'warn'}">失敗研究 ${gate.passed ? '通過' : '未通過'}</span>
      <span>更新 ${formatDate(project.updatedAt)}</span>
    </div>
    <section>
      <h2>構成</h2>
      <ul class="card-picks">
        ${picks(project, row).map((text) => `<li>${esc(text)}</li>`).join('') || '<li>未記入</li>'}
      </ul>
    </section>
    <section>
      <h2>評価メモ</h2>
      <p>${esc(note || '未記入')}</p>
    </section>
    <section>
      <h2>失敗要因（上位3件）</h2>
      ${
        topRisks.length
          ? `<div class="table-scroll">
              <table class="card-table">
                <thead><tr><th>要因</th><th>分類</th><th>影響×確率</th><th>制御</th><th>備え</th></tr></thead>
                <tbody>
                  ${topRisks
                    .map(
                      (risk) => `<tr>
                        <td>${esc(risk.text)}</td>
                        <td>${esc(risk.category)}</td>
                        <td>${risk.impact || 0} × ${risk.likelihood || 0}</td>
                        <td>${esc(risk.control || '—')}</td>
                        <td>${esc(risk.mitigation || '—')}</td>
                      </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          : '<p>未記入</p>'
      }
    </section>
    <section>
      <h2>最大リスクと備え</h2>
      ${
        top
          ? `<p class="card-risk"><strong>${esc(top.text)}</strong>（影響 ${top.impact || 0} × 起こりやすさ ${top.likelihood || 0} / 制御 ${esc(top.control || '未記入')}）</p>
             <p>備え：${esc(top.mitigation || '未記入')}</p>`
          : '<p>未記入</p>'
      }
    </section>
    <footer>${BRAND.title}（${BRAND.note}）</footer>
  </article>`;
}

export function renderCandidateCards(project) {
  const rows = candidateRows(project);
  if (!rows.length) {
    return `<div class="empty-state">
      <strong>候補がありません</strong>
      <p>システム合成で組み合わせを生成し、システム分析で短縮リストに入れてください。</p>
    </div>`;
  }
  return `<div class="candidate-cards">
    ${rows.map((row) => renderCard(project, row)).join('')}
  </div>`;
}
