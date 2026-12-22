import { LENSES, NODE_MAP, PHASES, TODAY_QUESTIONS } from './flow.js';
import { BRAND } from './brand.js';
import {
  applyCombinations,
  buildAiPrompt,
  createProject,
  createSampleProject,
  createTravelQuickStart,
  failureGate,
  formatDate,
  gateProgress,
  nextIncomplete,
  nowISO,
  projectProgress,
  rankedCombos,
  serializeProject,
  serializeWorkspace,
  stepDone,
  stepStatus,
  uid,
  validateImport,
} from './model.js';
import {
  loadFootsteps,
  loadTrash,
  loadWorkspace,
  readBackup,
  saveFootsteps,
  saveTrash,
  saveWorkspace,
} from './storage.js';
import { renderChart, renderLegend } from './chart.js';
import {
  STATUS_LABEL,
  getAnalysisView,
  getFailureCombo,
  renderEditor,
  renderLaws,
} from './editors.js';
import { toMarkdown } from './markdown.js';
import { renderCandidateCards } from './cards.js';
import {
  ITOKAWA_INTRO,
  ITOKAWA_PLACES,
  ITOKAWA_SOURCES,
  ITOKAWA_TIMELINE,
  footstepsMarkdown,
} from './itokawa.js';
import { renderItokawaMap } from './itokawa-map.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const state = {
  projects: [],
  route: parseRoute(),
  ui: {
    analysisPage: 0,
    analysisFilter: 'all',
    analysisSort: 'order',
    analysisNoteCombo: '',
    activeLens: '',
    chartOpen: true,
    failureCombo: '',
    notice: '',
    noticeType: '',
  },
  save: 'saved',
  loadStatus: 'ok',
  saveDisabled: false,
  undo: null,
  trash: [],
  footsteps: { intro: '', notes: {}, custom: [] },
  focusTitle: false,
  scrollEditor: false,
  focusForm: '',
  focusComponent: '',
  focusCombo: '',
  activeNodeId: 'insight',
};

let saveTimer = null;

/* ------------------------------------------------------------------ */
/* 起動                                                                */
/* ------------------------------------------------------------------ */

function boot() {
  const workspace = loadWorkspace();
  state.projects = workspace.projects;
  state.trash = loadTrash();
  state.footsteps = loadFootsteps();
  state.loadStatus = workspace.status;
  state.saveDisabled = workspace.status === 'error';
  state.route = parseRoute();

  window.addEventListener('hashchange', onHashChange);
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('toggle', onToggle, true);
  window.addEventListener('beforeunload', () => {
    if (state.save === 'saving' && !state.saveDisabled) {
      saveWorkspace(state.projects);
    }
  });

  render();
}

function onHashChange() {
  const next = parseRoute();
  if (next.view !== state.route.view || next.id !== state.route.id) {
    resetUi();
  } else if (next.node !== state.route.node) {
    state.ui.notice = '';
    state.ui.noticeType = '';
  }
  state.route = next;
  render();
}

function onToggle(event) {
  const details = event.target.closest?.('details[data-chart-panel]');
  if (!details) return;
  state.ui.chartOpen = details.open;
}

function resetUi() {
  state.ui = {
    analysisPage: 0,
    analysisFilter: 'all',
    analysisSort: 'order',
    analysisNoteCombo: '',
    activeLens: '',
    chartOpen: true,
    failureCombo: '',
    notice: '',
    noticeType: '',
  };
  state.focusForm = '';
  state.focusComponent = '';
  state.focusCombo = '';
}

function parseRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  if (!hash) return { view: 'home' };
  if (hash === 'about') return { view: 'about' };
  if (hash === 'workshop') return { view: 'workshop' };
  if (hash === 'itokawa') return { view: 'itokawa' };
  const parts = hash.split('/').filter(Boolean);
  if (parts[0] === 'p' && parts[1] && parts[2] === 'cards') {
    return { view: 'cards', id: parts[1] };
  }
  if (parts[0] === 'p' && parts[1]) {
    return { view: 'project', id: parts[1], node: parts[2] || '' };
  }
  return { view: 'home' };
}

function getProject() {
  return state.projects.find((p) => p.id === state.route.id) ?? null;
}

/* ------------------------------------------------------------------ */
/* 描画                                                                */
/* ------------------------------------------------------------------ */

function render() {
  state.route = parseRoute();
  const app = document.querySelector('#app');
  if (!app) return;

  if (state.route.view === 'cards') {
    const project = getProject();
    if (!project) {
      app.innerHTML = renderNotFound();
      return;
    }
    app.innerHTML = renderCardsPage(project);
    document.title = `候補カード — ${project.title || '無題のテーマ'}`;
  } else if (state.route.view === 'project') {
    const project = getProject();
    if (!project) {
      app.innerHTML = renderNotFound();
      return;
    }
    const requested = state.route.node;
    const nodeId =
      requested && NODE_MAP[requested] ? requested : nextIncomplete(project);
    state.activeNodeId = nodeId;
    app.innerHTML = renderProjectShell(project, nodeId);
    document.title = `${project.title || '無題のテーマ'} — ${BRAND.title}`;
    requestAnimationFrame(scrollChartToActive);
  } else if (state.route.view === 'about') {
    app.innerHTML = renderAbout();
    document.title = `使命 — ${BRAND.title}`;
  } else if (state.route.view === 'workshop') {
    app.innerHTML = renderWorkshop();
    document.title = `ワークショップ — ${BRAND.title}`;
  } else if (state.route.view === 'itokawa') {
    app.innerHTML = renderItokawaPage();
    document.title = `糸川英夫の足跡 — ${BRAND.title}`;
  } else {
    app.innerHTML = renderHome();
    document.title = `${BRAND.title}`;
  }

  updateSaveIndicator();

  if (state.focusTitle) {
    state.focusTitle = false;
    requestAnimationFrame(() => {
      const input = document.querySelector('.project-title');
      input?.focus();
      input?.select();
    });
  }
  if (state.scrollEditor) {
    state.scrollEditor = false;
    requestAnimationFrame(() => {
      document.getElementById('editor')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }
  if (state.focusForm) {
    const formName = state.focusForm;
    const component = state.focusComponent;
    const combo = state.focusCombo;
    state.focusForm = '';
    state.focusComponent = '';
    state.focusCombo = '';
    requestAnimationFrame(() => {
      let selector = `form[data-form="${formName}"]`;
      if (component) selector += `[data-component="${cssEscape(component)}"]`;
      if (combo) selector += `[data-combo="${cssEscape(combo)}"]`;
      const form = document.querySelector(selector);
      form?.querySelector('input')?.focus();
    });
  }
}

function cssEscape(value) {
  return globalThis.CSS?.escape ? CSS.escape(value) : String(value).replace(/"/g, '\\"');
}

function renderHome() {
  const projects = [...state.projects].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
  );

  return `
    <header class="app-header">
      <a class="brand" href="#/">
        <span class="brand-seal">${BRAND.seal}</span>
        <span class="brand-text"><strong>${BRAND.name}</strong><small>${BRAND.descriptor} · ${BRAND.note}</small></span>
      </a>
      <div class="header-actions">
        <a class="btn btn-sm btn-ghost" href="#/about">使命</a>
        <button class="btn btn-sm btn-primary" data-action="new-project">＋ テーマ</button>
        <button class="btn btn-ghost" data-action="trigger-import">読み込む</button>
        <input type="file" accept="application/json,.json" data-import hidden>
      </div>
    </header>
    <main class="container home ${projects.length ? 'has-projects' : ''}">
      ${
        state.saveDisabled
          ? '<div class="notice error">保存データを読み込めませんでした。上書きを防ぐため保存を停止しています。JSONを読み込むと復旧できます。</div>'
          : ''
      }
      <section class="hero">
        <p class="kicker">${BRAND.kicker}</p>
        <h1>考えを、かたちに。<br><span>糸川英夫の創造性組織工学を、一枚の流れ図で。</span></h1>
        <p class="hero-lead">
          引いて考える。組み合わせる。試す。答えを先に決めず、流れに沿って考えを育てるためのワークスペースです。
        </p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" data-action="new-project">新しいテーマをはじめる</button>
          <button class="btn btn-secondary btn-lg" data-action="new-travel-sample">8通りの旅で試す</button>
          <button class="btn btn-secondary btn-lg" data-action="new-sample">ランチ定食の例で試す</button>
        </div>
        <p class="hero-note">データは、このブラウザの中にだけ保存されます。</p>
      </section>

      ${projects.length ? renderContinueCard(projects[0]) : ''}

      <section class="projects-section">
        <div class="section-head">
          <h2>テーマ</h2>
          <span class="count">${projects.length} 件</span>
        </div>
        ${
          projects.length
            ? `<div class="project-grid">${projects.map(renderProjectCard).join('')}</div>`
            : `<div class="empty-home">
                <p>まだテーマがありません。</p>
                <p>小さな問いから、ひとつ。</p>
              </div>`
        }
      </section>

      <section class="data-tools">
        <div class="section-head">
          <h2>データ</h2>
          <span class="count">ローカル</span>
        </div>
        <p class="data-note">
          データはこのブラウザにだけ保存されます。別の端末に移すときや、大事なテーマは、
          JSONで退避してください。保存の直前に、1世代のバックアップを残しています。
        </p>
        <div class="action-row">
          <button class="btn btn-sm btn-ghost" data-action="export-all">すべて書き出す</button>
          <button class="btn btn-sm btn-ghost" data-action="restore-backup">バックアップから復元</button>
        </div>
        ${
          state.trash.length
            ? `<div class="trash-box">
                <div class="group-head">
                  <h3>ゴミ箱</h3>
                  <span class="count">${state.trash.length} 件</span>
                </div>
                ${state.trash
                  .map(
                    (item) => `<div class="trash-row">
                      <span class="trash-title">${esc(item.project.title || '無題のテーマ')}</span>
                      <span class="muted">${formatDate(item.deletedAt)}</span>
                      <button class="btn btn-sm btn-ghost" data-action="restore-trash" data-id="${esc(item.project.id)}">復元</button>
                      <button class="icon-btn" data-action="delete-trash" data-id="${esc(item.project.id)}" aria-label="完全に削除" title="完全に削除">×</button>
                    </div>`,
                  )
                  .join('')}
                <button class="btn btn-sm btn-ghost" data-action="empty-trash">ゴミ箱を空にする</button>
              </div>`
            : '<p class="data-note">ゴミ箱は空です。</p>'
        }
      </section>

      <section class="home-guide">
        <div class="section-head">
          <h2>流れ</h2>
          <span class="count">3つの局面</span>
        </div>
        <div class="phase-cards">
          ${PHASES.map(
            (p) => `<div class="phase-card phase-${p.id}">
              <span class="phase-no">${p.no}</span>
              <h3>${p.label}</h3>
              <p>${p.note}</p>
            </div>`,
          ).join('')}
        </div>
        <p class="source-note">
          糸川英夫『創造性組織工学講座』に示された流れ図をもとに、作業用に再構成したものです。
          使命分析が調査から開発への関門、失敗研究が開発から実行への関門になります。
          ${BRAND.title}は、この方法を自分のテーマで歩くための非公式の実践帖です。
        </p>
        <div class="link-row">
          <a class="chip-link" href="#/itokawa">糸川英夫の足跡を読む →</a>
          <a class="chip-link" href="#/workshop">ワークショップで使う →</a>
        </div>
      </section>
    </main>
    <footer class="site-footer">
      <span>${BRAND.title}（${BRAND.note}）</span>
      <span>${BRAND.tagline}　·　<a href="#/about">このアプリの使命</a></span>
    </footer>
  `;
}

function renderContinueCard(project) {
  const progress = projectProgress(project);
  const complete = progress.done === progress.total;
  const nextId = complete ? 'feedback' : nextIncomplete(project);
  const node = NODE_MAP[nextId];
  const question = TODAY_QUESTIONS[nextId] ?? node?.lead ?? '';
  return `<section class="continue-card">
    <div class="continue-copy">
      <p class="kicker">続きから</p>
      <h2>${esc(project.title || '無題のテーマ')}</h2>
      <p class="continue-question">${esc(question)}</p>
    </div>
    <a class="btn btn-primary" href="#/p/${esc(project.id)}/${nextId}">
      ${complete ? '振り返る' : '20分だけ進める'} →
    </a>
  </section>`;
}

function renderProjectCard(project) {
  const progress = projectProgress(project);
  const gates = gateProgress(project);
  const complete = progress.done === progress.total;
  const next = complete ? null : nextIncomplete(project);
  const nextLabel = next ? NODE_MAP[next]?.label ?? next : '完了';

  return `<article class="project-card">
    <a class="project-card-link" href="#/p/${esc(project.id)}">
      <div class="project-card-head">
        <span class="phase-chip">${complete ? '全ステップ完了' : `次：${esc(nextLabel)}`}</span>
        <time>${formatDate(project.updatedAt)}</time>
      </div>
      <h3>${esc(project.title || '無題のテーマ')}</h3>
      <div class="progress-bar"><span style="width:${progress.percent}%"></span></div>
      <p class="project-card-meta">${progress.done} / ${progress.total} ステップ　·　関門 ${gates.passed} / ${gates.total}</p>
    </a>
    <button class="icon-btn card-delete" data-action="delete-project" data-id="${esc(project.id)}" aria-label="テーマを削除" title="削除">×</button>
  </article>`;
}

function renderAbout() {
  return `
    <header class="app-header">
      <a class="brand" href="#/">
        <span class="brand-seal">${BRAND.seal}</span>
        <span class="brand-text"><strong>${BRAND.name}</strong><small>${BRAND.descriptor} · ${BRAND.note}</small></span>
      </a>
      <div class="header-actions">
        <a class="btn btn-sm btn-ghost" href="#/">テーマ一覧へ</a>
      </div>
    </header>
    <main class="container about">
      <section class="about-hero">
        <p class="kicker">${BRAND.kicker}</p>
        <h1>思いつきを、<br>反証できる判断に変える。</h1>
        <p class="about-lead">
          答えを先に決めず、使命とインサイトから引いて考え、全部並べ、小さく試す。
          その順番を守るための、一人用の作業台です。
        </p>
      </section>

      <section class="about-section">
        <h2>使命</h2>
        <div class="mission-table">
          <div class="mission-row">
            <span>使命</span>
            <p>思いつきを、使命に照らして小さく試し、反証できる判断と次の一歩に変える。</p>
          </div>
          <div class="mission-row">
            <span>To do what</span>
            <p>流れ図の各ステップで、糸川が問うたことを問い、選択と棄却の理由を残す。関門では、決定記録が読める形になるまで「完了」にしない。</p>
          </div>
          <div class="mission-row">
            <span>What for</span>
            <p>アイデアを評価で殺す前に全部並べ、評価する段階と試す段階を分ける。その順番を守ることで、独りよがりな思いつきを、他人が検証できる判断に変える。</p>
          </div>
          <div class="mission-row">
            <span>誰のために</span>
            <p>本を読み、自分のテーマで考え、手を動かしたい人。第一に作者自身。次に、その人のチーム——賛成する人より、反対する人。</p>
          </div>
          <div class="mission-row">
            <span>しないこと</span>
            <p>代替案（アイデア）を自動生成しない。組み合わせの列挙はするが、評価は代行しない。記録を外部に送らない。完成を競わせない。「糸川ならこう言う」と断定しない。</p>
          </div>
          <div class="mission-row">
            <span>成功の定義</span>
            <p>3か月後に、別のテーマでまた開いている。決定記録を読み返し、次の一歩が決まっている。</p>
          </div>
        </div>
      </section>

      <section class="about-section">
        <h2>守る原則</h2>
        <ol class="principle-list">
          <li><strong>引いて考える</strong><span>結論を急がず、使命とインサイトから始める。</span></li>
          <li><strong>組み合わせる</strong><span>評価の前に、全部並べる。NOを言わない。</span></li>
          <li><strong>試す</strong><span>手のひらに乗る大きさで、階段を一段ずつ。</span></li>
          <li><strong>使命に戻る</strong><span>迷ったら、使命と「しないこと」に照らす。</span></li>
          <li><strong>記録は本人のもの</strong><span>ローカルファースト。JSONで完全に持ち出せる。</span></li>
          <li><strong>方法を閉じない</strong><span>流れは編集でき、答えは一つではない。</span></li>
          <li><strong>AIには問わせるが、答えさせない</strong><span>生成AIは問いを深めるために使い、判断を代行させない。</span></li>
        </ol>
      </section>

      <section class="about-section">
        <h2>このアプリがしないこと</h2>
        <ul class="about-not-list">
          <li>代替案の自動生成、評価の代行、完成の競争。組み合わせの列挙は行うが、判断は本人に残す。</li>
          <li>記録の外部送信、広告、利用状況の収集。</li>
          <li>本の図の複製、原著者・出版社・研究会の公認・提携の主張。</li>
        </ul>
      </section>

      <section class="about-section about-source">
        <h2>名前と出典</h2>
        <p>
          「${BRAND.title}」は、糸川英夫の方法を個人が実践するための非公式ツールです。
          糸川家、出版社、創造性組織工学研究会、Creative Organized Technology LLC とは関係ありません。
          公開・配布する場合は、名称の使用と、J-PlatPat（第9・41・42類）・ドメイン・
          アプリストア名を確認してください。表示名は <code>src/brand.js</code> に集約しています。
        </p>
        <p>
          図は独自に描き直したもので、原著の図を複製したものではありません。
          用語と分類は出典に基づきます。
        </p>
      </section>

      <div class="about-actions">
        <a class="btn btn-primary" href="#/">テーマ一覧へ</a>
        <a class="btn btn-ghost" href="#/itokawa">糸川英夫の足跡</a>
        <a class="btn btn-ghost" href="#/workshop">ワークショップで使う</a>
        <button class="btn btn-secondary" data-action="new-project">新しいテーマをはじめる</button>
      </div>
    </main>
    <footer class="site-footer">
      <span>${BRAND.title}（${BRAND.note}）</span>
      <span>${BRAND.tagline}</span>
    </footer>
  `;
}

function renderWorkshop() {
  return `
    <header class="app-header">
      <a class="brand" href="#/">
        <span class="brand-seal">${BRAND.seal}</span>
        <span class="brand-text"><strong>${BRAND.name}</strong><small>${BRAND.descriptor} · ${BRAND.note}</small></span>
      </a>
      <div class="header-actions">
        <a class="btn btn-sm btn-ghost" href="#/about">使命</a>
        <a class="btn btn-sm btn-ghost" href="#/">テーマ一覧へ</a>
      </div>
    </header>
    <main class="container workshop">
      <section class="about-hero">
        <p class="kicker">WORKSHOP</p>
        <h1>2.5時間で、<br>1つのテーマを歩く。</h1>
        <p class="about-lead">
          1台の画面を囲むか、投影して使う想定の進行例です。個人の作業をチームで共有するのではなく、
          「同じ画面を見ながら、同じ順番で考える」ためのガイドです。
        </p>
        <div class="workshop-actions no-print">
          <button class="btn btn-primary" data-action="print-page">この進行表を印刷する</button>
          <a class="btn btn-ghost" href="#/">テーマ一覧へ</a>
        </div>
      </section>

      <section class="about-section">
        <h2>進行例</h2>
        <div class="table-scroll">
          <table class="workshop-table">
          <thead>
            <tr><th>時間</th><th>内容</th><th>開く画面</th></tr>
          </thead>
          <tbody>
            <tr><td>0:00–0:15</td><td>流れと2つの関門を説明する</td><td>流れ図</td></tr>
            <tr><td>0:15–1:00</td><td>引いて考える。インサイト、使命、目標</td><td>インサイト → 使命分析</td></tr>
            <tr><td>1:00–1:15</td><td>休憩</td><td>—</td></tr>
            <tr><td>1:15–2:00</td><td>組み合わせ。構成要素、12のレンズ、合成</td><td>現状分析 → オルタナティブ → システム合成</td></tr>
            <tr><td>2:00–2:40</td><td>評価と失敗研究。6軸、最大リスク、備え</td><td>システム分析 → 失敗研究</td></tr>
            <tr><td>2:40–3:00</td><td>決定と発表。使命への貢献、反証条件、反対意見</td><td>決定 → 実行</td></tr>
          </tbody>
          </table>
        </div>
      </section>

      <section class="about-section">
        <h2>ファシリテーションのルール</h2>
        <ul class="workshop-rules">
          <li><strong>オルタナティブと合成では、NOを言わない。</strong><span>コスト、実現性、前例の否定は、システム分析まで取っておく。</span></li>
          <li><strong>反対役を1人決める。</strong><span>賛成を数えるより、反対意見を1つ残す。決定画面の「反対意見」に書く。</span></li>
          <li><strong>出所を残す。</strong><span>誰の頭から出た案か、どのレンズから出たか。付箋には名前を書く。</span></li>
          <li><strong>決定はトップがやる。</strong><span>理由、使命への貢献、反証条件、反対意見を残す。決められないなら使命に戻る。</span></li>
          <li><strong>最後にJSONで退避する。</strong><span>ワークショップの記録は、その場の1台に残さない。</span></li>
        </ul>
      </section>

      <section class="about-section">
        <h2>候補カード（A4）に載せるもの</h2>
        <ul class="about-not-list">
          <li>候補名と、構成要素の組み合わせ。</li>
          <li>6軸の加重平均と、網羅（6/6）。</li>
          <li>失敗要因の上位3件、最大リスク、備え。</li>
          <li>使命への貢献、反証条件、反対意見。</li>
          <li>次の一歩（誰が、いつまでに、何を）。</li>
        </ul>
      </section>

      <section class="about-section">
        <h2>このページの限界</h2>
        <p class="data-note">
          複数人の入力をリアルタイムで統合する機能は、まだありません。各参加者が別々にJSONを書き出し、
          ファシリテーターが読み込むことはできますが、同じテーマのマージは手作業です。
          まずは「1台の画面を囲む」使い方から始めてください。
        </p>
      </section>

      <div class="about-actions no-print">
        <a class="btn btn-primary" href="#/">テーマ一覧へ</a>
        <button class="btn btn-secondary" data-action="new-project">新しいテーマをはじめる</button>
      </div>
    </main>
    <footer class="site-footer">
      <span>${BRAND.title}（${BRAND.note}）</span>
      <span>${BRAND.tagline}</span>
    </footer>
  `;
}

function renderItokawaPage() {
  const intro = state.footsteps.intro || ITOKAWA_INTRO;
  const custom = state.footsteps.custom;
  const places = [
    ...ITOKAWA_PLACES.map((place) => ({ ...place, custom: false })),
    ...custom.map((place) => ({ ...place, custom: true })),
  ];
  return `
    <header class="app-header">
      <a class="brand" href="#/">
        <span class="brand-seal">${BRAND.seal}</span>
        <span class="brand-text"><strong>${BRAND.name}</strong><small>${BRAND.descriptor} · ${BRAND.note}</small></span>
      </a>
      <div class="header-actions">
        <a class="btn btn-sm btn-ghost" href="#/about">使命</a>
        <a class="btn btn-sm btn-ghost" href="#/workshop">ワークショップ</a>
        <a class="btn btn-sm btn-ghost" href="#/">テーマ一覧へ</a>
      </div>
    </header>
    <main class="container itokawa">
      <section class="about-hero">
        <p class="kicker">ITOKAWA HIDEO 1912–1999</p>
        <h1>糸川英夫の足跡</h1>
        <p class="about-lead">
          的川泰宣さんの話をきっかけに、本と旅で辿ってきた記録。
          年譜は公開資料に基づき、訪問メモは私の言葉で育てていきます。
        </p>
        <div class="workshop-actions no-print">
          <button class="btn btn-primary" data-action="export-footsteps">Markdownに書き出す</button>
          <button class="btn btn-ghost" data-action="print-page">印刷する</button>
        </div>
      </section>

      <section class="about-section">
        <h2>旅の地図</h2>
        <div class="itokawa-map-scroll">${renderItokawaMap()}</div>
        <p class="field-hint">
          ピンを押すと、その場所のメモへ移ります。地図は Natural Earth の国境・陸地データを
          独自に SVG 化したものです（パブリックドメイン）。
          狭い画面では横にスクロールできます。
        </p>
      </section>

      <section class="about-section">
        <h2>きっかけ — 的川泰宣さんの話から</h2>
        <textarea class="input itokawa-intro" rows="5" data-footsteps-intro placeholder="的川泰宣さんの話で印象に残ったこと、糸川英夫に惹かれた理由を、自由に。">${esc(intro)}</textarea>
        <p class="field-hint">
          このメモは、このブラウザに保存されます。年譜や場所の記述とは分けて残します。
        </p>
      </section>

      <section class="about-section">
        <h2>年譜</h2>
        <ol class="itokawa-timeline">
          ${ITOKAWA_TIMELINE.map(
            (item) => `<li>
              <span class="timeline-year">${esc(item.year)}</span>
              <p>${esc(item.text)}</p>
            </li>`,
          ).join('')}
        </ol>
      </section>

      <section class="about-section">
        <h2>足跡</h2>
        <p class="data-note">
          事実の記述と、訪問メモを分けています。メモは自由に書き換えてください。
        </p>
        <div class="footstep-list">
          ${places
            .map((place) => {
              const note =
                state.footsteps.notes[place.id] ??
                (place.custom ? place.note : place.seedNote) ??
                '';
              return `<article class="footstep-card ${place.unverified ? 'unverified' : ''}" id="place-${esc(place.id)}">
                <header class="footstep-head">
                  <div>
                    <span class="footstep-region">${esc(place.region || '足跡')}</span>
                    <h3>${esc(place.name)}</h3>
                    <span class="footstep-place">${esc(place.place || '')}</span>
                  </div>
                  ${
                    place.unverified
                      ? '<span class="unverified-badge">記憶・要確認</span>'
                      : ''
                  }
                  ${
                    place.custom
                      ? `<button class="icon-btn" data-action="delete-footstep" data-id="${esc(place.id)}" aria-label="この足跡を削除" title="削除">×</button>`
                      : ''
                  }
                </header>
                ${place.fact ? `<p class="footstep-fact">${esc(place.fact)}</p>` : ''}
                <textarea class="input footstep-note" rows="3" data-footstep-note="${esc(place.id)}" placeholder="なぜここへ？ 何を見て、何を感じたか。">${esc(note)}</textarea>
              </article>`;
            })
            .join('')}
        </div>
        <form class="inline-form no-print" data-form="add-footstep">
          <input class="input" name="name" placeholder="場所の名前（例：国分寺のペンシルロケット記念碑）" required autocomplete="off">
          <input class="input" name="place" placeholder="所在地">
          <input class="input" name="note" placeholder="メモ（あとで編集できます）">
          <button class="btn btn-sm" type="submit">足跡を追加</button>
        </form>
      </section>

      <section class="about-section">
        <h2>本と話</h2>
        <ul class="source-list">
          ${ITOKAWA_SOURCES.map(
            (source) => `<li>
              ${
                source.url
                  ? `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)}</a>`
                  : esc(source.label)
              }
            </li>`,
          ).join('')}
        </ul>
        <p class="field-hint">
          年譜は上記の公開資料に基づきます。訪問メモは事実の記述とは分けています。
          クウェートの項目は、公開資料で確認できていない記憶として「要確認」にしています。
        </p>
      </section>

      <div class="about-actions no-print">
        <a class="btn btn-primary" href="#/">テーマ一覧へ</a>
        <a class="btn btn-ghost" href="#/about">このアプリの使命</a>
      </div>
    </main>
    <footer class="site-footer">
      <span>${BRAND.title}（${BRAND.note}）</span>
      <span>${BRAND.tagline}</span>
    </footer>
  `;
}

function renderCardsPage(project) {
  return `
    <header class="app-header">
      <a class="brand" href="#/">
        <span class="brand-seal">${BRAND.seal}</span>
        <span class="brand-text"><strong>${BRAND.name}</strong><small>${BRAND.descriptor} · ${BRAND.note}</small></span>
      </a>
      <div class="header-actions">
        <a class="btn btn-sm btn-ghost" href="#/p/${esc(project.id)}/decision">← 決定へ</a>
        <button class="btn btn-sm btn-primary" data-action="print-page">印刷する</button>
      </div>
    </header>
    <main class="container cards-page">
      <div class="cards-toolbar no-print">
        <span class="kicker">CANDIDATE CARDS</span>
        <span class="muted">${esc(project.title)}</span>
      </div>
      ${renderCandidateCards(project)}
    </main>
    <footer class="site-footer">
      <span>${BRAND.title}（${BRAND.note}）</span>
      <span>${BRAND.tagline}</span>
    </footer>
  `;
}

function renderProjectShell(project, nodeId) {
  const progress = projectProgress(project);
  const gates = gateProgress(project);
  const node = NODE_MAP[nodeId];
  return `
    <header class="app-header project-header">
      <a class="back-link" href="#/">← テーマ一覧</a>
      <div class="title-block">
        <input class="project-title" data-path="title" value="${esc(project.title)}" aria-label="テーマ名" autocomplete="off">
        <span class="save-state" data-save-state>保存済み</span>
      </div>
      <div class="header-actions">
        <button class="btn btn-sm btn-ghost" data-action="export-md">Markdown</button>
        <button class="btn btn-sm btn-ghost" data-action="export-json">JSON</button>
        <button class="btn btn-sm btn-ghost" data-action="print-page">印刷</button>
        <button class="icon-btn" data-action="delete-project" data-id="${esc(project.id)}" aria-label="テーマを削除" title="削除">×</button>
      </div>
    </header>
    <main class="container project-main">
      <h1 class="print-only">${esc(project.title)}</h1>
      ${
        state.saveDisabled
          ? '<div class="notice error">保存データを読み込めませんでした。上書きを防ぐため保存を停止しています。テーマ一覧からJSONを読み込むと復旧できます。</div>'
          : ''
      }
      <div class="progress-strip">
        <span class="progress-label">全体の進捗</span>
        <div class="progress-bar"><span style="width:${progress.percent}%"></span></div>
        <strong>${progress.done} / ${progress.total}</strong>
        <span class="gate-count">関門 ${gates.passed} / ${gates.total}</span>
      </div>

      ${renderContextRail(project, nodeId)}

      <details class="chart-panel" data-chart-panel ${state.ui.chartOpen ? 'open' : ''}>
        <summary>
          <span class="summary-title">
            <strong>Creative Organized Technology のフローチャート</strong>
            <small>${node ? `現在地：${esc(node.label)}` : ''}</small>
          </span>
          <span class="summary-hint">開閉</span>
        </summary>
        <div class="chart-scroll">${renderChart(project, nodeId)}</div>
        ${renderLegend()}
        <p class="chart-caption">
          糸川英夫『創造性組織工学講座』の流れ図をもとにした作業用の再構成。
          実線は流れ、左端のループはフィードバック。
          <span class="mobile-only">図は横にスクロールできます。</span>
        </p>
      </details>

      ${renderEditor(project, nodeId, state.ui)}
      ${renderLaws(project)}

      <p class="project-note">
        このアプリは、流れ図の各節点を記録するための作業道具です。
        判断や解釈は、あなたとチームのものです。
      </p>
    </main>
    <footer class="site-footer">
      <span>${BRAND.title}（${BRAND.note}）</span>
      <span><a href="#/about">このアプリの使命</a>　·　<a href="#/">テーマ一覧へ</a></span>
    </footer>
  `;
}

function renderContextRail(project, nodeId) {
  const mission = project.steps.mission.statement.trim();
  const combo = project.steps.synthesis.combos.find(
    (c) => c.id === project.steps.decision.comboId,
  );
  const nextId = nextIncomplete(project);
  const nextNode = NODE_MAP[nextId];
  return `<div class="context-rail">
    <div class="context-item wide">
      <span class="context-label">使命</span>
      <span class="context-value" title="${esc(mission)}">${esc(mission || '未記入')}</span>
    </div>
    <div class="context-item">
      <span class="context-label">現在地</span>
      <span class="context-value">${esc(NODE_MAP[nodeId]?.label ?? '')}</span>
    </div>
    <div class="context-item">
      <span class="context-label">選んだ候補</span>
      <span class="context-value" title="${esc(combo?.name ?? '')}">${esc(combo?.name || '未決定')}</span>
    </div>
    <div class="context-item">
      <span class="context-label">次に</span>
      <span class="context-value">${nextNode ? esc(nextNode.label) : '完了'}</span>
    </div>
  </div>`;
}

function scrollChartToActive() {
  if (window.innerWidth > 900) return;
  const scroller = document.querySelector('.chart-scroll');
  const active = document.querySelector('.node.active');
  if (!scroller || !active) return;
  if (scroller.scrollWidth <= scroller.clientWidth + 2) return;
  const nodeRect = active.getBoundingClientRect();
  const scrollRect = scroller.getBoundingClientRect();
  if (!nodeRect.width || !scrollRect.width) return;
  const target =
    scroller.scrollLeft +
    (nodeRect.left - scrollRect.left) -
    (scrollRect.width - nodeRect.width) / 2;
  if (typeof scroller.scrollTo === 'function') {
    scroller.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }
}

function renderNotFound() {
  return `<main class="container not-found">
    <p class="kicker">NOT FOUND</p>
    <h1>テーマが見つかりません</h1>
    <p>このブラウザに保存されていないか、削除されています。</p>
    <a class="btn btn-primary" href="#/">テーマ一覧へ</a>
  </main>`;
}

function updateSaveIndicator() {
  document.querySelectorAll('[data-save-state]').forEach((el) => {
    el.textContent = state.saveDisabled
      ? '保存停止中'
      : state.save === 'saving'
        ? '保存中…'
        : state.save === 'error'
          ? '保存できません'
          : '保存済み';
    el.className = `save-state ${state.saveDisabled ? 'error' : state.save}`;
  });
}

/* ------------------------------------------------------------------ */
/* 保存                                                                */
/* ------------------------------------------------------------------ */

function markDirty() {
  if (state.saveDisabled) {
    state.save = 'error';
    updateSaveIndicator();
    return;
  }
  state.save = 'saving';
  updateSaveIndicator();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const ok = saveWorkspace(state.projects);
    state.save = ok ? 'saved' : 'error';
    updateSaveIndicator();
    if (!ok) toast('保存領域に書き込めませんでした。', 'error');
  }, 450);
}

function touch(project) {
  project.updatedAt = nowISO();
}

function persistNow() {
  if (state.saveDisabled) {
    state.save = 'error';
    updateSaveIndicator();
    return false;
  }
  clearTimeout(saveTimer);
  const ok = saveWorkspace(state.projects);
  state.save = ok ? 'saved' : 'error';
  updateSaveIndicator();
  return ok;
}

/* ------------------------------------------------------------------ */
/* ルーティング                                                        */
/* ------------------------------------------------------------------ */

function focusPlace(id) {
  const card = document.getElementById(`place-${id}`);
  if (!card) return;
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const note = card.querySelector('textarea');
  if (note) note.focus({ preventScroll: true });
}

function gotoNode(nodeId) {
  const project = getProject();
  if (!project || !NODE_MAP[nodeId]) return;
  state.ui.notice = '';
  const target = `#/p/${project.id}/${nodeId}`;
  if (location.hash === target) {
    document.getElementById('editor')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  } else {
    state.scrollEditor = true;
    location.hash = target;
  }
}

/* ------------------------------------------------------------------ */
/* クリック                                                            */
/* ------------------------------------------------------------------ */

function onClick(event) {
  const mapPin = event.target.closest('[data-map-place]');
  const chartNode = event.target.closest('[data-node]');
  const actionEl = event.target.closest('[data-action]');

  if (mapPin) {
    focusPlace(mapPin.dataset.mapPlace);
    return;
  }

  if (actionEl) {
    handleAction(actionEl);
    return;
  }
  if (chartNode) {
    gotoNode(chartNode.dataset.node);
  }
}

function handleAction(el) {
  const action = el.dataset.action;
  const project = getProject();

  if (action === 'trigger-import') {
    document.querySelector('[data-import]')?.click();
    return;
  }

  if (action === 'print-page') {
    window.print();
    return;
  }

  if (action === 'export-footsteps') {
    const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    download(
      `${BRAND.filePrefix}-footsteps-${date}.md`,
      footstepsMarkdown(state.footsteps),
      'text/markdown;charset=utf-8',
    );
    toast('足跡をMarkdownに書き出しました。', 'ok');
    return;
  }

  if (action === 'delete-footstep') {
    const id = el.dataset.id;
    const place = state.footsteps.custom.find((item) => item.id === id);
    if (!place) return;
    if (!confirm(`「${place.name}」を足跡から削除しますか？`)) return;
    state.footsteps.custom = state.footsteps.custom.filter(
      (item) => item.id !== id,
    );
    delete state.footsteps.notes[id];
    const ok = saveFootsteps(state.footsteps);
    if (!ok) toast('保存できませんでした。', 'error');
    render();
    toast('足跡を削除しました。');
    return;
  }

  if (action === 'new-project') {
    const p = createProject('無題のテーマ');
    state.projects.unshift(p);
    persistNow();
    state.focusTitle = true;
    state.scrollEditor = false;
    location.hash = `#/p/${p.id}/insight`;
    if (location.hash === `#/p/${p.id}/insight`) render();
    return;
  }

  if (action === 'new-sample') {
    const p = createSampleProject();
    state.projects.unshift(p);
    persistNow();
    state.scrollEditor = false;
    location.hash = `#/p/${p.id}/insight`;
    if (location.hash === `#/p/${p.id}/insight`) render();
    toast('ランチ定食の例を作成しました。', 'ok');
    return;
  }

  if (action === 'new-travel-sample') {
    const p = createTravelQuickStart();
    state.projects.unshift(p);
    persistNow();
    state.scrollEditor = false;
    location.hash = `#/p/${p.id}/synthesis`;
    if (location.hash === `#/p/${p.id}/synthesis`) render();
    toast('8通りの旅を作成しました。組み合わせから1つ選んでみてください。', 'ok');
    return;
  }

  if (action === 'delete-project') {
    const id = el.dataset.id || project?.id;
    const target = state.projects.find((p) => p.id === id);
    if (!target) return;
    const okay = confirm(
      `「${target.title || '無題のテーマ'}」をゴミ箱に移しますか？`,
    );
    if (!okay) return;
    setUndo(target, 'テーマの削除', {
      deleted: true,
      index: state.projects.indexOf(target),
    });
    state.trash.unshift({
      project: JSON.parse(JSON.stringify(target)),
      deletedAt: nowISO(),
    });
    state.trash = state.trash.slice(0, 50);
    saveTrash(state.trash);
    state.projects = state.projects.filter((p) => p.id !== id);
    persistNow();
    if (state.route.view === 'project' && state.route.id === id) {
      location.hash = '#/';
    } else {
      render();
    }
    offerUndo('テーマの削除');
    return;
  }

  if (action === 'export-md' && project) {
    download(
      `${fileBase(project)}.md`,
      toMarkdown(project),
      'text/markdown;charset=utf-8',
    );
    toast('Markdownを書き出しました。', 'ok');
    return;
  }

  if (action === 'export-json' && project) {
    download(
      `${fileBase(project)}.json`,
      serializeProject(project),
      'application/json;charset=utf-8',
    );
    toast('JSONを書き出しました。', 'ok');
    return;
  }

  if (action === 'export-all') {
    if (!state.projects.length) {
      toast('書き出すテーマがありません。', 'warn');
      return;
    }
    const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    download(
      `${BRAND.filePrefix}-workspace-${date}.json`,
      serializeWorkspace(state.projects),
      'application/json;charset=utf-8',
    );
    toast(`${state.projects.length}件のテーマを書き出しました。`, 'ok');
    return;
  }

  if (action === 'restore-backup') {
    const raw = readBackup();
    if (!raw) {
      toast('バックアップがありません。', 'warn');
      return;
    }
    try {
      const data = JSON.parse(raw);
      const restored = validateImport(data);
      if (
        !confirm(
          `バックアップ（${restored.length}件）に置き換えますか？\n\n現在のテーマは失われます。必要なら、先に「すべて書き出す」で退避してください。`,
        )
      ) {
        return;
      }
      state.projects = restored;
      state.saveDisabled = false;
      const ok = persistNow();
      if (!ok) {
        state.saveDisabled = true;
        updateSaveIndicator();
        toast('保存できませんでした。', 'error');
        return;
      }
      state.loadStatus = 'ok';
      toast(`${restored.length}件のテーマを復元しました。`, 'ok');
      location.hash = '#/';
      if (location.hash === '#/') render();
    } catch (error) {
      toast(`復元できませんでした：${error.message}`, 'error');
    }
    return;
  }

  if (action === 'restore-trash') {
    const id = el.dataset.id;
    const item = state.trash.find((entry) => entry.project.id === id);
    if (!item) return;
    if (!state.projects.some((p) => p.id === id)) {
      state.projects.unshift(item.project);
    }
    state.trash = state.trash.filter((entry) => entry.project.id !== id);
    saveTrash(state.trash);
    persistNow();
    render();
    toast('テーマをゴミ箱から戻しました。', 'ok');
    return;
  }

  if (action === 'delete-trash') {
    const id = el.dataset.id;
    if (!confirm('このテーマを完全に削除しますか？')) return;
    state.trash = state.trash.filter((entry) => entry.project.id !== id);
    saveTrash(state.trash);
    render();
    toast('ゴミ箱から完全に削除しました。');
    return;
  }

  if (action === 'empty-trash') {
    if (!state.trash.length) return;
    if (!confirm('ゴミ箱を空にしますか？\nこの操作は取り消せません。')) return;
    state.trash = [];
    saveTrash(state.trash);
    render();
    toast('ゴミ箱を空にしました。');
    return;
  }

  if (action === 'goto-node') {
    gotoNode(el.dataset.node);
    return;
  }

  if (!project) return;

  if (action === 'select-lens') {
    state.ui.activeLens = el.dataset.lens || '';
    renderPreservingScroll();
    return;
  }

  if (action === 'random-lens') {
    const lens = LENSES[Math.floor(Math.random() * LENSES.length)];
    state.ui.activeLens = lens.id;
    renderPreservingScroll();
    return;
  }

  if (action === 'goto-loop-target') {
    gotoNode(project.steps.feedback.loopTo || 'insight');
    return;
  }

  if (action === 'copy-ai-prompt') {
    const nodeId = el.dataset.node || state.activeNodeId;
    copyText(buildAiPrompt(project, nodeId)).then((ok) => {
      toast(
        ok
          ? 'AIへの問いをコピーしました。答えを出させず、問いだけを受け取ってください。'
          : 'コピーできませんでした。ブラウザのクリップボード許可を確認してください。',
        ok ? 'ok' : 'warn',
      );
    });
    return;
  }

  if (action === 'generate-combos') {
    const existing = project.steps.synthesis.combos.length;
    const hasWork =
      Object.keys(project.steps.analysis.scores).length > 0 ||
      project.steps.analysis.shortlist.length > 0 ||
      Object.keys(project.steps.failure.byCombo).length > 0 ||
      Boolean(project.steps.decision.comboId);
    if (
      hasWork &&
      !confirm(
        `組み合わせを再生成しますか？\n\n現在 ${existing} 通りの候補と、評価・短縮リスト・失敗研究・決定の一部が削除される可能性があります。\n残る候補の評価は保持されます。`,
      )
    ) {
      return;
    }
    if (hasWork) setUndo(project, '組み合わせの再生成');
    const result = applyCombinations(project);
    touch(project);
    if (result.truncated) {
      state.ui.notice = `組み合わせが ${result.total.toLocaleString('ja-JP')} 通りになり、1,000通りの上限を超えました。使う代替案を絞ってください。`;
      state.ui.noticeType = 'warn';
    } else if (result.missing.length) {
      state.ui.notice = `次の構成要素に、使える代替案がありません：${result.missing.join('、')}`;
      state.ui.noticeType = 'warn';
    } else {
      state.ui.notice = `${result.combos.length.toLocaleString('ja-JP')} 通りの組み合わせを生成しました。`;
      state.ui.noticeType = 'ok';
    }
    markDirty();
    renderPreservingScroll();
    if (hasWork) offerUndo('組み合わせの再生成');
    return;
  }

  if (action === 'clear-combos') {
    if (!confirm('生成した組み合わせと、それに紐づく評価・失敗研究を空にしますか？')) return;
    setUndo(project, '組み合わせの削除');
    const ids = project.steps.synthesis.combos.map((c) => c.id);
    project.steps.synthesis.combos = [];
    removeComboRefs(project, ids);
    touch(project);
    markDirty();
    renderPreservingScroll();
    offerUndo('組み合わせの削除');
    return;
  }

  if (action === 'analysis-filter') {
    state.ui.analysisFilter = el.dataset.filter || 'all';
    state.ui.analysisPage = 0;
    renderPreservingScroll();
    return;
  }

  if (action === 'analysis-sort') {
    state.ui.analysisSort = el.dataset.sort || 'order';
    state.ui.analysisPage = 0;
    renderPreservingScroll();
    return;
  }

  if (action === 'analysis-page') {
    const view = getAnalysisView(project, state.ui);
    const page = Number(el.dataset.page);
    if (Number.isFinite(page)) {
      state.ui.analysisPage = Math.min(Math.max(0, page), view.pages - 1);
      renderPreservingScroll();
    }
    return;
  }

  if (action === 'shortlist-top') {
    const top = rankedCombos(project)
      .filter((row) => row.full && row.score !== null)
      .slice(0, 5);
    if (!top.length) {
      toast('6軸すべてを採点した候補がありません。先に6軸を採点してください。', 'warn');
      return;
    }
    project.steps.analysis.shortlist = top.map((row) => row.id);
    touch(project);
    markDirty();
    renderPreservingScroll();
    toast(`上位${top.length}件を短縮リストに入れました。`, 'ok');
    return;
  }

  if (action === 'failure-tab') {
    state.ui.failureCombo = el.dataset.combo || '';
    renderPreservingScroll();
    return;
  }

  if (action === 'remove-item') {
    removeItem(project, el);
    return;
  }
}

/* ------------------------------------------------------------------ */
/* 入力                                                                */
/* ------------------------------------------------------------------ */

function onInput(event) {
  const introEl = event.target.closest('[data-footsteps-intro]');
  if (introEl) {
    state.footsteps.intro = introEl.value;
    saveFootsteps(state.footsteps);
    return;
  }

  const footstepEl = event.target.closest('[data-footstep-note]');
  if (footstepEl) {
    state.footsteps.notes[footstepEl.dataset.footstepNote] = footstepEl.value;
    saveFootsteps(state.footsteps);
    return;
  }

  const el = event.target.closest('[data-path]');
  if (!el) return;
  if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio') {
    return;
  }
  const project = getProject();
  if (!project) return;

  const path = el.dataset.path;
  setPath(project, path, el.value);
  if (path === 'title') {
    document.title = `${el.value || '無題のテーマ'} — ${BRAND.title}`;
  }
  touch(project);
  markDirty();
  refreshIndicators(project);
}

function onChange(event) {
  const importInput = event.target.closest('[data-import]');
  if (importInput) {
    const [file] = importInput.files ?? [];
    handleImport(file);
    importInput.value = '';
    return;
  }

  const project = getProject();
  if (!project) return;

  const noteSelect = event.target.closest('[data-note-select]');
  if (noteSelect) {
    state.ui.analysisNoteCombo = noteSelect.value;
    renderPreservingScroll();
    return;
  }

  const shortEl = event.target.closest('[data-shortlist]');
  if (shortEl) {
    toggleShortlist(project, shortEl.dataset.shortlist, shortEl.checked);
    touch(project);
    markDirty();
    renderPreservingScroll();
    return;
  }

  const scoreEl = event.target.closest('[data-score]');
  if (scoreEl) {
    const comboId = scoreEl.dataset.score;
    const criterionId = scoreEl.dataset.criterion;
    project.steps.analysis.scores[comboId] ??= {};
    project.steps.analysis.scores[comboId][criterionId] = Number(scoreEl.value);
    touch(project);
    markDirty();
    renderPreservingScroll();
    return;
  }

  const weightEl = event.target.closest('[data-weight]');
  if (weightEl) {
    project.steps.analysis.weights[weightEl.dataset.weight] = Number(
      weightEl.value,
    );
    touch(project);
    markDirty();
    renderPreservingScroll();
    return;
  }

  const el = event.target.closest('[data-path]');
  if (!el) return;

  const path = el.dataset.path;
  let value = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number') value = Number(value);
  if (path === 'title' && !String(value).trim()) value = '無題のテーマ';
  setPath(project, path, value);
  if (path === 'title') {
    el.value = value;
    document.title = `${value} — ${BRAND.title}`;
  }
  touch(project);
  markDirty();

  if (el.dataset.rerender === 'true') {
    renderPreservingScroll();
  } else {
    refreshIndicators(project);
  }
}

function refreshIndicators(project) {
  const nodeId = state.activeNodeId;
  if (!nodeId || !NODE_MAP[nodeId]) return;
  const status = stepStatus(project, nodeId);
  const label = NODE_MAP[nodeId];

  const pill = document.querySelector('.status-pill');
  if (pill) {
    pill.className = `status-pill ${status}`;
    pill.innerHTML = `<span class="dot"></span>${STATUS_LABEL[status]}`;
  }

  const line = document.querySelector('.status-line');
  if (line) {
    line.className = `status-line ${status}`;
    line.textContent = `${STATUS_LABEL[status]}${stepDone(project, nodeId) ? ' ●' : ''}`;
  }

  const chartNode = document.querySelector(`[data-node="${nodeId}"]`);
  if (chartNode) {
    const active = chartNode.classList.contains('active');
    chartNode.setAttribute(
      'class',
      `node ${status}${active ? ' active' : ''}`,
    );
    chartNode.setAttribute(
      'aria-label',
      `${label.label}（${STATUS_LABEL[status]}）`,
    );
    const title = chartNode.querySelector('title');
    if (title) title.textContent = `${label.label} — ${STATUS_LABEL[status]}`;
  }

  const progress = projectProgress(project);
  const strip = document.querySelector('.progress-strip');
  if (strip) {
    const bar = strip.querySelector('.progress-bar > span');
    const count = strip.querySelector('strong');
    if (bar) bar.style.width = `${progress.percent}%`;
    if (count) count.textContent = `${progress.done} / ${progress.total}`;
    const gateCount = strip.querySelector('.gate-count');
    if (gateCount) {
      const gates = gateProgress(project);
      gateCount.textContent = `関門 ${gates.passed} / ${gates.total}`;
    }
  }

  const railMission = document.querySelector(
    '.context-rail .context-item.wide .context-value',
  );
  if (railMission) {
    const statement = project.steps.mission.statement.trim();
    railMission.textContent = statement || '未記入';
    railMission.setAttribute('title', statement);
  }

  const railValues = document.querySelectorAll(
    '.context-rail .context-item .context-value',
  );
  if (railValues.length >= 4) {
    const nextId = nextIncomplete(project);
    railValues[3].textContent = NODE_MAP[nextId]?.label ?? '完了';
  }

  if (nodeId === 'failure') {
    refreshFailureGate(project);
  }
}

function refreshFailureGate(project) {
  const box = document.querySelector('[data-failure-gate]');
  if (!box) return;
  const comboId = getFailureCombo(project, state.ui);
  const gate = failureGate(project, comboId);
  box.classList.toggle('passed', gate.passed);
  const title = box.querySelector('.gate-title span');
  if (title) title.textContent = gate.passed ? '通過' : '未通過';
  const checks = box.querySelectorAll('.gate-checks span');
  if (checks[0]) {
    checks[0].classList.toggle('ok', gate.count >= 3);
    checks[0].textContent = `要因 3件以上（${gate.count}）`;
  }
  if (checks[1]) {
    checks[1].classList.toggle('ok', gate.categories >= 3);
    checks[1].textContent = `分類 3つ以上（${gate.categories}）`;
  }
  if (checks[2]) {
    checks[2].classList.toggle(
      'ok',
      gate.highImpact > 0 && gate.mitigated,
    );
    checks[2].textContent = `影響4以上に備え（${gate.highImpact}）`;
  }
}

function onSubmit(event) {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();

  if (form.dataset.form === 'add-footstep') {
    const data = Object.fromEntries(new FormData(form).entries());
    const name = String(data.name ?? '').trim();
    if (!name) return;
    state.footsteps.custom.push({
      id: uid('place'),
      name,
      place: String(data.place ?? '').trim(),
      note: String(data.note ?? '').trim(),
    });
    const ok = saveFootsteps(state.footsteps);
    if (!ok) toast('保存できませんでした。', 'error');
    state.focusForm = 'add-footstep';
    renderPreservingScroll();
    return;
  }

  const project = getProject();
  if (!project) return;

  const formName = form.dataset.form;
  const data = Object.fromEntries(new FormData(form).entries());

  if (formName === 'add-observation') {
    if (!String(data.text ?? '').trim()) return;
    project.steps.insight.observations.push({
      id: uid('obs'),
      text: String(data.text).trim(),
      source: String(data.source ?? '').trim(),
    });
  } else if (formName === 'add-stage') {
    if (!String(data.title ?? '').trim()) return;
    project.steps.goal.stages.push({
      id: uid('stg'),
      title: String(data.title).trim(),
      criteria: String(data.criteria ?? '').trim(),
    });
  } else if (formName === 'add-component') {
    if (!String(data.name ?? '').trim()) return;
    project.steps.current.components.push({
      id: uid('cmp'),
      name: String(data.name).trim(),
      function: String(data.function ?? '').trim(),
      notes: '',
    });
  } else if (formName === 'add-alt') {
    if (!String(data.text ?? '').trim()) return;
    project.steps.alternative.items.push({
      id: uid('alt'),
      componentId: form.dataset.component ?? '',
      text: String(data.text).trim(),
      axis: '水平',
      source: '',
      memo: '',
      enabled: true,
    });
  } else if (formName === 'add-alt-lens') {
    const lens = LENSES.find((item) => item.id === form.dataset.lens);
    const text = String(data.text ?? '').trim();
    const componentId = String(data.componentId ?? '');
    if (!lens || !text || !componentId) return;
    project.steps.alternative.items.push({
      id: uid('alt'),
      componentId,
      text,
      axis: lens.axis,
      source: lens.label,
      memo: lens.question,
      enabled: true,
    });
  } else if (formName === 'add-failure') {
    if (!String(data.text ?? '').trim()) return;
    const comboId = form.dataset.combo ?? '';
    project.steps.failure.byCombo[comboId] ??= [];
    project.steps.failure.byCombo[comboId].push({
      id: uid('fail'),
      text: String(data.text).trim(),
      category: String(data.category ?? 'その他'),
      likelihood: 0,
      impact: 0,
      control: '',
      mitigation: '',
    });
  } else if (formName === 'add-action') {
    if (!String(data.title ?? '').trim()) return;
    project.steps.execution.actions.push({
      id: uid('act'),
      title: String(data.title).trim(),
      owner: String(data.owner ?? '').trim(),
      due: String(data.due ?? ''),
      status: '未着手',
      note: '',
    });
  } else if (formName === 'add-metric') {
    if (!String(data.label ?? '').trim() && !String(data.value ?? '').trim()) {
      return;
    }
    project.steps.production.metrics.push({
      id: uid('met'),
      label: String(data.label ?? '').trim(),
      value: String(data.value ?? '').trim(),
    });
  } else {
    return;
  }

  touch(project);
  markDirty();
  state.focusForm = formName;
  state.focusComponent = form.dataset.component ?? '';
  state.focusCombo = form.dataset.combo ?? '';
  renderPreservingScroll();
}

function onKeydown(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const mapPin = event.target.closest('[data-map-place]');
  if (mapPin) {
    event.preventDefault();
    focusPlace(mapPin.dataset.mapPlace);
    return;
  }
  const node = event.target.closest('[data-node]');
  if (!node) return;
  event.preventDefault();
  gotoNode(node.dataset.node);
}

/* ------------------------------------------------------------------ */
/* データ操作                                                          */
/* ------------------------------------------------------------------ */

function setPath(root, path, value) {
  const parts = path.split('.');
  let cur = root;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    if (cur[key] == null) {
      cur[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

function removeItem(project, el) {
  const path = el.dataset.path;
  const index = Number(el.dataset.index);
  if (!Number.isInteger(index) || index < 0) return;

  let list;
  try {
    list = path.split('.').reduce((cur, key) => cur?.[key], project);
  } catch {
    return;
  }
  if (!Array.isArray(list) || index >= list.length) return;

  if (path === 'steps.current.components') {
    const component = list[index];
    const affectedAlts = project.steps.alternative.items
      .filter((a) => a.componentId === component?.id)
      .map((a) => a.id);
    const affectedCombos = project.steps.synthesis.combos
      .filter(
        (c) =>
          Object.prototype.hasOwnProperty.call(c.picks, component?.id) ||
          Object.values(c.picks).some((altId) => affectedAlts.includes(altId)),
      )
      .map((c) => c.id);
    if (
      affectedCombos.length &&
      !confirm(
        'この構成要素を削除すると、生成済みの組み合わせの一部も削除されます。よろしいですか？',
      )
    ) {
      return;
    }
    setUndo(project, '構成要素の削除');
    list.splice(index, 1);
    project.steps.alternative.items = project.steps.alternative.items.filter(
      (a) => a.componentId !== component?.id,
    );
    project.steps.synthesis.combos = project.steps.synthesis.combos.filter(
      (c) => !affectedCombos.includes(c.id),
    );
    removeComboRefs(project, affectedCombos);
  } else if (path === 'steps.alternative.items') {
    const altId = list[index]?.id;
    const affectedCombos = project.steps.synthesis.combos
      .filter((c) => Object.values(c.picks).includes(altId))
      .map((c) => c.id);
    if (
      affectedCombos.length &&
      !confirm(
        'この代替案を使っている組み合わせも削除されます。よろしいですか？',
      )
    ) {
      return;
    }
    setUndo(project, '代替案の削除');
    list.splice(index, 1);
    project.steps.synthesis.combos = project.steps.synthesis.combos.filter(
      (c) => !affectedCombos.includes(c.id),
    );
    removeComboRefs(project, affectedCombos);
  } else if (path === 'steps.synthesis.combos') {
    const comboId = list[index]?.id;
    setUndo(project, '組み合わせの削除');
    list.splice(index, 1);
    removeComboRefs(project, [comboId]);
  } else {
    setUndo(project, '削除');
    list.splice(index, 1);
  }

  touch(project);
  markDirty();
  renderPreservingScroll();
  offerUndo(state.undo?.label || '削除');
}

function removeComboRefs(project, ids) {
  const set = new Set(ids.filter(Boolean));
  if (!set.size) return;
  for (const id of set) {
    delete project.steps.analysis.scores[id];
    delete project.steps.failure.byCombo[id];
  }
  project.steps.analysis.shortlist = project.steps.analysis.shortlist.filter(
    (id) => !set.has(id),
  );
  if (set.has(project.steps.decision.comboId)) {
    project.steps.decision.comboId = '';
  }
}

function toggleShortlist(project, comboId, on) {
  const list = project.steps.analysis.shortlist;
  if (on && !list.includes(comboId)) list.push(comboId);
  if (!on) {
    project.steps.analysis.shortlist = list.filter((id) => id !== comboId);
  }
}

/* ------------------------------------------------------------------ */
/* 読み込み・書き出し                                                  */
/* ------------------------------------------------------------------ */

async function handleImport(file) {
  if (!file) return;
  if (file.size > 5_000_000) {
    toast('JSONが大きすぎます（5MBまで）。', 'error');
    return;
  }
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const imported = validateImport(data);
    const preview = imported
      .slice(0, 3)
      .map((p) => `・${p.title || '無題のテーマ'}`)
      .join('\n');
    if (
      !confirm(
        `${imported.length}件のテーマを読み込みます。\n\n${preview}${imported.length > 3 ? '\n・…' : ''}\n\n既存のテーマは残ります。よろしいですか？`,
      )
    ) {
      return;
    }
    const existing = new Set(state.projects.map((p) => p.id));
    for (const p of imported) {
      if (existing.has(p.id)) p.id = uid('prj');
      existing.add(p.id);
      p.updatedAt = nowISO();
    }
    state.projects = [...imported, ...state.projects];
    state.saveDisabled = false;
    const ok = persistNow();
    if (!ok) {
      state.saveDisabled = true;
      updateSaveIndicator();
      toast('読み込めませんでした：保存領域に書き込めません。', 'error');
      return;
    }
    state.loadStatus = 'ok';
    toast(`${imported.length}件のテーマを読み込みました。`, 'ok');
    location.hash = `#/p/${imported[0].id}`;
    if (location.hash === `#/p/${imported[0].id}`) render();
  } catch (error) {
    toast(`読み込めませんでした：${error.message}`, 'error');
  }
}

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fileBase(project) {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const title = String(project.title || 'project')
    .replace(/[\\/:*?"<>|\s]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${BRAND.filePrefix}-${date}-${title || 'project'}`;
}

function setUndo(project, label, extra = {}) {
  if (!project) return;
  state.undo = {
    id: project.id,
    snapshot: JSON.parse(JSON.stringify(project)),
    label,
    ...extra,
  };
}

function offerUndo(label) {
  if (!state.undo) return;
  toast(`${label}を元に戻せます`, 'info', {
    label: '元に戻す',
    onClick: restoreUndo,
  });
}

function restoreUndo() {
  const undo = state.undo;
  if (!undo) return;
  if (undo.deleted) {
    if (!state.projects.some((p) => p.id === undo.snapshot.id)) {
      const index = Math.min(
        Math.max(0, undo.index ?? 0),
        state.projects.length,
      );
      state.projects.splice(index, 0, undo.snapshot);
    }
  } else {
    const index = state.projects.findIndex((p) => p.id === undo.id);
    if (index >= 0) state.projects[index] = undo.snapshot;
    else state.projects.unshift(undo.snapshot);
  }
  if (undo.deleted) {
    state.trash = state.trash.filter(
      (item) => item.project.id !== undo.snapshot.id,
    );
    saveTrash(state.trash);
  }
  state.undo = null;
  persistNow();
  render();
  toast('元に戻しました。', 'ok');
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to execCommand */
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

function toast(message, type = 'info', action = null) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.setAttribute('role', 'status');
  el.textContent = message;
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-action';
    button.textContent = action.label;
    button.addEventListener('click', () => {
      el.remove();
      action.onClick();
    });
    el.appendChild(button);
  }
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, action ? 7000 : 3200);
}

/* ------------------------------------------------------------------ */
/* 再描画                                                              */
/* ------------------------------------------------------------------ */

function renderPreservingScroll() {
  const y = window.scrollY;
  const focus = captureFocus();
  render();
  requestAnimationFrame(() => {
    window.scrollTo(0, y);
    restoreFocus(focus);
  });
}

function captureFocus() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const info = {
    tag: el.tagName,
    selectionStart: el.selectionStart,
    selectionEnd: el.selectionEnd,
  };
  const attrs = [
    'data-path',
    'data-score',
    'data-criterion',
    'data-weight',
    'data-shortlist',
    'data-lens',
    'data-note-select',
    'data-action',
    'data-form',
  ];
  let found = false;
  for (const attr of attrs) {
    if (el.hasAttribute(attr)) {
      info[attr] = el.getAttribute(attr);
      found = true;
    }
  }
  return found ? info : null;
}

function restoreFocus(info) {
  if (!info) return;
  let selector = info.tag.toLowerCase();
  for (const attr of [
    'data-path',
    'data-score',
    'data-criterion',
    'data-weight',
    'data-shortlist',
    'data-lens',
    'data-note-select',
    'data-action',
    'data-form',
  ]) {
    if (info[attr] != null) {
      selector += `[${attr}="${cssEscape(info[attr])}"]`;
    }
  }
  const el = document.querySelector(selector);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (
    info.selectionStart != null &&
    typeof el.setSelectionRange === 'function'
  ) {
    try {
      el.setSelectionRange(info.selectionStart, info.selectionEnd);
    } catch {
      /* ignore */
    }
  }
}

boot();
