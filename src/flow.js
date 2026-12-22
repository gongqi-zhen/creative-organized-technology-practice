// Creative Organized Technology (創造性組織工学) の流れ図を、
// アプリで扱えるように定義したもの。
//
// 流れの骨格は、糸川英夫『創造性組織工学講座』に掲載された
// 「Creative Organized Technology のフローチャート」に基づく。
// 3つの局面 = 引いて考える / 組み合わせ / 試す。
// 使命分析が調査から開発への関門、失敗研究が開発から実行への関門になる。

export const PHASES = [
  {
    id: 'hiku',
    no: 'I',
    label: '引いて考える',
    en: 'INSIGHT & MISSION',
    note: 'インサイトを掘り、使命と目標を定める。',
  },
  {
    id: 'kumiawase',
    no: 'II',
    label: '組み合わせ',
    en: 'COMBINATION',
    note: '要素に分け、代替案を出し、合成して評価する。',
  },
  {
    id: 'tamesu',
    no: 'III',
    label: '試す',
    en: 'TEST & FEEDBACK',
    note: '決めて、実行し、結果から学ぶ。',
  },
];

export const CRITERIA = [
  {
    id: 'market',
    label: '市場性',
    short: '市場',
    desc: 'どの顧客層が、どれだけ購入してくれるか',
    defaultWeight: 3,
  },
  {
    id: 'cost',
    label: 'ライフサイクルコスト',
    short: 'コスト',
    desc: '調達・製造・使用・廃棄の全段階のコスト。5に近いほど低コスト',
    defaultWeight: 2,
  },
  {
    id: 'rnd',
    label: 'R&Dの見通し',
    short: 'R&D',
    desc: '必要な基礎研究・試作開発を、自社や外部のリソースで進められるか',
    defaultWeight: 3,
  },
  {
    id: 'channel',
    label: '流通機構',
    short: '流通',
    desc: '直販を含め、製品をどのように市場へ届けるか',
    defaultWeight: 2,
  },
  {
    id: 'competitor',
    label: 'コンペティター',
    short: '競合',
    desc: '競合の存在と、それに対する優位性',
    defaultWeight: 2,
  },
  {
    id: 'facility',
    label: '製造設備',
    short: '設備',
    desc: '自社または他社に、必要な製造設備があるか',
    defaultWeight: 2,
  },
];

export const FAILURE_CATEGORIES = [
  '特許',
  '法規制',
  '消費者の反応',
  '市場・経済',
  '戦争・災害',
  '社内体制',
  '技術',
  '資金',
  '人材',
  'その他',
];

// 「オルタナティブを発見するチャート」の12の入口。
// 水平4・垂直4・触媒4。案が出ないときは、ここから強制的に視点を動かす。
export const LENS_GROUPS = [
  {
    axis: '水平',
    title: '水平思考',
    note: '時間を今に固定して、空間を動く。',
    items: [
      {
        id: 'place',
        label: '居を変える',
        question: '住む場所、働く場所、視点の位置を変えたら、何が見えるか？',
        hint: '都市と地方、日本と海外。',
      },
      {
        id: 'travel',
        label: '旅をする',
        question: '知らない土地を歩いたら、何を持ち帰るか？',
        hint: '旅先の屋台、市場、公園、人の習慣。',
      },
      {
        id: 'knowledge',
        label: '知識を広める',
        question: '本の著者、講師、現場の人に会ったら、何を聞くか？',
        hint: '情報が集中している人に会う。',
      },
      {
        id: 'info',
        label: '情報を集める',
        question: 'SNS、特許、論文、海外事例から、何が使えるか？',
        hint: '検索語を変える。異なる言語で調べる。',
      },
    ],
  },
  {
    axis: '垂直',
    title: '垂直思考',
    note: '時間を遡り、歴史から探す。',
    items: [
      {
        id: 'industry',
        label: '業界・他社・自社の歴史',
        question: '過去に失敗した試み、忘れられた成功は何か？',
        hint: '社史、業界紙、昔のカタログ。',
      },
      {
        id: 'tech-history',
        label: '技術の歴史',
        question: '昔の技術が、別の用途で復活していないか？',
        hint: '素材、製法、道具の歴史。',
      },
      {
        id: 'japan-history',
        label: '日本の歴史',
        question: '日本の生活史・文化史に、似た解決はないか？',
        hint: '江戸の知恵、地域の習慣、祭り。',
      },
      {
        id: 'world-history',
        label: '世界の歴史',
        question: '海外の歴史に、別の前提の解決はないか？',
        hint: '宗教、制度、交易、移住の歴史。',
      },
    ],
  },
  {
    axis: '触媒',
    title: '触媒',
    note: '制約や他者の力で、発想を触発する。',
    items: [
      {
        id: 'adversity',
        label: '逆境',
        question: '予算1/10、時間1/10、仲間1人だったら、どうするか？',
        hint: '制約を極端にすると、本質が見える。',
      },
      {
        id: 'announce',
        label: '目的の先行発表',
        question: '先に目的を宣言したら、どんな案が集まるか？',
        hint: '発表の場をつくり、後に引けないようにする。',
      },
      {
        id: 'responsibility',
        label: '社会的責任',
        question: '誰のために、何を守るべきか？',
        hint: '弱い立場の人、次の世代、地域。',
      },
      {
        id: 'outsider',
        label: '異質な人',
        question: '自分と違う専門・文化の人なら、何と言うか？',
        hint: 'イスラエル人、職人、子ども、外国人。',
      },
    ],
  },
];

export const LENSES = LENS_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, axis: group.axis })),
);

export const TODAY_QUESTIONS = {
  insight: '誰が、いつ、どこで、何に困っているか？',
  goal: '第一段階は、今日1人で何時間でできるか？',
  mission: '誰のために、何を変えるのか？',
  current: 'その構成要素は、他を変えずに変えられるか？',
  alternative: 'まだ出ていない異質な案は何か？',
  synthesis: '一見ばかげた組み合わせはどれか？',
  analysis: 'なぜ、その点数なのか？',
  failure: '最悪の1件に、どう備えるか？',
  decision: 'どんな事実が起きたら、この決定を覆すか？',
  execution: '最初の一歩は、手のひらに乗るか？',
  production: '予測と実際は、どこが違ったか？',
  feedback: '何を学び、どこへ戻るか？',
};

export const LAWS = [
  {
    id: 'teNoHira',
    label: '手のひらの法則',
    question: '最初の一歩は、手のひらに乗る大きさまで小さくできているか？',
    hint: 'ペンシルロケットのように、小さく試せる形から始める。',
  },
  {
    id: 'hangyaku',
    label: '反逆の法則',
    question: '前例・常識・師の教えの、どこに反逆するのか？',
    hint: '「前例がないからやってみよう」という精神。',
  },
  {
    id: 'monogatari',
    label: '物語共有の法則',
    question: 'なぜやるのかを、人が語りたくなる物語にできているか？',
    hint: '使命を物語として共有し、人を巻き込む。',
  },
];

const R = (x, y, w, h) => ({ shape: 'rect', x, y, w, h });

export const NODES = [
  {
    id: 'techInfo',
    label: '技術情報バンク',
    lines: ['技術情報', 'バンク'],
    kind: 'input',
    phase: 'hiku',
    layout: { shape: 'circle', cx: 95, cy: 145, r: 50 },
    lead:
      '使える技術、まだ誰も組み合わせていない技術を集める。特許・論文・社内の試作・現場の知恵が材料になる。',
    hints: [
      '技術情報バンクは、インサイトを具体化するための材料。',
      '製法・材料・ソフトウェア・人材も「技術」として数える。',
      '「できない理由」ではなく「使える部品」として眺める。',
    ],
    rules: ['ここではアイデアを評価しない。', '情報の出所と日付を残す。'],
  },
  {
    id: 'envResearch',
    label: '環境研究',
    lines: ['環境研究'],
    kind: 'input',
    phase: 'hiku',
    layout: { shape: 'circle', cx: 95, cy: 455, r: 50 },
    lead:
      '市場、規制、社会、競合、海外の事例。外の環境が変わると、同じ技術でも意味が変わる。',
    hints: [
      '空間で引く：都市と地方、日本と海外。',
      '時間で引く：過去の失敗、これからの規制。',
      '比較で引く：異業種のやり方。',
    ],
    rules: ['事実と解釈を分けて書く。', '数字と出所を残す。'],
  },
  {
    id: 'insight',
    no: 1,
    label: 'インサイト',
    sub: 'マスクド・ニード',
    kind: 'step',
    phase: 'hiku',
    next: 'goal',
    layout: R(20, 268, 150, 60),
    lead:
      '表に出ている要望の奥にある、まだ言葉になっていないニーズ（マスクド・ニード）を探す。',
    hints: [
      '「もっと便利に」ではなく、具体的な場面と感情で書く。',
      '本人が言ったことと、観察したことを分ける。',
      '解決策を先に書かない。',
    ],
    rules: [
      'インタビューは深掘りする（デプスインタビュー）。',
      '技術情報バンクと環境研究を材料にする。',
    ],
    example:
      '熱帯魚の水槽なら、「魚を生かす」ではなく「魚を鑑賞する」という隠れた欲求に気づく。',
  },
  {
    id: 'goal',
    no: 2,
    label: '目標設定',
    kind: 'step',
    phase: 'hiku',
    law: 'teNoHira',
    next: 'mission',
    layout: R(195, 268, 110, 60),
    lead:
      '自分の現在の能力からではなく、何を要求されているかから始める。目標までの階段を設計する。',
    hints: [
      '階段は「新聞紙1日分」の細かさで。',
      '発表の場をつくり、後に引けないようにする。',
      '拍手のスポンサーを1人用意する。',
    ],
    rules: [
      '能力創造法：Step1 要求から / Step2 階段 / Step3 巻き込む / Step4 拍手。',
      '能力は親からもらうものではなく、自分で創造するもの。',
    ],
    example: 'ペンシル → ベビー → カッパ → ラムダ → ミュー。',
  },
  {
    id: 'pmDecision',
    label: 'PMの決定',
    lines: ['PMの決定'],
    kind: 'input',
    phase: 'hiku',
    layout: { shape: 'ellipse', cx: 250, cy: 375, rx: 55, ry: 26 },
    lead:
      'PM（プロジェクトマネージャー、または決定権者）が、いつ、何を決めたか。予算・期限・体制の前提を残す。',
    hints: ['トップの決定を記録する。', '前提が変わったら、ここに戻る。'],
    rules: ['決定と前提を混ぜない。'],
  },
  {
    id: 'mission',
    no: 3,
    label: '使命分析',
    kind: 'step',
    phase: 'hiku',
    law: 'monogatari',
    next: 'current',
    layout: R(330, 268, 90, 60),
    lead:
      '目標の背後にある「何のために」（What for）を明らかにする。使命が変われば、生まれるアイデアが変わる。',
    hints: [
      '空間で引く：場所を変える、旅をする。',
      '時間で引く：歴史を遡る。',
      '比較で引く：異質なものと比べる。',
      '使命は1つに決めず、候補を2〜3つ並べてから選ぶ。',
      '「しないこと」が決まると、使命が強くなる。',
    ],
    rules: ['使命は解決策を縛らない。', '「誰のために」を忘れない。'],
    example:
      '水槽の使命を「魚を生かす」と置くか「魚を鑑賞する」と置くかで、設計はまったく変わる。',
  },
  {
    id: 'current',
    no: 4,
    label: '現状分析',
    kind: 'step',
    phase: 'kumiawase',
    next: 'alternative',
    layout: R(570, 175, 125, 42),
    lead:
      '対象を構成要素に分解する。新しいもの（0→1）なら、一次部品レベルまでシンプルに。',
    hints: [
      'PBS：部品で分ける / FBS：機能で分ける / WBS：作業で分ける。',
      'まず4つ前後で捉える。',
      '既存品の改良（1→10）なら、使命に照らして要素を再定義する。',
    ],
    rules: ['要素は、他の要素に依存しない一次部品から。', '分解しすぎない。'],
    example:
      '自動車の出発点は「馬車＋エンジン」。ペンシルロケットは「機体・尾翼・燃料」。',
  },
  {
    id: 'alternative',
    no: 5,
    label: 'オルタナティブ',
    kind: 'step',
    phase: 'kumiawase',
    law: 'hangyaku',
    next: 'synthesis',
    layout: R(570, 225, 125, 42),
    lead:
      '各構成要素に対して、代替案を出す。この段階では、コストも実現性も口にしない。',
    hints: [
      '水平思考：居を変える、旅をする、知識を広める、情報を集める。',
      '垂直思考：業界・他社・自社の歴史、技術史、日本史、世界史。',
      '触媒：逆境、目的の先行発表、社会的責任、異質な人。',
    ],
    rules: ['NOを言わない。', '多様なバックグラウンドの人を巻き込む。', '異質な案ほど歓迎する。'],
    example: 'ランチ定食：主食4 × 主菜3 × 副菜3 × 汁物3 = 108通り。',
  },
  {
    id: 'synthesis',
    no: 6,
    label: 'システム合成',
    kind: 'step',
    phase: 'kumiawase',
    next: 'analysis',
    layout: R(570, 275, 125, 42),
    lead:
      'オルタナティブを機械的に組み合わせて、候補を列挙する。ここでは評価しない。',
    hints: [
      '1人の天才より、多様な人材の組み合わせで天才以上の能力を。',
      '組み合わせは発見であり、発明ではない。',
      '多すぎるなら、使う代替案を絞ってから生成する。',
    ],
    rules: ['ここでもNOを言わない。', '全組み合わせを一度眺める。'],
  },
  {
    id: 'analysis',
    no: 7,
    label: 'システム分析',
    kind: 'step',
    phase: 'kumiawase',
    next: 'failure',
    layout: R(570, 325, 125, 42),
    lead:
      '候補を評価し、4〜5個に絞る。コストや実現性は、ここで初めて問う。',
    hints: [
      '6つの評価軸：市場性、ライフサイクルコスト、R&D、流通、競合、製造設備。',
      '重みは自社の状況で変えてよい。',
      'R&Dの視点を忘れない。',
      '6軸すべてを採点した候補だけに順位を付ける。',
      '未評価が残る候補は「暫定」として扱う。',
    ],
    rules: ['高評価の4〜5個を失敗研究へ。', '評価の理由を残す。'],
  },
  {
    id: 'failure',
    no: 8,
    label: '失敗研究',
    kind: 'step',
    phase: 'kumiawase',
    next: 'decision',
    layout: R(570, 445, 125, 52),
    lead:
      '候補ごとに、失敗要因を最低3件、できれば20件、理想100件。影響の大きい要因には備えを。',
    hints: [
      '特許、法規制、消費者の反発、戦争や経済、社内体制、技術、資金、人材。',
      '最低3件、できれば20件、理想100件。',
      '分類が3つ以上あるかを見る。20件挙げると、自然に冷静になる。',
      '影響の大きい要因には、備えを1行。失敗を消すのではなく、備える。',
    ],
    rules: ['最低3件・3分類。', '影響4以上には備え。', '目安20件、理想100件。'],
  },
  {
    id: 'decision',
    no: 9,
    label: '決定',
    kind: 'step',
    phase: 'tamesu',
    next: 'execution',
    layout: R(860, 255, 100, 52),
    lead:
      '評価と失敗研究を踏まえ、トップが決める。決めた理由を残す。',
    hints: [
      '意思決定はトップがやる。',
      '失敗要因を消すのではなく、備える。',
      '決められないなら、使命に戻る。',
      '使命への貢献と、決定を覆す条件を書く。',
      '反対意見を残す。',
    ],
    rules: [
      '決めた理由を書く。',
      '使命への貢献と反証条件を書く。',
      '決定日と決定者を残す。',
    ],
  },
  {
    id: 'execution',
    no: 10,
    label: '実行',
    kind: 'step',
    phase: 'tamesu',
    next: 'production',
    layout: R(985, 255, 100, 52),
    lead:
      '決めたことを、階段に沿って実行する。誰が、いつまでに、何を。',
    hints: ['小さく試す。', '発表の場をつくる。', '後に引けないようにする。'],
    rules: ['行動は1つずつ。', '完了の定義を決める。'],
  },
  {
    id: 'production',
    no: 11,
    label: '生産',
    kind: 'outcome',
    phase: 'tamesu',
    next: 'feedback',
    layout: { shape: 'circle', cx: 1140, cy: 281, r: 36 },
    lead:
      '実行した結果を、社会に出す。成果と指標を記録する。',
    hints: ['売上だけでなく、学びも成果。', '使われ方を見る。'],
    rules: ['数字と物語の両方を残す。'],
  },
  {
    id: 'feedback',
    no: 12,
    label: 'フィードバック',
    kind: 'loop',
    phase: 'tamesu',
    next: 'insight',
    layout: { shape: 'rect', x: 830, y: 530, w: 150, h: 38, rx: 19 },
    lead:
      '結果から学び、次の「引いて考える」へ戻る。',
    hints: [
      '失敗は、次のインサイトの材料。',
      'どこに戻るかを決める。',
      '小さく試した結果を、次の階段へ。',
    ],
    rules: ['フィードバックはインサイトへ。', '学びを言葉にする。'],
  },
];

export const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n]));

export const STEP_NODES = NODES.filter((n) => n.kind === 'step' || n.kind === 'outcome' || n.kind === 'loop');

export const STEP_ORDER = [
  'insight',
  'goal',
  'mission',
  'current',
  'alternative',
  'synthesis',
  'analysis',
  'failure',
  'decision',
  'execution',
  'production',
  'feedback',
];

export const LOOP_TARGETS = STEP_ORDER.filter((id) => id !== 'feedback');

export function phaseOf(nodeId) {
  return NODE_MAP[nodeId]?.phase ?? 'hiku';
}

export function nextNode(nodeId) {
  return NODE_MAP[nodeId]?.next ?? null;
}
