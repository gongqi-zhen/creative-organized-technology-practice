import {
  CRITERIA,
  FAILURE_CATEGORIES,
  LAWS,
  LOOP_TARGETS,
  NODE_MAP,
  STEP_ORDER,
} from './flow.js';

export const VERSION = 2;

export function uid(prefix = 'id') {
  const rnd =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rnd}`;
}

export function nowISO() {
  return new Date().toISOString();
}

const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const arr = (v) => (Array.isArray(v) ? v : []);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const SAFE_ID = /^[A-Za-z0-9_~%:-]{1,512}$/;
const safeId = (value, prefix) => {
  const s = str(value);
  return SAFE_ID.test(s) ? s : uid(prefix);
};
const safeRef = (value) => {
  const s = str(value);
  return SAFE_ID.test(s) ? s : '';
};
const clampWeight = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(3, Math.max(1, Math.round(n))) : 2;
};
const clampScore = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(5, Math.max(0, Math.round(n))) : 0;
};

function emptySteps() {
  return {
    insight: { maskedNeed: '', observations: [], hypothesis: '' },
    goal: {
      statement: '',
      requirements: '',
      stages: [],
      stakeholders: '',
      sponsor: '',
    },
    mission: {
      statement: '',
      beneficiary: '',
      toDoWhat: '',
      whatFor: '',
      alternatives: '',
      rationale: '',
      wontDo: '',
      space: '',
      time: '',
      comparison: '',
    },
    current: { mode: '0->1', components: [] },
    alternative: { items: [] },
    synthesis: { combos: [] },
    analysis: {
      weights: Object.fromEntries(CRITERIA.map((c) => [c.id, c.defaultWeight])),
      scores: {},
      shortlist: [],
      notes: {},
    },
    failure: { byCombo: {} },
    decision: {
      comboId: '',
      rationale: '',
      missionFit: '',
      falsifier: '',
      dissent: '',
      decidedBy: '',
      date: '',
    },
    execution: { actions: [] },
    production: { summary: '', launchedOn: '', metrics: [], notes: '' },
    feedback: { learnings: '', loopTo: 'insight', reviewedOn: '' },
  };
}

export function createProject(title = '無題のテーマ') {
  return {
    version: VERSION,
    id: uid('prj'),
    title: str(title) || '無題のテーマ',
    createdAt: nowISO(),
    updatedAt: nowISO(),
    laws: Object.fromEntries(LAWS.map((l) => [l.id, { checked: false, note: '' }])),
    notes: { techInfo: '', envResearch: '', pmDecision: '' },
    steps: emptySteps(),
  };
}

export function hydrateProject(raw) {
  const p = createProject(str(raw?.title) || '無題のテーマ');
  if (!raw || typeof raw !== 'object') return p;

  p.id = safeId(raw.id, 'prj');
  p.createdAt = str(raw.createdAt) || p.createdAt;
  p.updatedAt = str(raw.updatedAt) || p.updatedAt;

  for (const law of LAWS) {
    const src = obj(raw.laws?.[law.id]);
    p.laws[law.id] = { checked: Boolean(src.checked), note: str(src.note) };
  }

  p.notes = {
    techInfo: str(raw.notes?.techInfo),
    envResearch: str(raw.notes?.envResearch),
    pmDecision: str(raw.notes?.pmDecision),
  };

  const s = obj(raw.steps);

  p.steps.insight = {
    maskedNeed: str(s.insight?.maskedNeed),
    observations: arr(s.insight?.observations).map((o) => ({
      id: safeId(o?.id, 'obs'),
      text: str(o?.text),
      source: str(o?.source),
    })),
    hypothesis: str(s.insight?.hypothesis),
  };

  p.steps.goal = {
    statement: str(s.goal?.statement),
    requirements: str(s.goal?.requirements),
    stages: arr(s.goal?.stages).map((x) => ({
      id: safeId(x?.id, 'stg'),
      title: str(x?.title),
      criteria: str(x?.criteria),
    })),
    stakeholders: str(s.goal?.stakeholders),
    sponsor: str(s.goal?.sponsor),
  };

  p.steps.mission = {
    statement: str(s.mission?.statement),
    beneficiary: str(s.mission?.beneficiary),
    toDoWhat: str(s.mission?.toDoWhat),
    whatFor: str(s.mission?.whatFor),
    alternatives: str(s.mission?.alternatives),
    rationale: str(s.mission?.rationale),
    wontDo: str(s.mission?.wontDo),
    space: str(s.mission?.space),
    time: str(s.mission?.time),
    comparison: str(s.mission?.comparison),
  };

  p.steps.current = {
    mode: s.current?.mode === '1->10' ? '1->10' : '0->1',
    components: arr(s.current?.components).map((c) => ({
      id: safeId(c?.id, 'cmp'),
      name: str(c?.name),
      function: str(c?.function),
      notes: str(c?.notes),
    })),
  };

  p.steps.alternative = {
    items: arr(s.alternative?.items).map((a) => ({
      id: safeId(a?.id, 'alt'),
      componentId: safeRef(a?.componentId),
      text: str(a?.text),
      axis: str(a?.axis) || '水平',
      source: str(a?.source),
      memo: str(a?.memo),
      enabled: a?.enabled !== false,
    })),
  };

  p.steps.synthesis = {
    combos: arr(s.synthesis?.combos).map((c) => ({
      id: safeId(c?.id, 'cb'),
      name: str(c?.name),
      picks: Object.fromEntries(
        Object.entries(obj(c?.picks))
          .filter(([k]) => SAFE_ID.test(k))
          .map(([k, v]) => [k, safeRef(v)]),
      ),
      memo: str(c?.memo),
    })),
  };

  const weights = {};
  for (const c of CRITERIA) {
    weights[c.id] = clampWeight(s.analysis?.weights?.[c.id] ?? c.defaultWeight);
  }
  const scores = {};
  for (const [comboId, row] of Object.entries(obj(s.analysis?.scores))) {
    if (!SAFE_ID.test(comboId)) continue;
    const clean = {};
    for (const c of CRITERIA) clean[c.id] = clampScore(row?.[c.id]);
    scores[comboId] = clean;
  }
  const notes = {};
  for (const [comboId, note] of Object.entries(obj(s.analysis?.notes))) {
    if (SAFE_ID.test(comboId)) notes[comboId] = str(note);
  }
  p.steps.analysis = {
    weights,
    scores,
    shortlist: [
      ...new Set(
        arr(s.analysis?.shortlist)
          .map(safeRef)
          .filter(Boolean),
      ),
    ],
    notes,
  };

  const byCombo = {};
  for (const [comboId, factors] of Object.entries(obj(s.failure?.byCombo))) {
    if (!SAFE_ID.test(comboId)) continue;
    byCombo[comboId] = arr(factors).map((f) => ({
      id: safeId(f?.id, 'fail'),
      text: str(f?.text),
      category: FAILURE_CATEGORIES.includes(f?.category) ? f.category : 'その他',
      likelihood: clampScore(f?.likelihood),
      impact: clampScore(f?.impact),
      control: ['可', '不可'].includes(f?.control) ? f.control : '',
      mitigation: str(f?.mitigation),
    }));
  }
  p.steps.failure = { byCombo };

  p.steps.decision = {
    comboId: safeRef(s.decision?.comboId),
    rationale: str(s.decision?.rationale),
    missionFit: str(s.decision?.missionFit),
    falsifier: str(s.decision?.falsifier),
    dissent: str(s.decision?.dissent),
    decidedBy: str(s.decision?.decidedBy),
    date: str(s.decision?.date),
  };

  p.steps.execution = {
    actions: arr(s.execution?.actions).map((a) => ({
      id: safeId(a?.id, 'act'),
      title: str(a?.title),
      owner: str(a?.owner),
      due: str(a?.due),
      status: ['未着手', '進行中', '完了'].includes(a?.status) ? a.status : '未着手',
      note: str(a?.note),
    })),
  };

  p.steps.production = {
    summary: str(s.production?.summary),
    launchedOn: str(s.production?.launchedOn),
    metrics: arr(s.production?.metrics).map((m) => ({
      id: safeId(m?.id, 'met'),
      label: str(m?.label),
      value: str(m?.value),
    })),
    notes: str(s.production?.notes),
  };

  p.steps.feedback = {
    learnings: str(s.feedback?.learnings),
    loopTo: LOOP_TARGETS.includes(s.feedback?.loopTo) ? s.feedback.loopTo : 'insight',
    reviewedOn: str(s.feedback?.reviewedOn),
  };

  return p;
}

/* ------------------------------------------------------------------ */
/* 組み合わせ                                                          */
/* ------------------------------------------------------------------ */

function comboIdFor(pickIds) {
  return `cb_${pickIds.map((id) => encodeURIComponent(id)).join('~')}`;
}

export function generateCombinations(
  components,
  alternatives,
  { limit = 1000, enabledOnly = true } = {},
) {
  const comps = arr(components).filter((c) => str(c.name).trim());
  if (!comps.length) {
    return { combos: [], total: 0, truncated: false, missing: ['構成要素がありません'] };
  }

  const groups = comps.map((component) =>
    arr(alternatives).filter(
      (a) =>
        a.componentId === component.id &&
        str(a.text).trim() &&
        (!enabledOnly || a.enabled !== false),
    ),
  );

  const missing = comps
    .filter((_, i) => groups[i].length === 0)
    .map((c) => str(c.name));

  if (missing.length) {
    return { combos: [], total: 0, truncated: false, missing };
  }

  const total = groups.reduce((n, g) => n * g.length, 1);
  if (total > limit) {
    return { combos: [], total, truncated: true, missing: [] };
  }

  const combos = [];
  const walk = (depth, picks) => {
    if (depth === comps.length) {
      const pickIds = picks.map((a) => a.id);
      combos.push({
        id: comboIdFor(pickIds),
        name: picks.map((a) => str(a.text)).join(' × '),
        picks: Object.fromEntries(comps.map((c, i) => [c.id, picks[i].id])),
        memo: '',
      });
      return;
    }
    for (const alt of groups[depth]) walk(depth + 1, [...picks, alt]);
  };
  walk(0, []);

  return { combos, total, truncated: false, missing: [] };
}

export function applyCombinations(project, options = {}) {
  const components = project.steps.current.components;
  const alternatives = project.steps.alternative.items;
  const result = generateCombinations(components, alternatives, options);
  if (result.truncated || result.missing.length) return result;

  const existing = new Map(
    project.steps.synthesis.combos.map((c) => [c.id, c]),
  );
  project.steps.synthesis.combos = result.combos.map((fresh) => {
    const old = existing.get(fresh.id);
    return old
      ? { ...fresh, memo: str(old.memo) }
      : fresh;
  });

  const ids = new Set(project.steps.synthesis.combos.map((c) => c.id));
  for (const id of Object.keys(project.steps.analysis.scores)) {
    if (!ids.has(id)) delete project.steps.analysis.scores[id];
  }
  project.steps.analysis.shortlist = project.steps.analysis.shortlist.filter((id) =>
    ids.has(id),
  );
  for (const id of Object.keys(project.steps.failure.byCombo)) {
    if (!ids.has(id)) delete project.steps.failure.byCombo[id];
  }
  if (project.steps.decision.comboId && !ids.has(project.steps.decision.comboId)) {
    project.steps.decision.comboId = '';
  }

  return { ...result, combos: project.steps.synthesis.combos };
}

/* ------------------------------------------------------------------ */
/* 評価                                                                */
/* ------------------------------------------------------------------ */

export function weightedScore(scores, weights) {
  let sum = 0;
  let weightSum = 0;
  let coverage = 0;
  for (const criterion of CRITERIA) {
    const score = clampScore(scores?.[criterion.id]);
    if (score >= 1) {
      const weight = clampWeight(weights?.[criterion.id] ?? criterion.defaultWeight);
      sum += score * weight;
      weightSum += weight;
      coverage += 1;
    }
  }
  return {
    value: weightSum ? Math.round((sum / weightSum) * 100) / 100 : null,
    coverage,
  };
}

export function rankedCombos(project) {
  const weights = project.steps.analysis.weights;
  const scores = project.steps.analysis.scores;
  const shortlist = new Set(project.steps.analysis.shortlist);
  const failure = project.steps.failure.byCombo;

  const rows = project.steps.synthesis.combos.map((combo) => {
    const { value, coverage } = weightedScore(scores[combo.id], weights);
    return {
      ...combo,
      score: value,
      coverage,
      failureCount: countFactors(failure[combo.id]),
      shortlisted: shortlist.has(combo.id),
    };
  });

  rows.sort((a, b) => {
    const aFull = a.coverage === CRITERIA.length && a.score !== null;
    const bFull = b.coverage === CRITERIA.length && b.score !== null;
    if (aFull !== bFull) return aFull ? -1 : 1;
    if (a.coverage !== b.coverage) return b.coverage - a.coverage;
    if (a.score !== b.score) return (b.score ?? 0) - (a.score ?? 0);
    return a.name.localeCompare(b.name, 'ja');
  });

  let rank = 0;
  return rows.map((row) => {
    const full = row.coverage === CRITERIA.length && row.score !== null;
    if (full) rank += 1;
    return { ...row, full, rank: full ? rank : null };
  });
}

export function countFactors(factors) {
  return arr(factors).filter((f) => str(f.text).trim()).length;
}

export function failureStats(project) {
  const shortlist = project.steps.analysis.shortlist;
  const byCombo = {};
  let total = 0;
  for (const id of shortlist) {
    const n = countFactors(project.steps.failure.byCombo[id]);
    byCombo[id] = n;
    total += n;
  }
  return {
    byCombo,
    total,
    combos: shortlist.length,
    target: shortlist.length * 20,
    ideal: shortlist.length * 100,
  };
}

/* ------------------------------------------------------------------ */
/* 進捗                                                                */
/* ------------------------------------------------------------------ */

const nonEmpty = (v) => str(v).trim().length > 0;

export function failureGate(project, comboId) {
  const factors = arr(project.steps.failure.byCombo[comboId]).filter((f) =>
    nonEmpty(f.text),
  );
  const categories = new Set(factors.map((f) => f.category).filter(Boolean));
  const highImpact = factors.filter((f) => Number(f.impact) >= 4);
  const mitigated =
    highImpact.length > 0 &&
    highImpact.every((f) => nonEmpty(f.mitigation));
  return {
    count: factors.length,
    categories: categories.size,
    highImpact: highImpact.length,
    mitigated,
    passed: factors.length >= 3 && categories.size >= 3 && mitigated,
  };
}

export function topRisk(project, comboId) {
  const factors = arr(project.steps.failure.byCombo[comboId]).filter((f) =>
    nonEmpty(f.text),
  );
  if (!factors.length) return null;
  return [...factors].sort(
    (a, b) =>
      Number(b.impact) * Number(b.likelihood) -
        Number(a.impact) * Number(a.likelihood) ||
      Number(b.impact) - Number(a.impact),
  )[0];
}

const doneRules = {
  insight: (p) => nonEmpty(p.steps.insight.maskedNeed),
  goal: (p) =>
    nonEmpty(p.steps.goal.statement) &&
    p.steps.goal.stages.length > 0 &&
    p.steps.goal.stages.every((s) => nonEmpty(s.title)),
  mission: (p) =>
    nonEmpty(p.steps.mission.statement) &&
    nonEmpty(p.steps.mission.beneficiary) &&
    nonEmpty(p.steps.mission.wontDo),
  current: (p) =>
    p.steps.current.components.length >= 2 &&
    p.steps.current.components.every((c) => nonEmpty(c.name)),
  alternative: (p) => {
    const comps = p.steps.current.components.filter((c) => nonEmpty(c.name));
    if (!comps.length) return false;
    return comps.every((c) =>
      p.steps.alternative.items.some(
        (a) => a.componentId === c.id && nonEmpty(a.text) && a.enabled !== false,
      ),
    );
  },
  synthesis: (p) => p.steps.synthesis.combos.length > 0,
  analysis: (p) => {
    const need = Math.min(4, p.steps.synthesis.combos.length);
    if (need === 0 || p.steps.analysis.shortlist.length < need) return false;
    return p.steps.analysis.shortlist.every((id) => {
      const { coverage } = weightedScore(
        p.steps.analysis.scores[id],
        p.steps.analysis.weights,
      );
      return coverage === CRITERIA.length;
    });
  },
  failure: (p) => {
    const shortlist = p.steps.analysis.shortlist;
    return (
      shortlist.length > 0 &&
      shortlist.every((id) => failureGate(p, id).passed)
    );
  },
  decision: (p) =>
    doneRules.mission(p) &&
    doneRules.analysis(p) &&
    nonEmpty(p.steps.decision.comboId) &&
    nonEmpty(p.steps.decision.rationale) &&
    nonEmpty(p.steps.decision.missionFit) &&
    nonEmpty(p.steps.decision.falsifier) &&
    failureGate(p, p.steps.decision.comboId).passed,
  execution: (p) =>
    p.steps.execution.actions.length > 0 &&
    p.steps.execution.actions.every((a) => nonEmpty(a.title)),
  production: (p) => nonEmpty(p.steps.production.summary),
  feedback: (p) => nonEmpty(p.steps.feedback.learnings),
};

const startedRules = {
  techInfo: (p) => nonEmpty(p.notes.techInfo),
  envResearch: (p) => nonEmpty(p.notes.envResearch),
  pmDecision: (p) => nonEmpty(p.notes.pmDecision),
  insight: (p) =>
    nonEmpty(p.steps.insight.maskedNeed) ||
    nonEmpty(p.steps.insight.hypothesis) ||
    p.steps.insight.observations.length > 0,
  goal: (p) =>
    nonEmpty(p.steps.goal.statement) ||
    nonEmpty(p.steps.goal.requirements) ||
    p.steps.goal.stages.length > 0 ||
    nonEmpty(p.steps.goal.stakeholders) ||
    nonEmpty(p.steps.goal.sponsor),
  mission: (p) =>
    Object.values(p.steps.mission).some((v) => nonEmpty(v)),
  current: (p) => p.steps.current.components.length > 0,
  alternative: (p) => p.steps.alternative.items.length > 0,
  synthesis: (p) => p.steps.synthesis.combos.length > 0,
  analysis: (p) =>
    Object.keys(p.steps.analysis.scores).length > 0 ||
    p.steps.analysis.shortlist.length > 0,
  failure: (p) =>
    Object.values(p.steps.failure.byCombo).some(
      (factors) => countFactors(factors) > 0,
    ),
  decision: (p) =>
    nonEmpty(p.steps.decision.comboId) ||
    nonEmpty(p.steps.decision.rationale) ||
    nonEmpty(p.steps.decision.missionFit) ||
    nonEmpty(p.steps.decision.falsifier) ||
    nonEmpty(p.steps.decision.dissent) ||
    nonEmpty(p.steps.decision.decidedBy),
  execution: (p) => p.steps.execution.actions.length > 0,
  production: (p) =>
    nonEmpty(p.steps.production.summary) ||
    nonEmpty(p.steps.production.launchedOn) ||
    p.steps.production.metrics.length > 0 ||
    nonEmpty(p.steps.production.notes),
  feedback: (p) =>
    nonEmpty(p.steps.feedback.learnings) ||
    nonEmpty(p.steps.feedback.reviewedOn),
};

export function stepDone(project, nodeId) {
  const rule = doneRules[nodeId];
  return rule ? Boolean(rule(project)) : nonEmpty(project.notes?.[nodeId]);
}

export function stepStatus(project, nodeId) {
  if (stepDone(project, nodeId)) return 'done';
  const started = startedRules[nodeId];
  return started && started(project) ? 'progress' : 'todo';
}

export function projectProgress(project) {
  const done = STEP_ORDER.filter((id) => stepDone(project, id)).length;
  return {
    done,
    total: STEP_ORDER.length,
    percent: Math.round((done / STEP_ORDER.length) * 100),
  };
}

export function gateProgress(project) {
  const gates = {
    mission: stepDone(project, 'mission'),
    failure: stepDone(project, 'failure'),
  };
  return {
    gates,
    passed: Object.values(gates).filter(Boolean).length,
    total: 2,
  };
}

export function nextIncomplete(project) {
  return STEP_ORDER.find((id) => !stepDone(project, id)) ?? 'feedback';
}

/* ------------------------------------------------------------------ */
/* サンプル                                                            */
/* ------------------------------------------------------------------ */

export function createSampleProject() {
  const p = createProject('ランチ定食を、もう一度つくる');

  p.steps.insight = {
    maskedNeed:
      '昼休みに、自分だけの小さな旅行をしたいのではないか。',
    observations: [
      {
        id: uid('obs'),
        text: '注文を決めるまでに、多くの人がメニューを2度見している。',
        source: '社員食堂の観察',
      },
      {
        id: uid('obs'),
        text: '海外料理の日は、いつもより会話が増える。',
        source: '食堂スタッフへの聞き取り',
      },
      {
        id: uid('obs'),
        text: '「今日は何にしよう」が、午前中の小さな楽しみになっている。',
        source: '利用者3人のデプスインタビュー',
      },
    ],
    hypothesis:
      '選ぶ時間そのものが価値であり、昼食は「気分を切り替える小さな旅」になっている。',
  };

  p.steps.goal = {
    statement: '108通りの組み合わせから、週替わりの定番ランチをつくる。',
    requirements:
      '社員食堂。平日昼。1食600円前後。主食・主菜・副菜・汁物の4品で構成する。',
    stages: [
      {
        id: uid('stg'),
        title: '第1段階：4品の候補を洗い出す',
        criteria: '各構成要素に3つ以上のオルタナティブがある。',
      },
      {
        id: uid('stg'),
        title: '第2段階：108通りを眺め、上位を絞る',
        criteria: '6軸の評価と失敗研究を経て、4〜5候補に絞る。',
      },
      {
        id: uid('stg'),
        title: '第3段階：週替わりで試験提供する',
        criteria: '4週間、売上と満足度を記録する。',
      },
    ],
    stakeholders: '調理スタッフ、社員、近隣の常連客。試食会を開いて発表する。',
    sponsor: '食堂の責任者。',
  };

  p.steps.mission = {
    statement: '働く人の昼休みに、選ぶ楽しさと旅の気分を届ける。',
    beneficiary: '昼休みを一人で過ごす社員と、毎日同じ顔ぶれで食事を作る食堂スタッフ。',
    toDoWhat: '昼食の選択肢を、組み合わせで生み出す。',
    whatFor: '毎日の昼を、少しだけ旅のようにする。',
    alternatives:
      '候補1：昼食を早く出す（やめること：選ぶ楽しさ）。候補2：海外料理の日を増やす（やめること：毎日の安定）。候補3：選ぶ時間そのものを価値にする（やめること：固定メニューの効率）。',
    rationale:
      '「選ぶ時間が楽しみ」というインサイトに最も合い、毎日の運用に無理なく組み込めるから。',
    wontDo:
      '高級食材の導入、遠方の提携店との連携、毎日メニューを変えること。',
    space:
      'イスラエルのピタパン、ファラフェル、フムス、レンズ豆のスープ。旅先の屋台を思い出す。',
    time:
      '定食の歴史、給食の歴史。昔の食堂が、いまより選択肢を楽しんでいたとしたら。',
    comparison:
      '弁当、ビュッフェ、屋台、機内食。異なる形式の「選ぶ」を比べる。',
  };

  p.steps.current = {
    mode: '0->1',
    components: [
      {
        id: uid('cmp'),
        name: '主食',
        function: '空腹を満たし、食事の土台をつくる。',
        notes: 'ご飯、パン、麺。',
      },
      {
        id: uid('cmp'),
        name: '主菜',
        function: '満足感と、その日の印象を決める。',
        notes: '肉、魚、豆。',
      },
      {
        id: uid('cmp'),
        name: '副菜',
        function: '彩りと食感を加え、栄養のバランスを取る。',
        notes: '野菜、豆、漬物。',
      },
      {
        id: uid('cmp'),
        name: '汁物',
        function: '口を潤し、食事全体をまとめる。',
        notes: '味噌汁、スープ。',
      },
    ],
  };

  const comps = p.steps.current.components;
  const alt = (componentId, text, axis, source, memo = '') => ({
    id: uid('alt'),
    componentId,
    text,
    axis,
    source,
    memo,
    enabled: true,
  });

  p.steps.alternative.items = [
    alt(comps[0].id, '白飯', '水平', 'いつもの食堂'),
    alt(comps[0].id, '味付きご飯', '垂直', '炊き込みご飯の歴史'),
    alt(comps[0].id, 'うどん', '水平', '麺類の日'),
    alt(comps[0].id, 'ピタパン', '水平', 'イスラエル旅行'),
    alt(comps[1].id, '生姜焼き', '水平', '定番'),
    alt(comps[1].id, '唐揚げ', '水平', '人気メニュー'),
    alt(comps[1].id, 'ファラフェル', '水平', 'イスラエル旅行'),
    alt(comps[2].id, 'ひじき', '水平', '和食の定番'),
    alt(comps[2].id, 'おひたし', '水平', '季節の野菜'),
    alt(comps[2].id, 'フムス', '水平', 'イスラエル旅行'),
    alt(comps[3].id, '味噌汁', '水平', '和食の定番'),
    alt(comps[3].id, 'お吸い物', '水平', '少し特別な日'),
    alt(comps[3].id, 'レンズ豆のスープ', '水平', 'イスラエル旅行'),
  ];

  p.laws.teNoHira.note =
    'まずは4品・108通りという、手のひらに乗る範囲から始める。';
  p.laws.hangyaku.note =
    '「定食は固定メニューである」という前例に反逆し、選ぶことを価値にする。';
  p.laws.monogatari.note =
    '「昼休みに小さな旅をする」という物語で、食堂のスタッフと利用者を巻き込む。';

  applyCombinations(p);
  return p;
}

// 15分で「組み合わせが候補を生む」体験に着地するための、小さな旅の例。
export function createTravelQuickStart() {
  const p = createProject('週末の小さな旅を設計する');

  p.steps.insight = {
    maskedNeed:
      '近場でも、日常から離れた気分になりたいのではないか。',
    observations: [
      {
        id: uid('obs'),
        text: '遠出の計画を立てるだけで満足して、実行しない週末が多い。',
        source: '自分の1か月の記録',
      },
      {
        id: uid('obs'),
        text: '半日でも、知らない道を歩くと1日分の気分転換になる。',
        source: '近所の散歩の記録',
      },
    ],
    hypothesis:
      '旅に必要なのは距離ではなく、「知らないものに出会う時間」ではないか。',
  };

  p.steps.goal = {
    statement: '行き先・時間・同伴者の組み合わせから、週末の小さな旅を8通りつくる。',
    requirements:
      '土日のどちらか。移動は2時間以内。予算は3,000円以内。準備は前日までに30分。',
    stages: [
      {
        id: uid('stg'),
        title: '第1段階：3つの要素を決める',
        criteria: '行き先・時間・同伴者の3つに絞る。',
      },
      {
        id: uid('stg'),
        title: '第2段階：8通りから1つ選ぶ',
        criteria: '今週末に実行できるものを1つ選ぶ。',
      },
    ],
    stakeholders: '一緒に行く友人、行き先の店の人。帰りに写真を1枚共有する。',
    sponsor: '週末に付き合ってくれる友人。',
  };

  p.steps.mission = {
    statement: '週末の数時間で、日常の外側に触れる。',
    beneficiary: '平日を家と職場の往復で終えてしまう人。',
    toDoWhat: '小さな旅の選択肢を、組み合わせで生み出す。',
    whatFor: '遠出しなくても、日常に「知らない」を持ち帰る。',
    alternatives:
      '候補1：遠方への旅行（やめること：気軽さ）。候補2：家で過ごす（やめること：外の刺激）。候補3：近場の小さな旅（やめること：完璧な計画）。',
    rationale:
      '距離より「知らないものに出会う時間」が大事だというインサイトに合うから。',
    wontDo:
      '遠方への旅行、長時間の移動、完璧な計画、予算を超える体験。',
    space:
      '山、海、知らない町。イスラエルのベエルシェバやセデボケルの、乾いた景色と静けさ。',
    time:
      '昔の旅日記、子どもの頃の遠足。時間を遡ると、距離より発見が残っている。',
    comparison:
      '日帰り温泉、美術館、散歩、ピクニック。異なる「半日」を比べる。',
  };

  p.steps.current = {
    mode: '0->1',
    components: [
      {
        id: uid('cmp'),
        name: '行き先',
        function: '日常の外側に連れていく。',
        notes: '山か海。',
      },
      {
        id: uid('cmp'),
        name: '時間',
        function: '旅の密度を決める。',
        notes: '半日か1日。',
      },
      {
        id: uid('cmp'),
        name: '同伴者',
        function: '体験の共有の仕方を決める。',
        notes: 'ひとりか友人。',
      },
    ],
  };

  const comps = p.steps.current.components;
  const alt = (componentId, text, axis, source) => ({
    id: uid('alt'),
    componentId,
    text,
    axis,
    source,
    memo: '',
    enabled: true,
  });

  p.steps.alternative.items = [
    alt(comps[0].id, '山', '水平', '近場の低山'),
    alt(comps[0].id, '海', '水平', '海沿いの町'),
    alt(comps[1].id, '半日', '水平', '土曜の午後'),
    alt(comps[1].id, '1日', '水平', '日曜の朝から'),
    alt(comps[2].id, 'ひとり', '水平', '自分のペース'),
    alt(comps[2].id, '友人', '水平', '一緒に発見する'),
  ];

  p.laws.teNoHira.note =
    'まずは半日・3,000円以内の、手のひらに乗る旅から。';
  p.laws.hangyaku.note =
    '「旅は遠くへ行くもの」という前例に反逆し、近場で知らないものに出会う。';
  p.laws.monogatari.note =
    '「週末に小さな旅をした」という物語を、友人に共有する。';

  applyCombinations(p);
  return p;
}

/* ------------------------------------------------------------------ */
/* 入出力                                                              */
/* ------------------------------------------------------------------ */

export function validateImport(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('JSONの形が正しくありません。');
  }

  let list;
  if (Array.isArray(data.projects)) {
    list = data.projects;
  } else if (data.steps || data.title) {
    list = [data];
  } else {
    throw new Error('プロジェクトのデータが見つかりません。');
  }

  if (!list.length) throw new Error('読み込めるプロジェクトがありません。');
  if (list.length > 200) {
    throw new Error('一度に読み込めるテーマは200件までです。');
  }

  return list.map((raw) => {
    if (!raw || typeof raw !== 'object') {
      throw new Error('プロジェクトのデータが壊れています。');
    }
    return hydrateProject(raw);
  });
}

export function serializeProject(project) {
  return JSON.stringify(project, null, 2);
}

export function serializeWorkspace(projects) {
  return JSON.stringify(
    {
      version: VERSION,
      exportedAt: nowISO(),
      projects,
    },
    null,
    2,
  );
}

// AIには答えを出させず、問いだけを受け取るためのプロンプト。
// 生成AI連携のAPIは持たない。コピーして、自分の対話相手に渡す。
export function buildAiPrompt(project, nodeId) {
  const node = NODE_MAP[nodeId] ?? NODE_MAP.insight;
  const components = project.steps.current.components
    .map((c) => str(c.name).trim())
    .filter(Boolean);
  const alternatives = project.steps.alternative.items.filter(
    (a) => str(a.text).trim() && a.enabled !== false,
  );
  const chosen = project.steps.synthesis.combos.find(
    (c) => c.id === project.steps.decision.comboId,
  );
  const facts = [
    nonEmpty(project.steps.insight.maskedNeed) &&
      `- インサイト: ${project.steps.insight.maskedNeed}`,
    nonEmpty(project.steps.mission.statement) &&
      `- 使命: ${project.steps.mission.statement}`,
    components.length > 0 && `- 構成要素: ${components.join('、')}`,
    alternatives.length > 0 && `- 代替案: ${alternatives.length} 件`,
    project.steps.synthesis.combos.length > 0 &&
      `- 組み合わせ: ${project.steps.synthesis.combos.length} 通り`,
    project.steps.analysis.shortlist.length > 0 &&
      `- 短縮リスト: ${project.steps.analysis.shortlist.length} 件`,
    chosen && `- 選んだ候補: ${chosen.name}`,
  ].filter(Boolean);

  return [
    'あなたは創造性組織工学の対話相手です。',
    '答えや評価を出さず、私に問いを返してください。',
    '',
    `テーマ: ${project.title}`,
    `現在のステップ: ${node.label}`,
    `このステップの狙い: ${node.lead}`,
    '',
    'これまでの記録:',
    ...(facts.length ? facts : ['- まだ記録がありません。']),
    '',
    '私が今考えていること:',
    '（ここに、今の考えを書いてください）',
    '',
    '次に考えるべき問いを3つ、短くください。答えや評価は書かないでください。',
  ].join('\n');
}

export function formatDate(iso, fallback = '—') {
  if (!iso) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-');
    return `${y}/${m}/${d}`;
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function formatDateTime(iso, fallback = '—') {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function todayInputValue() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
