import {
  CRITERIA,
  LAWS,
  NODE_MAP,
  PHASES,
  STEP_ORDER,
} from './flow.js';
import {
  failureGate,
  failureStats,
  formatDate,
  projectProgress,
  rankedCombos,
  stepDone,
  topRisk,
} from './model.js';
import { BRAND } from './brand.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>');

const present = (v) => String(v ?? '').trim().length > 0;

function list(items) {
  const values = items.filter(present);
  if (!values.length) return '（未記入）';
  return values.map((v) => `- ${v}`).join('\n');
}

function field(label, value) {
  return `**${label}**\n\n${present(value) ? value : '（未記入）'}\n`;
}

function bulletBlock(items) {
  const values = items.filter((v) => present(v.text));
  if (!values.length) return '（未記入）';
  return values
    .map((v) => {
      const suffix = present(v.source) ? `（${v.source}）` : '';
      return `- ${v.text}${suffix}`;
    })
    .join('\n');
}

function comboName(project, id) {
  return (
    project.steps.synthesis.combos.find((c) => c.id === id)?.name ??
    '（候補が未選択）'
  );
}

function table(headers, rows) {
  if (!rows.length) return '（未記入）';
  const head = `| ${headers.join(' | ')} |`;
  const rule = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((r) => `| ${r.map(esc).join(' | ')} |`);
  return [head, rule, ...body].join('\n');
}

function stepHeading(id) {
  const node = NODE_MAP[id];
  if (!node) return `### ${id}`;
  const no = node.no ? `${node.no}. ` : '';
  const sub = node.sub ? `（${node.sub}）` : '';
  return `### ${no}${node.label}${sub}`;
}

function scoresRow(project, combo) {
  const row = project.steps.analysis.scores[combo.id] ?? {};
  return CRITERIA.map((c) => (row[c.id] ? String(row[c.id]) : '—'));
}

export function toMarkdown(project) {
  const lines = [];
  const push = (...xs) => lines.push(...xs);
  const progress = projectProgress(project);

  push(`# ${project.title}`, '');
  push(
    `- 作成日: ${formatDate(project.createdAt)}`,
    `- 更新日: ${formatDate(project.updatedAt)}`,
    `- 進捗: ${progress.done} / ${progress.total} ステップ`,
    '',
  );
  if (present(project.steps.mission.statement)) {
    push(`**使命**: ${project.steps.mission.statement}`, '');
  }
  push(
    '> 糸川英夫の創造性組織工学（Creative Organized Technology）の流れ——引いて考える、組み合わせ、試す——に沿って整理した記録。',
    '',
  );

  push('## 材料', '');
  for (const [id, label] of [
    ['techInfo', '技術情報バンク'],
    ['envResearch', '環境研究'],
    ['pmDecision', 'PMの決定'],
  ]) {
    push(`### ${label}`, '');
    push(present(project.notes[id]) ? project.notes[id] : '（未記入）', '');
  }

  for (const phase of PHASES) {
    push(`## ${phase.no}. ${phase.label}`, '');
    push(`_${phase.note}_`, '');
    const ids = STEP_ORDER.filter((id) => NODE_MAP[id]?.phase === phase.id);
    for (const id of ids) {
      const mark = stepDone(project, id) ? ' ●' : '';
      push(stepHeading(id) + mark, '');
      push(...stepBody(project, id));
      push('');
    }
  }

  push('## イノベーションの必要条件（3つの法則）', '');
  for (const law of LAWS) {
    const item = project.laws[law.id] ?? {};
    push(`- [${item.checked ? 'x' : ' '}] **${law.label}** — ${law.question}`);
    if (present(item.note)) push(`  - ${item.note}`);
  }
  push('');

  push('---', '');
  push(`${BRAND.name} — ${BRAND.descriptor}`, '');

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

function stepBody(project, id) {
  const out = [];
  const add = (...xs) => out.push(...xs);
  const s = project.steps;

  if (id === 'insight') {
    add(field('マスクド・ニード', s.insight.maskedNeed));
    add('**観察・インタビュー**', '', bulletBlock(s.insight.observations), '');
    add(field('仮説', s.insight.hypothesis));
  }

  if (id === 'goal') {
    add(field('目標', s.goal.statement));
    add(field('要求・制約', s.goal.requirements));
    add('**階段**', '');
    add(
      s.goal.stages.length
        ? s.goal.stages
            .map(
              (stage, i) =>
                `${i + 1}. ${present(stage.title) ? stage.title : '（未記入）'}${
                  present(stage.criteria) ? ` — ${stage.criteria}` : ''
                }`,
            )
            .join('\n')
        : '（未記入）',
      '',
    );
    add(field('巻き込む人・発表の場', s.goal.stakeholders));
    add(field('拍手のスポンサー', s.goal.sponsor));
  }

  if (id === 'mission') {
    add(field('使命', s.mission.statement));
    add(field('誰のために', s.mission.beneficiary));
    add(field('使命の候補と、それぞれでやめること', s.mission.alternatives));
    add(field('この使命を選んだ理由', s.mission.rationale));
    add(field('この使命を選ぶと、やらないこと', s.mission.wontDo));
    add(field('To do what（何をするか）', s.mission.toDoWhat));
    add(field('What for（何のために）', s.mission.whatFor));
    add(field('空間で引いて考える', s.mission.space));
    add(field('時間で引いて考える', s.mission.time));
    add(field('比較で引いて考える', s.mission.comparison));
  }

  if (id === 'current') {
    add(
      `**分析の立場**\n\n${
        s.current.mode === '1->10' ? '1→10（既存の改良）' : '0→1（新しいもの）'
      }\n`,
    );
    add('**構成要素**', '');
    add(
      table(
        ['構成要素', '機能', 'メモ'],
        s.current.components
          .filter((c) => present(c.name))
          .map((c) => [c.name, c.function || '—', c.notes || '—']),
      ),
      '',
    );
  }

  if (id === 'alternative') {
    const comps = s.current.components.filter((c) => present(c.name));
    if (!comps.length) {
      add('（構成要素が未記入です）', '');
    } else {
      for (const component of comps) {
        const items = s.alternative.items.filter(
          (a) => a.componentId === component.id,
        );
        add(`**${component.name}**`, '');
        add(
          table(
            ['代替案', '軸', '出所・手がかり', 'メモ', '使用'],
            items
              .filter((a) => present(a.text))
              .map((a) => [
                a.text,
                a.axis || '—',
                a.source || '—',
                a.memo || '—',
                a.enabled === false ? '外す' : '使う',
              ]),
          ),
          '',
        );
      }
    }
  }

  if (id === 'synthesis') {
    const total = s.synthesis.combos.length;
    add(`**列挙した組み合わせ**：${total} 通り`, '');
    const ranked = rankedCombos(project);
    const picked = ranked.filter((c) => c.shortlisted);
    const shown = picked.length ? picked : ranked.slice(0, 10);
    if (!total) {
      add('（未生成）', '');
    } else {
      if (picked.length) {
        add('**短縮リスト**', '');
      } else {
        add('**上位10件（暫定）**', '');
      }
      add(
        table(
          ['順位', '候補', '加重平均', '失敗要因'],
          shown.map((c) => [
            c.rank ?? '—',
            c.name,
            c.score ?? '—',
            `${c.failureCount} 件`,
          ]),
        ),
        '',
      );
      add('_全組み合わせはJSONに保存されています。_', '');
    }
  }

  if (id === 'analysis') {
    add('**評価の重み**', '');
    add(
      table(
        ['評価軸', '重み', '見方'],
        CRITERIA.map((c) => [
          c.label,
          project.steps.analysis.weights[c.id],
          c.desc,
        ]),
      ),
      '',
    );
    const ranked = rankedCombos(project);
    const picked = ranked.filter((c) => c.shortlisted);
    const shown = picked.length ? picked : ranked.slice(0, 10);
    if (!shown.length) {
      add('（評価した候補がありません）', '');
    } else {
      add('**候補の評価**', '');
      add(
        table(
          ['順位', '候補', ...CRITERIA.map((c) => c.short), '加重平均', '網羅', '失敗研究'],
          shown.map((c) => [
            c.rank ?? '—',
            c.name,
            ...scoresRow(project, c),
            c.score ?? '—',
            `${c.coverage}/6`,
            c.shortlisted ? '対象' : '—',
          ]),
        ),
        '',
      );
      const noted = shown.filter((c) =>
        present(project.steps.analysis.notes[c.id]),
      );
      if (noted.length) {
        add('**評価メモ**', '');
        for (const c of noted) {
          add(`- **${c.name}**: ${project.steps.analysis.notes[c.id]}`);
        }
        add('');
      }
    }
  }

  if (id === 'failure') {
    const stats = failureStats(project);
    const passed = project.steps.analysis.shortlist.filter((comboId) =>
      failureGate(project, comboId).passed,
    ).length;
    add(
      `**短縮リスト ${stats.combos} 件 / 関門通過 ${passed} 件 / 深掘り合計 ${stats.total} 件**`,
      '',
    );
    add('目安は1候補あたり20件、理想100件。関門は3件・3分類・影響4以上の備え。', '');
    if (!project.steps.analysis.shortlist.length) {
      add('（システム分析で候補を絞ってください）', '');
    } else {
      for (const comboId of project.steps.analysis.shortlist) {
        const factors = (s.failure.byCombo[comboId] ?? []).filter((f) =>
          present(f.text),
        );
        const gate = failureGate(project, comboId);
        add(
          `**${comboName(project, comboId)}**（${factors.length} 件 / 関門：${gate.passed ? '通過' : '未通過'}）`,
          '',
        );
        add(
          `要因 ${gate.count} 件 / 分類 ${gate.categories} / 影響4以上 ${gate.highImpact} 件 / 備え ${gate.mitigated ? 'あり' : 'なし'}`,
          '',
        );
        add(
          table(
            ['失敗要因', '分類', '制御', '起こりやすさ', '影響', '備え'],
            factors.map((f) => [
              f.text,
              f.category,
              f.control || '—',
              f.likelihood || '—',
              f.impact || '—',
              f.mitigation || '—',
            ]),
          ),
          '',
        );
      }
    }
  }

  if (id === 'decision') {
    const risk = topRisk(project, s.decision.comboId);
    const note = project.steps.analysis.notes[s.decision.comboId] || '';
    add(field('決定した候補', comboName(project, s.decision.comboId)));
    add(field('選択した候補の評価メモ', note));
    add(field('決めた理由', s.decision.rationale));
    add(field('使命への貢献', s.decision.missionFit));
    add(field('反証条件', s.decision.falsifier));
    add(field('反対意見', s.decision.dissent));
    add(
      field(
        '最大リスク',
        risk
          ? `${risk.text}（影響 ${risk.impact || 0} × 起こりやすさ ${risk.likelihood || 0} / 制御 ${risk.control || '未記入'}）\n\n備え：${risk.mitigation || '未記入'}`
          : '（失敗要因が未記入）',
      ),
    );
    add(
      field(
        '失敗研究の関門',
        failureGate(project, s.decision.comboId).passed ? '通過' : '未通過',
      ),
    );
    add(field('決定者', s.decision.decidedBy));
    add(field('決定日', s.decision.date ? formatDate(s.decision.date) : ''));
  }

  if (id === 'execution') {
    add(
      table(
        ['行動', '担当', '期限', '状態', 'メモ'],
        s.execution.actions
          .filter((a) => present(a.title))
          .map((a) => [
            a.title,
            a.owner || '—',
            a.due || '—',
            a.status,
            a.note || '—',
          ]),
      ),
      '',
    );
  }

  if (id === 'production') {
    add(field('成果', s.production.summary));
    add(field('世に出した日', s.production.launchedOn ? formatDate(s.production.launchedOn) : ''));
    add('**指標**', '');
    add(
      table(
        ['指標', '値'],
        s.production.metrics
          .filter((m) => present(m.label) || present(m.value))
          .map((m) => [m.label || '—', m.value || '—']),
      ),
      '',
    );
    add(field('メモ', s.production.notes));
  }

  if (id === 'feedback') {
    add(field('学び', s.feedback.learnings));
    add(
      field(
        '戻り先',
        NODE_MAP[s.feedback.loopTo]?.label ?? 'インサイト',
      ),
    );
    add(field('振り返り日', s.feedback.reviewedOn ? formatDate(s.feedback.reviewedOn) : ''));
  }

  if (!out.length) out.push('（未記入）', '');
  return out;
}
