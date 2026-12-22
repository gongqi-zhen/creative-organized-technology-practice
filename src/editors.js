import {
  CRITERIA,
  FAILURE_CATEGORIES,
  LAWS,
  LENSES,
  LENS_GROUPS,
  NODE_MAP,
  PHASES,
  STEP_ORDER,
} from './flow.js';
import {
  failureGate,
  failureStats,
  rankedCombos,
  topRisk,
  stepDone,
  stepStatus,
} from './model.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const cid = (path) => `f_${path.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

const STATUS_LABEL = {
  todo: '未着手',
  progress: '記入中',
  done: '完了',
};

const DONE_TEXT = {
  insight: 'マスクド・ニードを記入する',
  goal: '目標と、階段を1つ以上つくる',
  mission: '使命・誰のために・しないことを書く',
  current: '構成要素を2つ以上に分ける',
  alternative: '各構成要素に代替案を1つ以上出す',
  synthesis: '組み合わせを生成する',
  analysis: '4〜5個を選び、6軸すべてを採点する',
  failure: '各候補に3件以上・3分類以上、影響4以上に備えを書く（目安20、理想100）',
  decision: '使命・分析の関門通過後、候補・理由・使命への貢献・反証条件を書く',
  execution: '行動を1つ以上決める',
  production: '成果を記録する',
  feedback: '学びを記録する',
};

/* ------------------------------------------------------------------ */
/* 部品                                                                */
/* ------------------------------------------------------------------ */

function inputControl(path, value, opts = {}) {
  const { type = 'text', placeholder = '', rows = 0 } = opts;
  const id = cid(path);
  if (rows) {
    return `<textarea id="${id}" class="input" rows="${rows}" data-path="${esc(path)}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
  }
  return `<input id="${id}" class="input" type="${type}" value="${esc(value)}" data-path="${esc(path)}" placeholder="${esc(placeholder)}" autocomplete="off">`;
}

function textField({ label, path, value, hint = '', placeholder = '', type = 'text', rows = 0, className = '' }) {
  return `<div class="field ${className}">
    <label class="field-label" for="${cid(path)}">${label}</label>
    ${inputControl(path, value, { type, placeholder, rows })}
    ${hint ? `<p class="field-hint">${hint}</p>` : ''}
  </div>`;
}

function selectField({
  label,
  path,
  value,
  options,
  hint = '',
  className = '',
  rerender = false,
}) {
  return `<div class="field ${className}">
    <label class="field-label" for="${cid(path)}">${label}</label>
    <select id="${cid(path)}" class="input" data-path="${esc(path)}" ${rerender ? 'data-rerender="true"' : ''}>
      ${options
        .map(
          (o) =>
            `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`,
        )
        .join('')}
    </select>
    ${hint ? `<p class="field-hint">${hint}</p>` : ''}
  </div>`;
}

function inlineForm(name, fields, label, attrs = '') {
  return `<form class="inline-form" data-form="${name}" ${attrs}>
    ${fields
      .map(
        (f) => `<input class="input" name="${f.name}" type="${f.type ?? 'text'}" placeholder="${esc(f.placeholder ?? '')}" aria-label="${esc(f.placeholder || f.name)}" ${f.required ? 'required' : ''} autocomplete="off">`,
      )
      .join('')}
    <button class="btn btn-sm" type="submit">${label}</button>
  </form>`;
}

function emptyState(title, body, link = '') {
  return `<div class="empty-state">
    <strong>${title}</strong>
    <p>${body}</p>
    ${link}
  </div>`;
}

function removeButton(path, index, label = '削除') {
  return `<button class="icon-btn" type="button" data-action="remove-item" data-path="${esc(path)}" data-index="${index}" aria-label="${label}" title="${label}">×</button>`;
}

/* ------------------------------------------------------------------ */
/* 各ステップの本文                                                     */
/* ------------------------------------------------------------------ */

function inputBody(project, node, ui) {
  const path = `notes.${node.id}`;
  const placeholders = {
    techInfo:
      '例）社内に古い真空ポンプがある。特許〇〇は2028年に切れる。若手に流体の実験経験者がいる。',
    envResearch:
      '例）2026年から規制が変わる。近隣に競合店ができる。海外では〇〇が流行している。',
    pmDecision:
      '例）2026-04-01、部長会で予算1,000万円と9月末の期限を決定。担当は企画部。',
  };
  return `
    <div class="callout">
      <strong>${node.id === 'pmDecision' ? '決定は、あとから検証できる形で残す' : '材料は、インサイトの観察を支える'}</strong>
      <p>${node.id === 'pmDecision' ? '誰が、いつ、何を決めたか。前提が変わったら、ここに戻ります。' : 'ここに集めた技術と環境の情報が、「引いて考える」の材料になります。'}</p>
    </div>
    ${textField({
      label: 'ノート',
      path,
      value: project.notes[node.id],
      rows: 10,
      placeholder: placeholders[node.id],
      hint: '箇条書きで構いません。出所と日付も添えてください。',
    })}
    <div class="link-row">
      <a class="chip-link" href="#/p/${esc(project.id)}/insight">インサイトへ →</a>
    </div>
  `;
}

function insightBody(project, node) {
  const s = project.steps.insight;
  return `
    <div class="callout">
      <strong>まだ言葉になっていないニーズを探す</strong>
      <p>技術情報バンクと環境研究を持ち込み、空間・時間・比較で「引いて」考えます。</p>
      <div class="link-row">
        <a class="chip-link" href="#/p/${esc(project.id)}/techInfo">技術情報バンク</a>
        <a class="chip-link" href="#/p/${esc(project.id)}/envResearch">環境研究</a>
      </div>
    </div>
    ${textField({
      label: 'マスクド・ニード（本人も気づいていない本音）',
      path: 'steps.insight.maskedNeed',
      value: s.maskedNeed,
      rows: 4,
      placeholder: '例）昼休みに、自分だけの小さな旅行をしたいのではないか。',
      hint: '解決策ではなく、欲求・感情・文脈で書く。',
    })}
    <div class="field-group">
      <div class="group-head">
        <h3>観察・インタビュー</h3>
        <span class="count">${s.observations.length} 件</span>
      </div>
      ${s.observations
        .map(
          (o, i) => `<div class="list-row obs-row">
            <input class="input" data-path="steps.insight.observations.${i}.text" value="${esc(o.text)}" placeholder="見たこと・聞いたこと">
            <input class="input" data-path="steps.insight.observations.${i}.source" value="${esc(o.source)}" placeholder="出所（誰・どこ）">
            ${removeButton('steps.insight.observations', i)}
          </div>`,
        )
        .join('') || '<p class="muted">まだ観察がありません。事実を1つから。</p>'}
      ${inlineForm('add-observation', [
        { name: 'text', placeholder: '観察した事実・発言', required: true },
        { name: 'source', placeholder: '出所（誰・どこ）' },
      ], '観察を追加')}
    </div>
    ${textField({
      label: 'インサイトの仮説',
      path: 'steps.insight.hypothesis',
      value: s.hypothesis,
      rows: 3,
      placeholder: '例）選ぶ時間そのものが価値であり、昼食は気分を切り替える小さな旅になっている。',
    })}
  `;
}

function goalBody(project) {
  const g = project.steps.goal;
  return `
    <div class="callout">
      <strong>要求から始め、階段を設計する</strong>
      <p>能力創造法：Step1 要求から / Step2 階段 / Step3 他人を巻き込む / Step4 拍手のスポンサー。</p>
    </div>
    ${textField({
      label: '目標（達成したい状態）',
      path: 'steps.goal.statement',
      value: g.statement,
      rows: 2,
      placeholder: '例）108通りの組み合わせから、週替わりの定番ランチをつくる。',
    })}
    ${textField({
      label: '要求・制約',
      path: 'steps.goal.requirements',
      value: g.requirements,
      rows: 3,
      placeholder: '例）社員食堂。平日昼。1食600円前後。主食・主菜・副菜・汁物の4品。',
      hint: '自分の現在の能力ではなく、何を要求されているかから。',
    })}
    <div class="field-group">
      <div class="group-head">
        <h3>目標までの階段</h3>
        <span class="count">${g.stages.length} 段</span>
      </div>
      ${g.stages
        .map(
          (stage, i) => `<div class="item-card stage-card">
            <div class="item-head">
              <span class="item-no">階段 ${i + 1}</span>
              ${removeButton('steps.goal.stages', i)}
            </div>
            <input class="input" data-path="steps.goal.stages.${i}.title" value="${esc(stage.title)}" placeholder="段階の名前（例：第1段階：4品の候補を洗い出す）">
            <input class="input" data-path="steps.goal.stages.${i}.criteria" value="${esc(stage.criteria)}" placeholder="達成条件">
          </div>`,
        )
        .join('') || '<p class="muted">階段はまだありません。最初の一段を。</p>'}
      ${inlineForm('add-stage', [
        { name: 'title', placeholder: '段階の名前', required: true },
        { name: 'criteria', placeholder: '達成条件' },
      ], '階段を追加')}
      <p class="field-hint">新聞紙1日分の細かさで。一段上がるたびに、次の景色が変わるように。</p>
    </div>
    <div class="grid-2">
      ${textField({
        label: '巻き込む人・発表の場',
        path: 'steps.goal.stakeholders',
        value: g.stakeholders,
        rows: 3,
        placeholder: '例）調理スタッフ、社員、近隣の常連客。試食会で発表する。',
      })}
      ${textField({
        label: '拍手のスポンサー',
        path: 'steps.goal.sponsor',
        value: g.sponsor,
        placeholder: '例）食堂の責任者。',
        hint: '応援してくれる人を、1人。',
      })}
    </div>
  `;
}

function missionBody(project) {
  const s = project.steps.mission;
  return `
    <div class="callout">
      <strong>使命が変われば、アイデアが変わる</strong>
      <p>水槽の使命を「魚を生かす」と置くか、「魚を鑑賞する」と置くか。使命分析は、その後の設計を決めます。</p>
    </div>
    ${textField({
      label: '使命（誰のために、何を成すか）',
      path: 'steps.mission.statement',
      value: s.statement,
      rows: 3,
      placeholder: '例）働く人の昼休みに、選ぶ楽しさと旅の気分を届ける。',
    })}
    ${textField({
      label: '誰のために（その一人は誰か）',
      path: 'steps.mission.beneficiary',
      value: s.beneficiary,
      rows: 2,
      placeholder: '例）昼休みを一人で過ごす社員と、毎日同じ顔ぶれで食事を作る食堂スタッフ。',
      hint: '「みんな」ではなく、具体的な一人から。',
    })}
    ${textField({
      label: '使命の候補（2〜3つ）と、それぞれでやめること',
      path: 'steps.mission.alternatives',
      value: s.alternatives,
      rows: 4,
      placeholder:
        '候補1：……（やめること：……）\n候補2：……（やめること：……）\n候補3：……（やめること：……）',
      hint: '候補を並べると、使命は「選ぶもの」になります。',
    })}
    <div class="grid-2">
      ${textField({
        label: 'この使命を選んだ理由',
        path: 'steps.mission.rationale',
        value: s.rationale,
        rows: 3,
        placeholder: '例）「選ぶ時間が楽しみ」というインサイトに最も合うから。',
      })}
      ${textField({
        label: 'この使命を選ぶと、やらないこと',
        path: 'steps.mission.wontDo',
        value: s.wontDo,
        rows: 3,
        placeholder: '例）高級食材の導入、遠方の提携店、毎日メニューを変えること。',
        hint: '「しないこと」が、使命を強くする。',
      })}
    </div>
    <div class="grid-2">
      ${textField({
        label: 'To do what（何をするか）',
        path: 'steps.mission.toDoWhat',
        value: s.toDoWhat,
        placeholder: '例）昼食の選択肢を、組み合わせで生み出す。',
      })}
      ${textField({
        label: 'What for（何のために）',
        path: 'steps.mission.whatFor',
        value: s.whatFor,
        placeholder: '例）毎日の昼を、少しだけ旅のようにする。',
      })}
    </div>
    <div class="field-group">
      <div class="group-head"><h3>引いて考える</h3></div>
      <div class="grid-3">
        ${textField({
          label: '空間で引く',
          path: 'steps.mission.space',
          value: s.space,
          rows: 4,
          placeholder: '場所を変える、旅をする。',
          hint: '都市と地方、日本と海外。',
        })}
        ${textField({
          label: '時間で引く',
          path: 'steps.mission.time',
          value: s.time,
          rows: 4,
          placeholder: '歴史を遡る。',
          hint: '業界・技術・日本・世界の歴史。',
        })}
        ${textField({
          label: '比較で引く',
          path: 'steps.mission.comparison',
          value: s.comparison,
          rows: 4,
          placeholder: '異質なものと比べる。',
          hint: '弁当、ビュッフェ、屋台、機内食。',
        })}
      </div>
    </div>
  `;
}

function currentBody(project) {
  const s = project.steps.current;
  return `
    <div class="callout">
      <strong>対象を、構成要素に分ける</strong>
      <p>0→1なら一次部品レベルまでシンプルに。1→10なら、使命に照らして要素を再定義します。</p>
    </div>
    ${selectField({
      label: '分析の立場',
      path: 'steps.current.mode',
      value: s.mode,
      options: [
        { value: '0->1', label: '0→1：まったく新しいものをつくる' },
        { value: '1->10', label: '1→10：既存のものを改良する' },
      ],
      hint: '0→1では、構成要素を4つ前後に絞るのがコツ。',
      rerender: true,
    })}
    <div class="callout quiet">
      <strong>${s.mode === '1->10' ? '1→10の視点' : '0→1の視点'}</strong>
      <p>${
        s.mode === '1->10'
          ? '変えてはいけない要素を1つ決め、使命に照らして要素を再定義する。'
          : '構成要素は4つ前後、一次部品レベルまで。新しい組み合わせが入る余白を残す。'
      }</p>
    </div>
    <div class="field-group">
      <div class="group-head">
        <h3>構成要素</h3>
        <span class="count">${s.components.length} 個</span>
      </div>
      ${s.components
        .map(
          (c, i) => `<div class="item-card">
            <div class="item-head">
              <span class="item-no">構成要素 ${i + 1}</span>
              ${removeButton('steps.current.components', i)}
            </div>
            <div class="grid-2">
              <input class="input" data-path="steps.current.components.${i}.name" value="${esc(c.name)}" placeholder="構成要素（例：主食）">
              <input class="input" data-path="steps.current.components.${i}.function" value="${esc(c.function)}" placeholder="機能（何を担うか）">
            </div>
            <input class="input" data-path="steps.current.components.${i}.notes" value="${esc(c.notes)}" placeholder="メモ（例：ご飯、パン、麺）">
          </div>`,
        )
        .join('') || '<p class="muted">まだ構成要素がありません。「馬車＋エンジン」のように、大きく2つから。</p>'}
      ${inlineForm('add-component', [
        { name: 'name', placeholder: '構成要素（例：主食）', required: true },
        { name: 'function', placeholder: '機能（何を担うか）' },
      ], '構成要素を追加')}
    </div>
    <div class="callout quiet">
      <strong>分解のしかた</strong>
      <p>PBS：部品で分ける / FBS：機能で分ける / WBS：作業で分ける。目的に合わせて使い分けます。</p>
    </div>
  `;
}

function alternativeBody(project, node, ui) {
  const comps = project.steps.current.components.filter((c) => c.name.trim());
  const items = project.steps.alternative.items;
  if (!comps.length) {
    return emptyState(
      '先に構成要素を分けましょう',
      'オルタナティブは、構成要素ごとに出すものです。現状分析で要素を2つ以上つくってください。',
      `<a class="btn btn-sm" href="#/p/${esc(project.id)}/current">現状分析へ →</a>`,
    );
  }

  const orphan = items.filter((a) => !comps.some((c) => c.id === a.componentId));
  const activeLens = LENSES.find((lens) => lens.id === ui.activeLens);
  const diversity = Object.fromEntries(
    ['水平', '垂直', '触媒'].map((axis) => [
      axis,
      items.filter(
        (a) =>
          a.text.trim() &&
          a.enabled !== false &&
          (a.axis || '水平') === axis,
      ).length,
    ]),
  );

  return `
    <div class="callout strong">
      <strong>NOを言わない</strong>
      <p>「コストがかかる」「実現できない」は、この段階では禁句。評価はシステム分析で行います。</p>
    </div>
    <div class="lens-panel">
      <div class="lens-head">
        <div>
          <h3>オルタナティブを発見する12のレンズ</h3>
          <p>案が出ないときは、視点を強制的に動かす。レンズで出した案は、出所にレンズ名が残ります。</p>
        </div>
        <button class="btn btn-sm btn-ghost" type="button" data-action="random-lens">ランダムに1つ</button>
      </div>
      <div class="lens-grid">
        ${LENS_GROUPS.map(
          (group) => `<div class="lens-group">
            <div class="lens-group-head">
              <span class="lens-axis">${group.axis}</span>
              <strong>${group.title}</strong>
              <small>${group.note}</small>
            </div>
            ${group.items
              .map(
                (item) => `<button class="lens-btn ${ui.activeLens === item.id ? 'active' : ''}" type="button" data-action="select-lens" data-lens="${item.id}">${item.label}</button>`,
              )
              .join('')}
          </div>`,
        ).join('')}
      </div>
      ${
        activeLens
          ? `<div class="lens-card">
              <div class="lens-card-head">
                <span>${activeLens.axis} / ${activeLens.label}</span>
                <button class="icon-btn" type="button" data-action="select-lens" data-lens="" aria-label="閉じる">×</button>
              </div>
              <p class="lens-question">${esc(activeLens.question)}</p>
              <p class="field-hint">${esc(activeLens.hint)}</p>
              <form class="inline-form lens-form" data-form="add-alt-lens" data-lens="${activeLens.id}">
                <select class="input" name="componentId" required aria-label="構成要素">
                  ${comps.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                </select>
                <input class="input" name="text" placeholder="このレンズで出た案（例：ピタパン）" required autocomplete="off">
                <button class="btn btn-sm" type="submit">追加</button>
              </form>
            </div>`
          : ''
      }
      <div class="lens-diversity">
        <span>水平 ${diversity['水平']}</span>
        <span>垂直 ${diversity['垂直']}</span>
        <span>触媒 ${diversity['触媒']}</span>
        ${diversity['垂直'] === 0 && diversity['触媒'] === 0 ? '<em>水平だけでなく、垂直か触媒を1つ入れると、案が変わります。</em>' : ''}
      </div>
    </div>
    ${comps
      .map((component) => {
        const rows = items
          .map((a, i) => ({ ...a, index: i }))
          .filter((a) => a.componentId === component.id);
        return `<div class="field-group alt-group">
          <div class="group-head">
            <h3>${esc(component.name)}</h3>
            <span class="count">${rows.length} 案</span>
          </div>
          ${rows
            .map(
              (a) => `<div class="alt-card ${a.enabled === false ? 'disabled' : ''}">
                <div class="alt-top">
                  <input class="input alt-text" data-path="steps.alternative.items.${a.index}.text" value="${esc(a.text)}" placeholder="代替案（例：ピタパン）">
                  <label class="check-inline" title="組み合わせに使う">
                    <input type="checkbox" data-path="steps.alternative.items.${a.index}.enabled" data-rerender="true" ${a.enabled !== false ? 'checked' : ''}>
                    <span>使う</span>
                  </label>
                  ${removeButton('steps.alternative.items', a.index)}
                </div>
                <div class="alt-meta">
                  <select class="input" data-path="steps.alternative.items.${a.index}.axis">
                    ${['水平', '垂直', '触媒'].map((axis) => `<option value="${axis}" ${a.axis === axis ? 'selected' : ''}>${axis}</option>`).join('')}
                  </select>
                  <input class="input" data-path="steps.alternative.items.${a.index}.source" value="${esc(a.source)}" placeholder="出所・手がかり（例：イスラエル旅行）">
                  <input class="input" data-path="steps.alternative.items.${a.index}.memo" value="${esc(a.memo)}" placeholder="メモ">
                </div>
              </div>`,
            )
            .join('') || '<p class="muted">まだ案がありません。異質なものから。</p>'}
          <form class="inline-form" data-form="add-alt" data-component="${esc(component.id)}">
            <input class="input" name="text" placeholder="代替案を追加（例：ピタパン）" required autocomplete="off">
            <button class="btn btn-sm" type="submit">追加</button>
          </form>
        </div>`;
      })
      .join('')}
    ${
      orphan.length
        ? `<div class="field-group">
            <div class="group-head"><h3>未割り当ての案</h3><span class="count">${orphan.length} 件</span></div>
            ${orphan
              .map(
                (a) => `<div class="list-row"><span>${esc(a.text) || '（空）'}</span>${removeButton('steps.alternative.items', items.indexOf(a))}</div>`,
              )
              .join('')}
          </div>`
        : ''
    }
  `;
}

function synthesisBody(project, node, ui) {
  const comps = project.steps.current.components.filter((c) => c.name.trim());
  const alts = project.steps.alternative.items;
  const groups = comps.map((c) => ({
    component: c,
    count: alts.filter(
      (a) => a.componentId === c.id && a.text.trim() && a.enabled !== false,
    ).length,
  }));
  const total = groups.length ? groups.reduce((n, g) => n * g.count, 1) : 0;
  const combos = project.steps.synthesis.combos;

  return `
    <div class="callout">
      <strong>機械的に、全部並べる</strong>
      <p>ここでは評価しません。組み合わせを眺めることで、まだ見えていない候補に出会います。</p>
    </div>
    ${
      ui.notice
        ? `<div class="notice ${ui.noticeType ?? ''}">${esc(ui.notice)}</div>`
        : ''
    }
    <div class="synthesis-summary">
      <div class="sum-row"><span>構成要素</span><strong>${comps.length}</strong></div>
      ${groups
        .map(
          (g) => `<div class="sum-row"><span>${esc(g.component.name)}</span><strong>${g.count} 案</strong></div>`,
        )
        .join('')}
      <div class="sum-row total"><span>組み合わせ</span><strong>${total.toLocaleString('ja-JP')} 通り</strong></div>
    </div>
    <div class="action-row">
      <button class="btn btn-primary" type="button" data-action="generate-combos" ${!total ? 'disabled' : ''}>組み合わせを生成する</button>
      ${combos.length ? `<button class="btn btn-ghost" type="button" data-action="clear-combos">組み合わせを空にする</button>` : ''}
    </div>
    ${
      total > 1000
        ? `<div class="notice warn">組み合わせが1,000通りを超えています。オルタナティブの「使う」を絞ってから生成してください。</div>`
        : ''
    }
    ${
      combos.length
        ? `<div class="field-group">
            <div class="group-head">
              <h3>列挙した組み合わせ</h3>
              <span class="count">${combos.length} 通り</span>
            </div>
            <div class="combo-list">
              ${combos
                .map(
                  (c, i) => `<div class="combo-card">
                    <div class="combo-main">
                      <div class="combo-name-text" title="${esc(c.name)}">${esc(c.name)}</div>
                      ${removeButton('steps.synthesis.combos', i)}
                    </div>
                    <div class="combo-picks">${Object.values(c.picks)
                      .map((altId) => {
                        const a = alts.find((x) => x.id === altId);
                        return a ? `<span class="pick">${esc(a.text)}</span>` : '';
                      })
                      .join('')}</div>
                    <input class="input combo-memo" data-path="steps.synthesis.combos.${i}.memo" value="${esc(c.memo)}" placeholder="メモ（任意）">
                  </div>`,
                )
                .join('')}
            </div>
          </div>`
        : `<div class="empty-state"><strong>まだ組み合わせがありません</strong><p>上のボタンで、全組み合わせを列挙します。</p></div>`
    }
  `;
}

export function getAnalysisView(project, ui) {
  const ranked = rankedCombos(project);
  const generationOrder = new Map(
    project.steps.synthesis.combos.map((combo, index) => [combo.id, index]),
  );
  const rows =
    (ui.analysisSort ?? 'order') === 'score'
      ? ranked
      : [...ranked].sort(
          (a, b) =>
            (generationOrder.get(a.id) ?? 0) - (generationOrder.get(b.id) ?? 0),
        );
  const filter = ui.analysisFilter ?? 'all';
  const filtered =
    filter === 'unrated'
      ? rows.filter((r) => r.score === null)
      : filter === 'shortlist'
        ? rows.filter((r) => r.shortlisted)
        : rows;
  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(0, ui.analysisPage ?? 0), pages - 1);
  const noteCombo =
    ui.analysisNoteCombo && rows.some((row) => row.id === ui.analysisNoteCombo)
      ? ui.analysisNoteCombo
      : rows.find((row) => row.shortlisted)?.id ?? rows[0]?.id ?? '';
  return {
    rows,
    filtered,
    page,
    pages,
    pageSize,
    pageRows: filtered.slice(page * pageSize, (page + 1) * pageSize),
    filter,
    noteCombo,
  };
}

function analysisBody(project, node, ui) {
  const combos = project.steps.synthesis.combos;
  if (!combos.length) {
    return emptyState(
      '先に候補を合成しましょう',
      'システム合成で組み合わせを生成すると、ここで評価できます。',
      `<a class="btn btn-sm" href="#/p/${esc(project.id)}/synthesis">システム合成へ →</a>`,
    );
  }

  const view = getAnalysisView(project, ui);
  const weights = project.steps.analysis.weights;

  return `
    <div class="callout">
      <strong>ここで初めて、コストと実現性を問う</strong>
      <p>6つの軸で評価し、4〜5個を短縮リストへ。短縮リストの全候補を6軸で採点すると、分析の関門を通過します。重みは自社の状況で変えてください。</p>
    </div>
    <div class="field-group">
      <div class="group-head"><h3>評価の重み</h3><span class="count">1〜3</span></div>
      <div class="weight-grid">
        ${CRITERIA.map(
          (c) => `<label class="weight-item">
            <span>${c.short}</span>
            <select class="input" data-weight="${esc(c.id)}">
              ${[1, 2, 3].map((w) => `<option value="${w}" ${weights[c.id] === w ? 'selected' : ''}>${w}</option>`).join('')}
            </select>
            <small title="${esc(c.desc)}">${c.label}</small>
          </label>`,
        ).join('')}
      </div>
    </div>
    <div class="toolbar">
      <div class="toolbar-left">
        <div class="segmented" role="group" aria-label="表示の絞り込み">
          <button class="seg ${view.filter === 'all' ? 'active' : ''}" data-action="analysis-filter" data-filter="all">すべて</button>
          <button class="seg ${view.filter === 'unrated' ? 'active' : ''}" data-action="analysis-filter" data-filter="unrated">未評価</button>
          <button class="seg ${view.filter === 'shortlist' ? 'active' : ''}" data-action="analysis-filter" data-filter="shortlist">短縮リスト</button>
        </div>
        <div class="segmented" role="group" aria-label="並べ替え">
          <button class="seg ${(ui.analysisSort ?? 'order') === 'order' ? 'active' : ''}" data-action="analysis-sort" data-sort="order">入力順</button>
          <button class="seg ${(ui.analysisSort ?? 'order') === 'score' ? 'active' : ''}" data-action="analysis-sort" data-sort="score">評価順</button>
        </div>
      </div>
      <div class="toolbar-actions">
        <button class="btn btn-sm btn-ghost" data-action="shortlist-top">6軸評価済みの上位5件を短縮リストへ</button>
      </div>
    </div>
    <div class="table-scroll">
      <table class="score-table">
        <caption class="sr-only">候補の6軸評価。6軸すべてを採点した候補だけに順位が付きます。</caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col" class="th-combo">候補</th>
            ${CRITERIA.map((c) => `<th scope="col" title="${esc(c.desc)}">${c.short}</th>`).join('')}
            <th scope="col">加重</th>
            <th scope="col">失敗</th>
            <th scope="col">短縮</th>
          </tr>
        </thead>
        <tbody>
          ${
            view.pageRows.length
              ? view.pageRows
                  .map(
                    (row) => `<tr class="${row.shortlisted ? 'is-short' : ''}">
                      <td class="rank-cell">${row.rank ?? '—'}</td>
                      <td class="combo-cell">
                        <div class="combo-name" title="${esc(row.name)}">${esc(row.name)}</div>
                        <div class="combo-sub">${Object.values(row.picks)
                          .map((altId) => {
                            const a = project.steps.alternative.items.find((x) => x.id === altId);
                            return a ? `<span>${esc(a.text)}</span>` : '';
                          })
                          .join('')}</div>
                      </td>
                      ${CRITERIA.map((c) => `<td class="score-cell">${scoreSelect(row.id, row.name, c, project.steps.analysis.scores[row.id]?.[c.id] ?? 0)}</td>`).join('')}
                      <td class="total-cell">${row.score ?? '—'}${row.score !== null && !row.full ? '<span class="provisional">*</span>' : ''}<small>${row.coverage}/6</small></td>
                      <td class="fail-cell">${row.failureCount || '—'}</td>
                      <td class="short-cell">
                        <input type="checkbox" data-shortlist="${esc(row.id)}" ${row.shortlisted ? 'checked' : ''} aria-label="短縮リストに入れる">
                      </td>
                    </tr>`,
                  )
                  .join('')
              : `<tr><td colspan="${CRITERIA.length + 5}" class="muted center">該当する候補がありません。</td></tr>`
          }
        </tbody>
      </table>
    </div>
    <div class="pager">
      <button class="btn btn-sm btn-ghost" data-action="analysis-page" data-page="${view.page - 1}" ${view.page === 0 ? 'disabled' : ''}>← 前</button>
      <span class="pager-label">${view.page + 1} / ${view.pages}　（${view.filtered.length} 件）</span>
      <button class="btn btn-sm btn-ghost" data-action="analysis-page" data-page="${view.page + 1}" ${view.page >= view.pages - 1 ? 'disabled' : ''}>次 →</button>
    </div>
    <p class="field-hint">0 は未評価。6軸すべてを採点した候補だけに順位が付きます。短縮リストの候補は、6軸すべてを採点してください（分析の関門）。未評価が残る候補は「暫定（*）」として扱い、自動選択の対象にしません。</p>
    <div class="field-group">
      <div class="group-head">
        <h3>評価メモ</h3>
        <span class="count">なぜ、その点数か</span>
      </div>
      <select class="input" data-note-select aria-label="評価メモを書く候補">
        ${view.rows
          .map(
            (row) => `<option value="${esc(row.id)}" ${row.id === view.noteCombo ? 'selected' : ''}>${esc(row.name)}</option>`,
          )
          .join('')}
      </select>
      <textarea class="input" rows="3" data-path="steps.analysis.notes.${esc(view.noteCombo)}" placeholder="例）市場性4：顧客がすでに月1回同じ行動をしている。コスト3：既存設備で試作できる。">${esc(project.steps.analysis.notes[view.noteCombo] || '')}</textarea>
      <p class="field-hint">評価の理由は、決定記録とMarkdownにも残ります。</p>
    </div>
    ${
      project.steps.analysis.shortlist.length
        ? `<div class="action-row"><button class="btn btn-primary" data-action="goto-node" data-node="failure">失敗研究へ（${project.steps.analysis.shortlist.length} 件）→</button></div>`
        : ''
    }
  `;
}

function scoreSelect(comboId, comboName, criterion, value) {
  return `<select class="input score-select" data-score="${esc(comboId)}" data-criterion="${esc(criterion.id)}" aria-label="${esc(comboName)} の ${esc(criterion.label)} 評価">
    ${[0, 1, 2, 3, 4, 5]
      .map((n) => `<option value="${n}" ${Number(value) === n ? 'selected' : ''}>${n === 0 ? '—' : n}</option>`)
      .join('')}
  </select>`;
}

export function getFailureCombo(project, ui) {
  const shortlist = project.steps.analysis.shortlist;
  if (!shortlist.length) return '';
  return shortlist.includes(ui.failureCombo) ? ui.failureCombo : shortlist[0];
}

function failureBody(project, node, ui) {
  const shortlist = project.steps.analysis.shortlist;
  if (!shortlist.length) {
    return emptyState(
      '先に候補を絞りましょう',
      '失敗研究は、システム分析で選んだ4〜5個の候補に対して行います。',
      `<a class="btn btn-sm" href="#/p/${esc(project.id)}/analysis">システム分析へ →</a>`,
    );
  }

  const activeId = getFailureCombo(project, ui);
  const stats = failureStats(project);
  const factors = project.steps.failure.byCombo[activeId] ?? [];
  const gate = failureGate(project, activeId);
  const passedGates = shortlist.filter(
    (id) => failureGate(project, id).passed,
  ).length;
  const target = 20;
  const percent = Math.min(100, Math.round((factors.length / target) * 100));
  const catCounts = Object.fromEntries(
    FAILURE_CATEGORIES.map((c) => [
      c,
      factors.filter((f) => f.text.trim() && f.category === c).length,
    ]),
  );

  return `
    <div class="callout strong">
      <strong>入力は軽く、判断は厳しく</strong>
      <p>各候補に最低3件、できれば20件、理想100件。影響の大きい要因には、必ず備えを書きます。</p>
    </div>
    <div class="failure-tabs">
      ${shortlist
        .map((id) => {
          const itemGate = failureGate(project, id);
          return `<button class="failure-tab ${id === activeId ? 'active' : ''} ${itemGate.passed ? 'passed' : ''}" data-action="failure-tab" data-combo="${esc(id)}">
            <span>${esc(comboLabel(project, id))}</span>
            <strong>${stats.byCombo[id] ?? 0}</strong>
            ${itemGate.passed ? '<em>✓</em>' : ''}
          </button>`;
        })
        .join('')}
    </div>
    <div class="failure-summary">
      <div>
        <span class="big">${passedGates}</span>
        <span class="muted"> / ${shortlist.length} 候補が関門通過</span>
      </div>
      <div class="progress-bar"><span style="width:${Math.round((passedGates / Math.max(1, shortlist.length)) * 100)}%"></span></div>
      <p class="field-hint">深掘り合計 ${stats.total} 件（1候補あたり目安20、理想100）</p>
    </div>
    <div class="gate-box ${gate.passed ? 'passed' : ''}" data-failure-gate>
      <div class="gate-title">失敗研究の関門 <span>${gate.passed ? '通過' : '未通過'}</span></div>
      <div class="gate-checks">
        <span class="${gate.count >= 3 ? 'ok' : ''}">要因 3件以上（${gate.count}）</span>
        <span class="${gate.categories >= 3 ? 'ok' : ''}">分類 3つ以上（${gate.categories}）</span>
        <span class="${gate.highImpact > 0 && gate.mitigated ? 'ok' : ''}">影響4以上に備え（${gate.highImpact}）</span>
      </div>
    </div>
    <div class="failure-active">
      <div class="failure-active-head">
        <strong>${esc(comboLabel(project, activeId))}</strong>
        <span class="count">${factors.length} 件</span>
      </div>
      <div class="progress-bar small"><span style="width:${percent}%"></span></div>
      <p class="field-hint">この候補だけで ${factors.length} 件。目安は20件、理想は100件。</p>
      <form class="inline-form failure-form" data-form="add-failure" data-combo="${esc(activeId)}">
        <input class="input" name="text" placeholder="失敗要因を書く（例：特許が他社に押さえられている）" required autocomplete="off">
        <select class="input" name="category">
          ${FAILURE_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <button class="btn btn-sm" type="submit">追加</button>
      </form>
      <div class="factor-list">
        ${factors
          .map(
            (f, i) => `<div class="factor-card ${f.text.trim() ? '' : 'is-empty'} ${Number(f.impact) >= 4 && !f.mitigation.trim() ? 'is-critical' : ''}">
              <div class="factor-main">
                <input class="input factor-text" data-path="steps.failure.byCombo.${esc(activeId)}.${i}.text" value="${esc(f.text)}" placeholder="失敗要因">
                <select class="input" data-path="steps.failure.byCombo.${esc(activeId)}.${i}.category" aria-label="分類">
                  ${FAILURE_CATEGORIES.map((c) => `<option value="${c}" ${f.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
                <select class="input" data-path="steps.failure.byCombo.${esc(activeId)}.${i}.control" aria-label="制御できるか">
                  ${['', '可', '不可'].map((v) => `<option value="${v}" ${f.control === v ? 'selected' : ''}>${v || '制御'}</option>`).join('')}
                </select>
                <select class="input score-select" data-path="steps.failure.byCombo.${esc(activeId)}.${i}.likelihood" title="起こりやすさ" aria-label="起こりやすさ">
                  ${[0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${Number(f.likelihood) === n ? 'selected' : ''}>${n === 0 ? '—' : n}</option>`).join('')}
                </select>
                <select class="input score-select" data-path="steps.failure.byCombo.${esc(activeId)}.${i}.impact" title="影響" aria-label="影響">
                  ${[0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${Number(f.impact) === n ? 'selected' : ''}>${n === 0 ? '—' : n}</option>`).join('')}
                </select>
                ${removeButton(`steps.failure.byCombo.${activeId}`, i)}
              </div>
              <input class="input factor-mitigation" data-path="steps.failure.byCombo.${esc(activeId)}.${i}.mitigation" value="${esc(f.mitigation)}" placeholder="備え（影響4以上は必須。例：特許を先に調査し、回避設計を用意する）">
            </div>`,
          )
          .join('') || '<p class="muted">まだ失敗要因がありません。まず3件、3分類から。</p>'}
      </div>
      <div class="category-coverage">
        ${FAILURE_CATEGORIES.map(
          (c) => `<span class="cat ${catCounts[c] ? 'used' : ''}">${c}${catCounts[c] ? ` ${catCounts[c]}` : ''}</span>`,
        ).join('')}
      </div>
      <p class="field-hint">分類の目安：特許 / 法規制 / 消費者の反応 / 市場・経済 / 戦争・災害 / 社内体制 / 技術 / 資金 / 人材。影響4以上を1件以上つけ、必ず備えを書きます。</p>
    </div>
  `;
}

function comboLabel(project, id) {
  const combo = project.steps.synthesis.combos.find((c) => c.id === id);
  return combo?.name ?? '（候補）';
}

function decisionBody(project) {
  const combos = project.steps.synthesis.combos;
  if (!combos.length) {
    return emptyState(
      '先に候補を合成しましょう',
      '決定は、評価と失敗研究を経た候補から選びます。',
      `<a class="btn btn-sm" href="#/p/${esc(project.id)}/synthesis">システム合成へ →</a>`,
    );
  }
  const ranked = rankedCombos(project);
  const shortlist = ranked.filter((r) => r.shortlisted);
  const shown = shortlist.length ? shortlist : ranked.slice(0, 8);
  const d = project.steps.decision;
  const selectedGate = d.comboId ? failureGate(project, d.comboId) : null;
  const selectedNote = d.comboId
    ? project.steps.analysis.notes[d.comboId] || ''
    : '';
  const selectedRisk = d.comboId ? topRisk(project, d.comboId) : null;

  return `
    <div class="callout">
      <strong>意思決定は、トップがやる</strong>
      <p>評価と失敗研究を踏まえ、決める。理由・使命への貢献・反証条件を残す。失敗要因は消すのではなく、備える。</p>
    </div>
    <div class="mission-ref">
      <span>使命</span>
      <p>${esc(project.steps.mission.statement || '未記入')}</p>
    </div>
    ${
      selectedNote
        ? `<div class="analysis-note"><span>選択した候補の評価メモ</span><p>${esc(selectedNote)}</p></div>`
        : ''
    }
    ${
      selectedRisk
        ? `<div class="risk-card">
            <span>選択した候補の最大リスク</span>
            <strong>${esc(selectedRisk.text)}</strong>
            <p>影響 ${selectedRisk.impact || 0} × 起こりやすさ ${selectedRisk.likelihood || 0}　/　制御 ${selectedRisk.control || '未記入'}</p>
            <p>備え：${esc(selectedRisk.mitigation || '未記入')}</p>
          </div>`
        : ''
    }
    ${
      shortlist.length
        ? ''
        : '<div class="notice warn">短縮リストが空です。システム分析で4〜5個に絞ると、ここに並びます。</div>'
    }
    ${
      selectedGate && !selectedGate.passed
        ? `<div class="notice warn">選択した候補は失敗研究の関門を満たしていません（要因 ${selectedGate.count}件 / 分類 ${selectedGate.categories} / 影響4以上の備え ${selectedGate.mitigated ? 'あり' : 'なし'}）。実行前に備えを確認してください。</div>`
        : ''
    }
    <div class="decision-grid">
      ${shown
        .map((row) => {
          const gate = failureGate(project, row.id);
          const risk = topRisk(project, row.id);
          return `<label class="decision-card ${d.comboId === row.id ? 'selected' : ''}">
            <input type="radio" name="decision" value="${esc(row.id)}" data-path="steps.decision.comboId" data-rerender="true" ${d.comboId === row.id ? 'checked' : ''}>
            <span class="decision-name">${esc(row.name)}</span>
            <span class="decision-meta">
              <span>加重 ${row.score ?? '—'}</span>
              <span class="${gate.passed ? '' : 'warn-text'}">失敗 ${gate.count} 件 / ${gate.categories} 分類</span>
            </span>
            <span class="decision-risk">${risk ? `最大: ${esc(risk.text)}（影響${risk.impact || 0}×${risk.likelihood || 0}）` : '最大リスク未記入'}</span>
            ${gate.passed ? '' : '<span class="decision-warn">失敗研究の関門：未通過（3件・3分類・影響4以上の備え）</span>'}
          </label>`;
        })
        .join('')}
    </div>
    ${
      shortlist.length
        ? ''
        : `<div class="field">
            <label class="field-label" for="f_decision_select">すべての候補から選ぶ</label>
            <select id="f_decision_select" class="input" data-path="steps.decision.comboId" data-rerender="true">
              <option value="">— 選択 —</option>
              ${ranked.map((r) => `<option value="${esc(r.id)}" ${d.comboId === r.id ? 'selected' : ''}>${esc(r.name)}（${r.score ?? '未評価'}）</option>`).join('')}
            </select>
          </div>`
    }
    ${textField({
      label: '決めた理由',
      path: 'steps.decision.rationale',
      value: d.rationale,
      rows: 4,
      placeholder: '例）失敗要因は多いが、使命との一致度が最も高い。特許は回避策を先に取る。',
      hint: '「なぜ、これを選んだのか」を、あとから読む人のために。',
    })}
    ${textField({
      label: 'この決定は使命にどう貢献するか',
      path: 'steps.decision.missionFit',
      value: d.missionFit,
      rows: 3,
      placeholder: '例）使命の「昼休みに旅の気分を届ける」に、選ぶ楽しさで貢献する。',
      hint: '使命と決定をつなぐ一行。ここが空なら、決定はまだ独りよがりです。',
    })}
    ${textField({
      label: 'どんな事実が起きたら、この決定を覆すか（反証条件）',
      path: 'steps.decision.falsifier',
      value: d.falsifier,
      rows: 3,
      placeholder: '例）4週間で満足度が3.5を下回る、または原価が700円を超える。',
      hint: '反証条件のない決定は、ただの願望です。',
    })}
    ${textField({
      label: '反対意見（誰が、何を言ったか）',
      path: 'steps.decision.dissent',
      value: d.dissent,
      rows: 2,
      placeholder: '例）調理スタッフ：「仕込みが増えると、昼の回転が落ちる」。',
      hint: '賛成意見より、反対意見を残す。',
    })}
    <div class="grid-2">
      ${textField({
        label: '決定者',
        path: 'steps.decision.decidedBy',
        value: d.decidedBy,
        placeholder: '例）事業部長',
      })}
      ${textField({
        label: '決定日',
        path: 'steps.decision.date',
        value: d.date,
        type: 'date',
      })}
    </div>
    <div class="action-row">
      <a class="btn btn-ghost" href="#/p/${esc(project.id)}/cards">候補カードを印刷する →</a>
    </div>
  `;
}

function executionBody(project) {
  const actions = project.steps.execution.actions;
  const done = actions.filter((a) => a.status === '完了').length;
  const percent = actions.length ? Math.round((done / actions.length) * 100) : 0;
  return `
    <div class="callout">
      <strong>階段に沿って、小さく実行する</strong>
      <p>誰が、いつまでに、何を。発表の場をつくり、後に引けないように。</p>
    </div>
    <div class="failure-summary">
      <div><span class="big">${done}</span><span class="muted"> / ${actions.length} 件完了</span></div>
      <div class="progress-bar"><span style="width:${percent}%"></span></div>
    </div>
    <form class="inline-form action-form" data-form="add-action">
      <input class="input" name="title" placeholder="行動（例：試食会を開く）" required autocomplete="off">
      <input class="input" name="owner" placeholder="担当">
      <input class="input" name="due" type="date" aria-label="期限">
      <button class="btn btn-sm" type="submit">追加</button>
    </form>
    <div class="action-list">
      ${actions
        .map(
          (a, i) => `<div class="action-card">
            <div class="action-main">
              <input class="input" data-path="steps.execution.actions.${i}.title" value="${esc(a.title)}" placeholder="行動">
              <select class="input" data-path="steps.execution.actions.${i}.status" data-rerender="true">
                ${['未着手', '進行中', '完了'].map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
              ${removeButton('steps.execution.actions', i)}
            </div>
            <div class="action-meta">
              <input class="input" data-path="steps.execution.actions.${i}.owner" value="${esc(a.owner)}" placeholder="担当">
              <input class="input" type="date" data-path="steps.execution.actions.${i}.due" value="${esc(a.due)}" aria-label="期限">
              <input class="input" data-path="steps.execution.actions.${i}.note" value="${esc(a.note)}" placeholder="メモ">
            </div>
          </div>`,
        )
        .join('') || '<p class="muted">まだ行動がありません。最初の一歩を。</p>'}
    </div>
  `;
}

function productionBody(project) {
  const p = project.steps.production;
  return `
    <div class="callout">
      <strong>社会に出して、はじめて成果になる</strong>
      <p>売上だけでなく、使われ方と学びも記録します。</p>
    </div>
    ${textField({
      label: '成果',
      path: 'steps.production.summary',
      value: p.summary,
      rows: 3,
      placeholder: '例）週替わりランチを4週間提供。延べ320食。',
    })}
    ${textField({
      label: '世に出した日',
      path: 'steps.production.launchedOn',
      value: p.launchedOn,
      type: 'date',
    })}
    <div class="field-group">
      <div class="group-head"><h3>指標</h3><span class="count">${p.metrics.length} 件</span></div>
      ${p.metrics
        .map(
          (m, i) => `<div class="list-row">
            <input class="input" data-path="steps.production.metrics.${i}.label" value="${esc(m.label)}" placeholder="指標（例：満足度）">
            <input class="input" data-path="steps.production.metrics.${i}.value" value="${esc(m.value)}" placeholder="値（例：4.6 / 5）">
            ${removeButton('steps.production.metrics', i)}
          </div>`,
        )
        .join('') || '<p class="muted">数字は、物語を支えるために。</p>'}
      ${inlineForm('add-metric', [
        { name: 'label', placeholder: '指標（例：満足度）' },
        { name: 'value', placeholder: '値（例：4.6 / 5）' },
      ], '指標を追加')}
    </div>
    ${textField({
      label: 'メモ',
      path: 'steps.production.notes',
      value: p.notes,
      rows: 3,
      placeholder: '使われ方、予想外の反応、次の問い。',
    })}
  `;
}

function feedbackBody(project) {
  const f = project.steps.feedback;
  return `
    <div class="callout loop">
      <strong>フィードバックは、インサイトへ戻る</strong>
      <p>結果から学び、どこに戻るかを決める。失敗は、次のインサイトの材料になります。</p>
      <button class="btn btn-sm" data-action="goto-loop-target">戻り先へ進む →</button>
    </div>
    ${textField({
      label: '学び',
      path: 'steps.feedback.learnings',
      value: f.learnings,
      rows: 6,
      placeholder: '例）「選ぶ楽しさ」は当たったが、価格の説明が足りなかった。次は、主食の選択肢を増やす。',
    })}
    <div class="grid-2">
      ${selectField({
        label: '戻り先',
        path: 'steps.feedback.loopTo',
        value: f.loopTo,
        options: STEP_ORDER.filter((id) => id !== 'feedback').map((id) => ({
          value: id,
          label: NODE_MAP[id]?.label ?? id,
        })),
        hint: '多くの場合はインサイトへ。設計の問題なら現状分析へ。',
      })}
      ${textField({
        label: '振り返り日',
        path: 'steps.feedback.reviewedOn',
        value: f.reviewedOn,
        type: 'date',
      })}
    </div>
  `;
}

const BODIES = {
  techInfo: inputBody,
  envResearch: inputBody,
  pmDecision: inputBody,
  insight: insightBody,
  goal: goalBody,
  mission: missionBody,
  current: currentBody,
  alternative: alternativeBody,
  synthesis: synthesisBody,
  analysis: analysisBody,
  failure: failureBody,
  decision: decisionBody,
  execution: executionBody,
  production: productionBody,
  feedback: feedbackBody,
};

/* ------------------------------------------------------------------ */
/* エディタ全体                                                        */
/* ------------------------------------------------------------------ */

export function renderEditor(project, nodeId, ui = {}) {
  const node = NODE_MAP[nodeId] ?? NODE_MAP.insight;
  const phase = PHASES.find((p) => p.id === node.phase);
  const status = stepStatus(project, node.id);
  const isInput = node.kind === 'input';
  const body = (BODIES[node.id] ?? inputBody)(project, node, ui);
  const law = node.law ? LAWS.find((item) => item.id === node.law) : null;

  const idx = STEP_ORDER.indexOf(node.id);
  const prev = idx > 0 ? STEP_ORDER[idx - 1] : isInput ? null : null;
  const next =
    node.next === 'insight' && node.id === 'feedback'
      ? { id: 'insight', label: 'インサイトへ戻る' }
      : node.next
        ? { id: node.next, label: `${NODE_MAP[node.next]?.label ?? node.next}へ` }
        : null;

  return `
    <section class="editor" id="editor">
      <header class="editor-head">
        <div>
          <p class="step-kicker">${phase?.label ?? ''} / ${isInput ? '材料' : `STEP ${String(node.no).padStart(2, '0')}`}</p>
          <h2>${esc(node.label)}${node.sub ? `<span class="h2-sub">${esc(node.sub)}</span>` : ''}</h2>
          <p class="lead">${esc(node.lead)}</p>
        </div>
        <span class="status-pill ${status}"><span class="dot"></span>${STATUS_LABEL[status]}</span>
      </header>
      <div class="editor-grid">
        <div class="editor-main">${body}</div>
        <aside class="editor-side">
          ${
            node.rules?.length
              ? `<div class="side-card rules">
                  <h3>このステップの約束</h3>
                  <ul class="rule-list">${node.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
                </div>`
              : ''
          }
          ${
            node.hints?.length
              ? `<div class="side-card hints">
                  <h3>問い</h3>
                  <ul class="hint-list">${node.hints.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
                </div>`
              : ''
          }
          ${
            law
              ? `<div class="side-card law-side">
                  <h3>${law.label}</h3>
                  <p>${law.question}</p>
                  <label class="law-check">
                    <input type="checkbox" data-path="laws.${law.id}.checked" data-rerender="true" ${project.laws[law.id]?.checked ? 'checked' : ''}>
                    <span>この問いを通過した</span>
                  </label>
                  <input class="input" data-path="laws.${law.id}.note" value="${esc(project.laws[law.id]?.note || '')}" placeholder="自分の言葉で">
                </div>`
              : ''
          }
          ${
            node.example
              ? `<div class="side-card example">
                  <h3>手がかり</h3>
                  <p>${esc(node.example)}</p>
                </div>`
              : ''
          }
          <div class="side-card ai-side">
            <h3>AIに問いを渡す</h3>
            <p>答えを出させず、問いだけを受け取る。</p>
            <button class="btn btn-sm btn-ghost" type="button" data-action="copy-ai-prompt" data-node="${node.id}">問いをコピー</button>
          </div>
          <div class="side-card status">
            <h3>完了の目安</h3>
            <p class="done-text">${isInput ? '材料が書かれていれば、インサイトの助けになります。' : DONE_TEXT[node.id] ?? '記入する'}</p>
            <p class="status-line ${status}">${STATUS_LABEL[status]}${stepDone(project, node.id) ? ' ●' : ''}</p>
          </div>
        </aside>
      </div>
      <footer class="editor-foot">
        <div>
          ${
            prev
              ? `<button class="btn btn-ghost" data-action="goto-node" data-node="${prev}">← ${esc(NODE_MAP[prev]?.label ?? '前へ')}</button>`
              : isInput
                ? `<a class="btn btn-ghost" href="#/p/${esc(project.id)}/insight">インサイトへ →</a>`
                : ''
          }
        </div>
        <div>
          ${
            next
              ? `<button class="btn btn-primary" data-action="goto-node" data-node="${next.id}">${esc(next.label)} →</button>`
              : ''
          }
        </div>
      </footer>
    </section>
  `;
}

export function renderLaws(project) {
  return `<section class="laws-panel">
    <div class="laws-head">
      <div>
        <p class="step-kicker">必要条件</p>
        <h2>イノベーションの3つの法則</h2>
      </div>
      <p class="laws-lead">流れ図（手順）を動かすための、土台になる条件。</p>
    </div>
    <div class="law-grid">
      ${LAWS.map((law) => {
        const item = project.laws[law.id] ?? { checked: false, note: '' };
        return `<div class="law-card ${item.checked ? 'checked' : ''}">
          <label class="law-check">
            <input type="checkbox" data-path="laws.${law.id}.checked" data-rerender="true" ${item.checked ? 'checked' : ''}>
            <span>
              <strong>${law.label}</strong>
              <em>${law.question}</em>
            </span>
          </label>
          <p class="law-hint">${law.hint}</p>
          <input class="input" data-path="laws.${law.id}.note" value="${esc(item.note)}" placeholder="自分の言葉で、メモ">
        </div>`;
      }).join('')}
    </div>
  </section>`;
}

export { STATUS_LABEL };
