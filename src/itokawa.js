// 糸川英夫の生涯と、ゆかりの地のための静的な資料。
// 事実（年譜・場所の由来）と、個人の訪問メモは分けて扱う。
// 年譜は ISAS 生誕100年記念サイト、ISAS 日本の宇宙開発の歴史、
// JAXA 的川泰宣インタビュー、Wikipedia などを参照して構成した。

export const ITOKAWA_INTRO = `的川泰宣さんの話をきっかけに、糸川英夫という人の生き方に惹かれた。
本を読み、ゆかりの地を訪ね、その足跡を辿ってきた。ここは、その記録の置き場。
年譜は公開資料に基づき、訪問メモは私の言葉で育てていく。`;

export const ITOKAWA_TIMELINE = [
  {
    year: '1912',
    text: '7月20日、東京市麻布区（現・東京都港区西麻布）に生まれる。父は麻布の笄小学校の教師だった。',
  },
  {
    year: '1935',
    text: '東京帝国大学工学部航空学科を卒業し、中島飛行機へ。九七式戦闘機、一式戦闘機「隼」、二式単座戦闘機「鍾馗」などの設計に関わる。',
  },
  {
    year: '1941',
    text: '東京帝国大学第二工学部の助教授に就任。',
  },
  {
    year: '1945',
    text: '敗戦。航空機の研究が禁止され、音響工学や医用電子の研究へ向かう。',
  },
  {
    year: '1948',
    text: '東京大学教授に就任。1949年、音響工学で博士号。',
  },
  {
    year: '1954',
    text: '東京大学生産技術研究所に AVSA（航空・超音速空気力学）研究班を組織。',
  },
  {
    year: '1955',
    text: '4月、国分寺でペンシルロケットを水平発射。8月、秋田県道川海岸でベビーロケットの飛翔実験を行う。',
  },
  {
    year: '1958',
    text: 'カッパロケットで国際地球観測年（IGY）の上層大気観測に参加。',
  },
  {
    year: '1960',
    text: 'ラムダロケット計画が動き出す。10月、糸川が内之浦を現地調査。',
  },
  {
    year: '1962',
    text: '鹿児島宇宙空間観測所（内之浦）が起工。5月の K-8-10 事故を最後に、秋田での実験を終える。',
  },
  {
    year: '1964',
    text: '東京大学宇宙航空研究所が発足。',
  },
  {
    year: '1967',
    text: '東京大学を退官。組織工学の研究・普及へ。組織工学研究会を発足。',
  },
  {
    year: '1970',
    text: '2月11日、内之浦から L-4S-5号機で日本初の人工衛星「おおすみ」が上がる。糸川は退官後、後進の仕事として見届けた。',
  },
  {
    year: '1972',
    text: '紫綬褒章を受章。',
  },
  {
    year: '1992',
    text: '約半世紀かけたヴァイオリン「ヒデオ・イトカワ号」を完成。80歳の誕生日にサントリーホールでコンサートを開く。',
  },
  {
    year: '1993',
    text: '『糸川英夫の創造性組織工学講座』（プレジデント社）を刊行。',
  },
  {
    year: '1995',
    text: '長野県丸子町（現・上田市）へ移り住む。信州国際音楽村の設計に関わる。',
  },
  {
    year: '1996',
    text: '84歳の誕生日（7月20日、海の日）に、信州国際音楽村で「海の日記念コンサート」を開く。',
  },
  {
    year: '1999',
    text: '2月21日、多発性脳梗塞のため丸子町の病院で逝去。86歳。5月、遺骨はイスラエル・ネゲブ砂漠（セデボケル付近）に散骨されたと伝えられる。',
  },
];

export const ITOKAWA_PLACES = [
  {
    id: 'kogai',
    name: '笄小学校',
    mapLabel: '東京・笄小学校',
    map: { x: 334.8, y: 272.9, labelX: 348, labelY: 277 },
    place: '東京都港区麻布',
    region: '東京',
    fact: '糸川英夫の父は、麻布の笄小学校の教師だった。英夫自身は南山小学校に越境入学し、飛び級で卒業した。',
    seedNote: '麻布の笄小学校。父が教師をしていた。',
  },
  {
    id: 'ueda',
    name: '信州国際音楽村（上田市丸子）',
    mapLabel: '上田・音楽村',
    map: { x: 313, y: 259.9, labelX: 301, labelY: 264, anchor: 'end' },
    place: '長野県上田市',
    region: '信州',
    fact: '糸川は1995年に丸子町（現・上田市）へ移り住み、信州国際音楽村の設計に関わった。1996年、84歳の誕生日（7月20日・海の日）に「海の日記念コンサート」を開いた。旧宅は「じねんや糸川」として残る。',
    seedNote: '長野県上田市音楽村。',
  },
  {
    id: 'michikawa',
    name: '道川海岸',
    mapLabel: '道川海岸',
    map: { x: 339.8, y: 201.1, labelX: 352, labelY: 205 },
    place: '秋田県由利本荘市',
    region: '秋田',
    fact: '1955年8月、ペンシルからベビーへ進んだ飛翔実験の場。カッパの実験も行われ、1962年5月の K-8-10 事故が秋田での最後の実験になった。日本最初のロケット発射場の石碑がある。',
    seedNote: '秋田県道川海岸。',
  },
  {
    id: 'uchinoura',
    name: '内之浦宇宙空間観測所',
    mapLabel: '内之浦',
    map: { x: 204.6, y: 353.8, labelX: 192, labelY: 357, anchor: 'end' },
    place: '鹿児島県肝付町',
    region: '鹿児島',
    fact: '1960年10月、糸川が現地を訪れ、1962年に鹿児島宇宙空間観測所が起工。1970年2月11日、L-4S-5号機で日本初の人工衛星「おおすみ」が上がった。糸川は1967年に東大を退官しており、打ち上げは後進の仕事。的川泰宣さんは大学院生として参加した。',
    seedNote: '鹿児島県内之浦。',
  },
  {
    id: 'tanegashima',
    name: '種子島宇宙センター',
    mapLabel: '種子島',
    map: { x: 203, y: 369.4, labelX: 215, labelY: 374 },
    place: '鹿児島県南種子町',
    region: '鹿児島',
    fact: '1966年に科学技術庁が大型ロケット射場として選定。1969年に種子島宇宙センターが開設され、1975年に N-1 ロケットが上がった。糸川が選んだ内之浦の固体ロケットとは別に、大型液体ロケットの基地として発展した。',
    seedNote: '鹿児島県種子島。',
  },
  {
    id: 'negev',
    name: 'ベエルシェバ / セデボケル',
    mapLabel: 'ベエルシェバ / セデボケル',
    mapLabelLines: ['ベエルシェバ', 'セデボケル'],
    map: { x: 660, y: 242.4, labelX: 648, labelY: 236, anchor: 'end' },
    place: 'イスラエル・ネゲブ砂漠',
    region: 'イスラエル',
    fact: 'ベエルシェバはネゲブ砂漠の入口。セデボケルはベン・グリオンの隠遁地。糸川の遺骨は1999年5月、ネゲブ砂漠に散骨されたと伝えられる。',
    seedNote: 'イスラエル、ベエルシェバ、セデボケル。',
  },
  {
    id: 'kuwait',
    name: 'クウェート南部（サウジアラビア国境方面）',
    mapLabel: 'クウェート南部',
    map: { x: 795.2, y: 267.4, labelX: 807, labelY: 271 },
    place: 'クウェート',
    region: '中東',
    fact: '1970年2月11日、おおすみは内之浦から打ち上げられ、約145分で地球を一周した。公開資料では、糸川とクウェートの直接の接点を確認できていない。ここはあなたの記憶として残す。',
    seedNote: 'おおすみが頭上を飛んだとき、糸川さんがいたところ——という記憶。',
    unverified: true,
  },
];

export const ITOKAWA_SOURCES = [
  {
    label: 'ISAS「日本の宇宙開発の父 糸川英夫 生誕100年記念サイト」',
    url: 'https://www.isas.jaxa.jp/j/special/2012/prof.itokawa/',
  },
  {
    label: 'ISAS「日本の宇宙開発の歴史」',
    url: 'https://www.isas.jaxa.jp/j/japan_s_history/',
  },
  {
    label: 'JAXA「的川泰宣～ペンシルロケット物語～」',
    url: 'https://www.jaxa.jp/article/interview/sp1/prologue_p2_j.html',
  },
  {
    label: 'Wikipedia「糸川英夫」',
    url: 'https://ja.wikipedia.org/wiki/糸川英夫',
  },
  {
    label: '糸川英夫『糸川英夫の創造性組織工学講座』（プレジデント社、1993）',
    url: 'https://ndlsearch.ndl.go.jp/books/R100000002-I000002242709',
  },
  {
    label: '田中猪夫『国産ロケットの父 糸川英夫のイノベーション』（日経BP）',
    url: 'https://bookplus.nikkei.com/atcl/catalog/24/02/05/01250/',
  },
  {
    label: '的川泰宣『やんちゃな独創 — 糸川英夫伝』（日刊工業新聞社、2004）',
    url: 'https://pub.nikkan.co.jp/book/b10019406.html',
  },
  {
    label: '日本記者クラブ「国産ロケット」的川泰宣さん勉強会',
    url: 'https://www.jnpc.or.jp/archive/conferences/36519/report',
  },
  {
    label: 'Natural Earth（地図データ、パブリックドメイン）',
    url: 'https://www.naturalearthdata.com/',
  },
  {
    label: '的川泰宣さんの話（あなたの聴講メモ）',
    url: '',
  },
];

export function footstepsMarkdown(footsteps = {}) {
  const notes = footsteps.notes ?? {};
  const custom = footsteps.custom ?? [];
  const intro = String(footsteps.intro || ITOKAWA_INTRO).trim();
  const lines = ['# 糸川英夫の足跡', '', intro, '', '## 年譜', ''];
  for (const item of ITOKAWA_TIMELINE) {
    lines.push(`- **${item.year}**: ${item.text}`);
  }
  lines.push('', '## 足跡', '');
  for (const place of ITOKAWA_PLACES) {
    const note = String(notes[place.id] ?? place.seedNote ?? '').trim();
    lines.push(
      `### ${place.name}`,
      '',
      `- 場所: ${place.place}`,
      `- 事実: ${place.fact}`,
      '',
      note || '（未記入）',
      '',
    );
  }
  for (const place of custom) {
    const note = String(notes[place.id] ?? place.note ?? '').trim();
    lines.push(
      `### ${place.name}`,
      '',
      `- 場所: ${place.place || '—'}`,
      '',
      note || '（未記入）',
      '',
    );
  }
  lines.push('## 出典', '');
  for (const source of ITOKAWA_SOURCES) {
    lines.push(`- ${source.label}${source.url ? ` — ${source.url}` : ''}`);
  }
  return `${lines.join('\n').trim()}\n`;
}
