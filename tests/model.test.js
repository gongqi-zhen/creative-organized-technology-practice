import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyCombinations,
  buildAiPrompt,
  createProject,
  createSampleProject,
  createTravelQuickStart,
  failureGate,
  failureStats,
  gateProgress,
  generateCombinations,
  hydrateProject,
  nextIncomplete,
  projectProgress,
  rankedCombos,
  serializeProject,
  serializeWorkspace,
  stepDone,
  stepStatus,
  topRisk,
  validateImport,
  weightedScore,
} from '../src/model.js';
import { toMarkdown } from '../src/markdown.js';
import { renderCandidateCards } from '../src/cards.js';
import { footstepsMarkdown } from '../src/itokawa.js';
import { renderItokawaMap } from '../src/itokawa-map.js';

test('新しいプロジェクトは12ステップの未着手状態で始まる', () => {
  const project = createProject('テスト');
  assert.equal(project.title, 'テスト');
  assert.equal(project.steps.synthesis.combos.length, 0);
  assert.equal(project.steps.analysis.shortlist.length, 0);
  assert.equal(projectProgress(project).done, 0);
  assert.equal(projectProgress(project).total, 12);
  assert.equal(nextIncomplete(project), 'insight');
  assert.equal(stepStatus(project, 'insight'), 'todo');
});

test('インサイトを書くと完了し、次は目標設定になる', () => {
  const project = createProject();
  project.steps.insight.maskedNeed = '昼休みに小さな旅をしたい';
  assert.equal(stepDone(project, 'insight'), true);
  assert.equal(projectProgress(project).done, 1);
  assert.equal(nextIncomplete(project), 'goal');
});

test('構成要素が1つでは現状分析は完了せず、記入中になる', () => {
  const project = createProject();
  project.steps.current.components.push({
    id: 'c1',
    name: '主食',
    function: '',
    notes: '',
  });
  assert.equal(stepDone(project, 'current'), false);
  assert.equal(stepStatus(project, 'current'), 'progress');
});

test('組み合わせの直積を生成する', () => {
  const components = [
    { id: 'a', name: '主食' },
    { id: 'b', name: '主菜' },
  ];
  const alternatives = [
    { id: 'a1', componentId: 'a', text: '白飯' },
    { id: 'a2', componentId: 'a', text: 'パン' },
    { id: 'b1', componentId: 'b', text: '生姜焼き' },
    { id: 'b2', componentId: 'b', text: '唐揚げ' },
    { id: 'b3', componentId: 'b', text: 'ファラフェル' },
  ];
  const result = generateCombinations(components, alternatives);
  assert.equal(result.total, 6);
  assert.equal(result.combos.length, 6);
  assert.equal(result.truncated, false);
  assert.equal(new Set(result.combos.map((c) => c.id)).size, 6);
  assert.ok(result.combos.some((c) => c.name === '白飯 × 唐揚げ'));
});

test('使わない代替案は組み合わせから外れる', () => {
  const components = [{ id: 'a', name: '主食' }];
  const alternatives = [
    { id: 'a1', componentId: 'a', text: '白飯', enabled: true },
    { id: 'a2', componentId: 'a', text: 'パン', enabled: false },
  ];
  const result = generateCombinations(components, alternatives);
  assert.equal(result.total, 1);
  assert.equal(result.combos[0].name, '白飯');
});

test('候補が多すぎるときは生成せず、総数を返す', () => {
  const alternatives = Array.from({ length: 1001 }, (_, i) => ({
    id: `a${i}`,
    componentId: 'a',
    text: `案${i}`,
  }));
  const result = generateCombinations([{ id: 'a', name: '要素' }], alternatives, {
    limit: 1000,
  });
  assert.equal(result.truncated, true);
  assert.equal(result.total, 1001);
  assert.equal(result.combos.length, 0);
});

test('代替案がない構成要素を報告する', () => {
  const result = generateCombinations(
    [{ id: 'a', name: '主食' }],
    [],
  );
  assert.deepEqual(result.missing, ['主食']);
});

test('サンプルは4つの構成要素から108通りを生成する', () => {
  const project = createSampleProject();
  assert.equal(project.steps.current.components.length, 4);
  assert.equal(project.steps.alternative.items.length, 13);
  assert.equal(project.steps.synthesis.combos.length, 108);
  assert.equal(new Set(project.steps.synthesis.combos.map((c) => c.id)).size, 108);
  assert.equal(
    Object.keys(project.steps.synthesis.combos[0].picks).length,
    4,
  );
});

test('再生成すると候補名は導出し直し、メモ・評価は残る', () => {
  const project = createSampleProject();
  const combo = project.steps.synthesis.combos[0];
  combo.name = 'おれの定食';
  combo.memo = '残しておく';
  project.steps.analysis.scores[combo.id] = {
    market: 5,
    cost: 4,
    rnd: 3,
    channel: 2,
    competitor: 5,
    facility: 4,
  };

  const result = applyCombinations(project);
  assert.equal(result.combos.length, 108);

  const again = project.steps.synthesis.combos.find((c) => c.id === combo.id);
  const expectedName = Object.keys(again.picks)
    .map(
      (componentId) =>
        project.steps.alternative.items.find(
          (a) => a.id === again.picks[componentId],
        ).text,
    )
    .join(' × ');
  assert.equal(again.name, expectedName);
  assert.notEqual(again.name, 'おれの定食');
  assert.equal(again.memo, '残しておく');
  assert.equal(project.steps.analysis.scores[combo.id].market, 5);
});

test('代替案を外すと、それを使う組み合わせと評価が消える', () => {
  const project = createSampleProject();
  const component = project.steps.current.components[0];
  const alt = project.steps.alternative.items.find(
    (a) => a.componentId === component.id,
  );
  const affected = project.steps.synthesis.combos.find((c) =>
    Object.values(c.picks).includes(alt.id),
  );

  project.steps.analysis.scores[affected.id] = { market: 5 };
  project.steps.analysis.shortlist = [affected.id];
  project.steps.failure.byCombo[affected.id] = [
    { id: 'f1', text: '特許', category: '特許', likelihood: 3, impact: 5 },
  ];
  project.steps.decision.comboId = affected.id;

  project.steps.alternative.items = project.steps.alternative.items.filter(
    (a) => a.id !== alt.id,
  );
  const result = applyCombinations(project);

  assert.equal(result.combos.length, 81);
  assert.equal(project.steps.analysis.scores[affected.id], undefined);
  assert.ok(!project.steps.analysis.shortlist.includes(affected.id));
  assert.equal(project.steps.failure.byCombo[affected.id], undefined);
  assert.equal(project.steps.decision.comboId, '');
});

test('重み付き評価は、採点済みの軸だけで平均する', () => {
  const score = weightedScore(
    { market: 5, cost: 3, rnd: 1 },
    { market: 3, cost: 1, rnd: 3 },
  );
  assert.deepEqual(score, { value: 3, coverage: 3 });

  assert.deepEqual(weightedScore({}, {}), { value: null, coverage: 0 });
  assert.deepEqual(weightedScore({ market: 5 }, { market: 3 }), {
    value: 5,
    coverage: 1,
  });
});

test('評価の高い候補が上位に並ぶ', () => {
  const project = createSampleProject();
  const [a, b] = project.steps.synthesis.combos;
  const high = { market: 5, cost: 5, rnd: 5, channel: 5, competitor: 5, facility: 5 };
  const low = { market: 1, cost: 1, rnd: 1, channel: 1, competitor: 1, facility: 1 };
  project.steps.analysis.scores[a.id] = high;
  project.steps.analysis.scores[b.id] = low;

  const ranked = rankedCombos(project);
  assert.equal(ranked[0].id, a.id);
  assert.equal(ranked[0].score, 5);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked.at(-1).score, null);
});

test('失敗研究の件数と目安を集計する', () => {
  const project = createSampleProject();
  const ids = project.steps.synthesis.combos.slice(0, 2).map((c) => c.id);
  project.steps.analysis.shortlist = ids;
  project.steps.failure.byCombo[ids[0]] = [
    { id: 'f1', text: '特許', category: '特許', likelihood: 3, impact: 4 },
  ];
  project.steps.failure.byCombo[ids[1]] = [
    { id: 'f2', text: '   ', category: 'その他', likelihood: 0, impact: 0 },
  ];

  const stats = failureStats(project);
  assert.equal(stats.byCombo[ids[0]], 1);
  assert.equal(stats.byCombo[ids[1]], 0);
  assert.equal(stats.total, 1);
  assert.equal(stats.target, 40);
  assert.equal(stats.ideal, 200);
});

test('壊れた・古いJSONを既定値で補う', () => {
  const project = hydrateProject({
    title: '古いテーマ',
    steps: { insight: { maskedNeed: '残っている' } },
    analysis: { weights: { market: 9 } },
  });

  assert.equal(project.title, '古いテーマ');
  assert.equal(project.steps.insight.maskedNeed, '残っている');
  assert.equal(project.steps.analysis.weights.market, 3);
  assert.equal(project.steps.feedback.loopTo, 'insight');
  assert.equal(project.steps.current.mode, '0->1');
});

test('JSONの読み込みは単体とワークスペースの両方を受け付ける', () => {
  const sample = createSampleProject();
  const roundTrip = validateImport(JSON.parse(serializeProject(sample)));
  assert.equal(roundTrip.length, 1);
  assert.equal(roundTrip[0].steps.synthesis.combos.length, 108);

  const workspace = validateImport({
    projects: [createProject('A'), createProject('B')],
  });
  assert.equal(workspace.length, 2);

  assert.throws(() => validateImport({}), /プロジェクト/);
  assert.throws(() => validateImport({ projects: [] }), /読み込める/);
});

test('Markdownに全体の流れと主要な内容が出る', () => {
  const project = createSampleProject();
  const markdown = toMarkdown(project);

  assert.match(markdown, /# ランチ定食を、もう一度つくる/);
  assert.match(markdown, /## I\. 引いて考える/);
  assert.match(markdown, /### 1\. インサイト（マスクド・ニード）/);
  assert.match(markdown, /### 3\. 使命分析/);
  assert.match(markdown, /### 5\. オルタナティブ/);
  assert.match(markdown, /108 通り/);
  assert.match(markdown, /## II\. 組み合わせ/);
  assert.match(markdown, /## III\. 試す/);
  assert.match(markdown, /イノベーションの必要条件/);
  assert.match(markdown, /手のひらの法則/);
});

test('ステップの完了状態が流れ図の色分けに反映できる', () => {
  const project = createSampleProject();
  assert.equal(stepStatus(project, 'insight'), 'done');
  assert.equal(stepStatus(project, 'goal'), 'done');
  assert.equal(stepStatus(project, 'mission'), 'done');
  assert.equal(stepStatus(project, 'current'), 'done');
  assert.equal(stepStatus(project, 'alternative'), 'done');
  assert.equal(stepStatus(project, 'synthesis'), 'done');
  assert.equal(stepStatus(project, 'analysis'), 'todo');
  assert.equal(stepStatus(project, 'failure'), 'todo');
});

test('使命の関門は、使命・誰のために・しないことが揃って通過する', () => {
  const project = createProject();
  project.steps.mission.statement = '小さく試す';
  assert.equal(stepDone(project, 'mission'), false);
  project.steps.mission.beneficiary = 'まず自分';
  assert.equal(stepDone(project, 'mission'), false);
  project.steps.mission.wontDo = '完璧な計画';
  assert.equal(stepDone(project, 'mission'), true);
});

test('失敗研究の関門は、3件・3分類・影響4以上の備えで通過する', () => {
  const project = createProject();
  project.steps.analysis.shortlist = ['cb_test'];
  project.steps.failure.byCombo.cb_test = [
    { id: 'f1', text: '特許', category: '特許', likelihood: 3, impact: 5, mitigation: '' },
    { id: 'f2', text: '規制', category: '法規制', likelihood: 2, impact: 3, mitigation: '' },
    { id: 'f3', text: '反発', category: '消費者の反応', likelihood: 3, impact: 2, mitigation: '' },
  ];
  assert.equal(failureGate(project, 'cb_test').passed, false);
  assert.equal(stepDone(project, 'failure'), false);

  project.steps.failure.byCombo.cb_test[0].mitigation = '回避設計を先に検討する';
  assert.equal(failureGate(project, 'cb_test').passed, true);
  assert.equal(stepDone(project, 'failure'), true);
});

test('決定の関門は、候補・理由・使命への貢献・反証条件・失敗研究で通過する', () => {
  const project = createSampleProject();
  const combos = project.steps.synthesis.combos.slice(0, 4);
  project.steps.analysis.shortlist = combos.map((c) => c.id);
  for (const c of combos) {
    project.steps.analysis.scores[c.id] = {
      market: 3,
      cost: 3,
      rnd: 3,
      channel: 3,
      competitor: 3,
      facility: 3,
    };
  }
  const combo = combos[0];
  project.steps.failure.byCombo[combo.id] = [
    { id: 'f1', text: '特許', category: '特許', likelihood: 3, impact: 5, mitigation: '回避設計' },
    { id: 'f2', text: '規制', category: '法規制', likelihood: 2, impact: 3, mitigation: '' },
    { id: 'f3', text: '反発', category: '消費者の反応', likelihood: 3, impact: 2, mitigation: '' },
  ];
  project.steps.decision.comboId = combo.id;
  project.steps.decision.rationale = '使命に合う';
  project.steps.decision.missionFit = '昼休みの旅に貢献する';
  assert.equal(stepDone(project, 'decision'), false);
  project.steps.decision.falsifier = '満足度が3.5を下回る';
  assert.equal(stepDone(project, 'decision'), true);
});

test('分析の関門は、短縮リストの全候補を6軸で採点して通過する', () => {
  const project = createSampleProject();
  const combos = project.steps.synthesis.combos.slice(0, 4);
  project.steps.analysis.shortlist = combos.map((c) => c.id);
  const full = {
    market: 3,
    cost: 3,
    rnd: 3,
    channel: 3,
    competitor: 3,
    facility: 3,
  };
  for (const c of combos.slice(0, 3)) {
    project.steps.analysis.scores[c.id] = { ...full };
  }
  assert.equal(stepDone(project, 'analysis'), false);
  project.steps.analysis.scores[combos[3].id] = { ...full };
  assert.equal(stepDone(project, 'analysis'), true);
});

test('6軸未満の候補には順位を付けず、完全評価の候補を上位にする', () => {
  const project = createSampleProject();
  const [partial, full] = project.steps.synthesis.combos;
  project.steps.analysis.scores[partial.id] = { market: 5 };
  project.steps.analysis.scores[full.id] = {
    market: 3,
    cost: 3,
    rnd: 3,
    channel: 3,
    competitor: 3,
    facility: 3,
  };

  const ranked = rankedCombos(project);
  assert.equal(ranked[0].id, full.id);
  assert.equal(ranked[0].full, true);
  assert.equal(ranked[0].rank, 1);
  const partialRow = ranked.find((row) => row.id === partial.id);
  assert.equal(partialRow.full, false);
  assert.equal(partialRow.rank, null);
  assert.equal(partialRow.coverage, 1);
});

test('小さな旅の例は、3要素×2案から8通りを生成する', () => {
  const project = createTravelQuickStart();
  assert.equal(project.steps.current.components.length, 3);
  assert.equal(project.steps.alternative.items.length, 6);
  assert.equal(project.steps.synthesis.combos.length, 8);
  assert.ok(project.steps.mission.statement.includes('日常の外側'));
  assert.ok(project.steps.mission.beneficiary);
  assert.ok(project.steps.mission.wontDo);
});

test('ワークスペース全体をJSONに書き出せる', () => {
  const a = createProject('A');
  const b = createSampleProject();
  const data = JSON.parse(serializeWorkspace([a, b]));
  assert.equal(data.version, 2);
  assert.equal(data.projects.length, 2);
  assert.equal(data.projects[1].steps.synthesis.combos.length, 108);
  assert.ok(data.exportedAt);
});

test('読み込み時に危険なIDを正規化し、属性経由のXSSを防ぐ', () => {
  const project = hydrateProject({
    id: 'x"><img src=x onerror=alert(1)>',
    title: '危険なID',
    steps: {
      current: {
        components: [
          { id: '../../etc/passwd', name: 'A' },
          { id: 'cmp_safe', name: 'B' },
        ],
      },
      alternative: {
        items: [
          { id: 'alt"><script>alert(1)</script>', componentId: '../../etc/passwd', text: '案' },
        ],
      },
      synthesis: {
        combos: [
          {
            id: 'cb_"><script>alert(1)</script>',
            picks: { '../../etc/passwd': 'alt"><script>alert(1)</script>' },
            name: '候補',
          },
        ],
      },
      analysis: {
        shortlist: ['cb_"><script>alert(1)</script>', 'cb_safe'],
        scores: { 'cb_"><script>alert(1)</script>': { market: 5 } },
      },
      failure: {
        byCombo: {
          'cb_"><script>alert(1)</script>': [
            { id: 'f"><script>', text: '失敗', category: '特許', mitigation: '' },
          ],
        },
      },
      decision: { comboId: 'cb_"><script>alert(1)</script>' },
    },
  });

  assert.match(project.id, /^prj_/);
  assert.match(project.steps.current.components[0].id, /^cmp_/);
  assert.match(project.steps.alternative.items[0].id, /^alt_/);
  assert.equal(project.steps.alternative.items[0].componentId, '');
  assert.match(project.steps.synthesis.combos[0].id, /^cb_/);
  assert.equal(project.steps.synthesis.combos[0].picks['../../etc/passwd'], undefined);
  assert.deepEqual(project.steps.analysis.shortlist, ['cb_safe']);
  assert.deepEqual(Object.keys(project.steps.analysis.scores), []);
  assert.deepEqual(Object.keys(project.steps.failure.byCombo), []);
  assert.equal(project.steps.decision.comboId, '');
});

test('一度に200件を超えるテーマは読み込まない', () => {
  const projects = Array.from({ length: 201 }, (_, i) => createProject(`T${i}`));
  assert.throws(() => validateImport({ projects }), /200件/);
});

test('全体の進捗とは別に、関門2つの通過を数える', () => {
  const project = createSampleProject();
  project.steps.analysis.shortlist = ['cb_test'];
  project.steps.failure.byCombo.cb_test = [];
  const before = gateProgress(project);
  assert.equal(before.passed, 1);
  assert.equal(before.total, 2);
  assert.equal(before.gates.mission, true);
  assert.equal(before.gates.failure, false);

  project.steps.failure.byCombo.cb_test = [
    { id: 'f1', text: '特許', category: '特許', likelihood: 3, impact: 5, mitigation: '回避設計' },
    { id: 'f2', text: '規制', category: '法規制', likelihood: 2, impact: 3, mitigation: '' },
    { id: 'f3', text: '反発', category: '消費者の反応', likelihood: 3, impact: 2, mitigation: '' },
  ];
  const after = gateProgress(project);
  assert.equal(after.passed, 2);
  assert.equal(after.gates.failure, true);
});

test('最大リスクは、影響×起こりやすさの大きい要因を選ぶ', () => {
  const project = createProject();
  project.steps.failure.byCombo.cb_test = [
    { id: 'f1', text: '特許', category: '特許', impact: 5, likelihood: 2, control: '不可', mitigation: '回避設計' },
    { id: 'f2', text: '法規制', category: '法規制', impact: 4, likelihood: 5, control: '可', mitigation: '先に相談' },
    { id: 'f3', text: '反発', category: '消費者の反応', impact: 3, likelihood: 3, control: '可', mitigation: '' },
  ];
  const risk = topRisk(project, 'cb_test');
  assert.equal(risk.text, '法規制');
  assert.equal(risk.impact, 4);
  assert.equal(risk.likelihood, 5);
});

test('評価メモは読み込み後も残る', () => {
  const project = hydrateProject({
    steps: { analysis: { notes: { cb_test: '市場性4：既に同じ行動がある。' } } },
  });
  assert.equal(
    project.steps.analysis.notes.cb_test,
    '市場性4：既に同じ行動がある。',
  );
});

test('AIプロンプトは答えを求めず、現在の文脈と問いだけを含む', () => {
  const project = createSampleProject();
  const prompt = buildAiPrompt(project, 'alternative');
  assert.match(prompt, /答えや評価を出さず/);
  assert.match(prompt, /テーマ: ランチ定食/);
  assert.match(prompt, /使命: 働く人の昼休み/);
  assert.match(prompt, /現在のステップ: オルタナティブ/);
  assert.match(prompt, /次に考えるべき問いを3つ/);
  assert.match(prompt, /答えや評価は書かないでください/);
});

test('候補カードは、構成・評価メモ・最大リスク・備えを含む', () => {
  const project = createSampleProject();
  const combo = project.steps.synthesis.combos[0];
  project.steps.analysis.shortlist = [combo.id];
  project.steps.analysis.scores[combo.id] = {
    market: 4,
    cost: 3,
    rnd: 3,
    channel: 3,
    competitor: 4,
    facility: 3,
  };
  project.steps.analysis.notes[combo.id] = '市場性4：既に同じ行動がある。';
  project.steps.failure.byCombo[combo.id] = [
    { id: 'f1', text: '特許', category: '特許', impact: 5, likelihood: 3, control: '不可', mitigation: '回避設計' },
    { id: 'f2', text: '規制', category: '法規制', impact: 3, likelihood: 2, control: '可', mitigation: '' },
    { id: 'f3', text: '反発', category: '消費者の反応', impact: 2, likelihood: 3, control: '可', mitigation: '' },
  ];
  const html = renderCandidateCards(project);
  assert.match(html, /candidate-card/);
  assert.match(html, /市場性4：既に同じ行動がある。/);
  assert.match(html, /特許/);
  assert.match(html, /回避設計/);
  assert.match(html, /失敗研究 通過/);
});

test('候補がないときの候補カードは、空状態を返す', () => {
  const project = createProject();
  const html = renderCandidateCards(project);
  assert.match(html, /候補がありません/);
  assert.doesNotMatch(html, /candidate-card"/);
});

test('足跡のMarkdownは、年譜・場所・訪問メモ・出典を含む', () => {
  const md = footstepsMarkdown({
    intro: '私のきっかけ。',
    notes: { kogai: '笄小学校の前で、父のことを思った。' },
    custom: [
      {
        id: 'place_test',
        name: '国分寺の記念碑',
        place: '東京都国分寺市',
        note: 'ペンシルロケットの水平発射の地。',
      },
    ],
  });
  assert.match(md, /# 糸川英夫の足跡/);
  assert.match(md, /私のきっかけ。/);
  assert.match(md, /笄小学校の前で/);
  assert.match(md, /国分寺の記念碑/);
  assert.match(md, /ペンシルロケットの水平発射の地。/);
  assert.match(md, /## 出典/);
});

test('足跡の地図は7つのピンとNatural Earthの国境データを含む', () => {
  const svg = renderItokawaMap();
  assert.equal((svg.match(/data-map-place=/g) ?? []).length, 7);
  assert.match(svg, /data-map-place="kogai"/);
  assert.match(svg, /東京・笄小学校/);
  assert.match(svg, /data-map-place="uchinoura"/);
  assert.match(svg, /data-map-place="kuwait"/);
  assert.match(svg, /map-pin unverified/);
  assert.match(svg, /記憶・要確認/);
  assert.match(svg, /data-country="Israel"/);
  assert.match(svg, /data-country="Kuwait"/);
  assert.match(svg, /class="map-land"/);
  assert.match(svg, /北海道/);
  assert.match(svg, /サウジアラビア/);
  assert.match(svg, /ベエルシェバ/);
  assert.match(svg, /セデボケル/);
  assert.match(svg, /Natural Earth/);
  assert.match(svg, /パブリックドメイン/);
});
