// 静态内容：技能定义、备考策略、练习类型、初始词汇、Band 换算参考

export const SKILLS = [
  {
    id: 'listening',
    name: '听力',
    en: 'Listening',
    icon: 'i-headphones',
    desc: '四段录音，共 40 题，约 30 分钟。训练精听、定位与同义替换。',
    strategies: [
      { title: '熟悉题型与指令', body: 'Section 1 日常对话、Section 2 独白、Section 3 学术讨论、Section 4 学术讲座。动笔前先读题、划关键词。' },
      { title: '抓住拼写与数字', body: '人名、地名、日期、电话号码高频出现，注意大小写、单复数和连字符。' },
      { title: '警惕同义替换', body: '答案很少出现原词，多做题干与原文的同义替换配对练习。' },
      { title: '精听胜过泛听', body: '每天 10–15 分钟逐句听写（dictation），比盲目听一整套更有效。' },
      { title: '检查拼写与语法', body: '拼写错误直接失分，考前默写高频答案词（日期、星期、货币等）。' },
    ],
  },
  {
    id: 'reading',
    name: '阅读',
    en: 'Reading',
    icon: 'i-book',
    desc: '三篇文章，共 40 题，60 分钟。练定位、速读与判断题逻辑。',
    strategies: [
      { title: '先看题，再读文', body: 'T/F/NG、匹配、标题、填空各有套路，先明确题型再决定阅读方式。' },
      { title: '用定位词找答案', body: '数字、专有名词、大写字母是天然定位锚点，先扫读再精读。' },
      { title: '严格时间管理', body: '三篇共 60 分钟，单篇不要超过 20 分钟，拿不准的先跳过。' },
      { title: '积累同义替换', body: '把题干与原文的替换词对记进词汇本，是阅读提分核心。' },
      { title: '精读真题并复盘', body: '每天精读一篇真题，逐题分析错因：定位失败、词汇、还是逻辑。' },
    ],
  },
  {
    id: 'writing',
    name: '写作',
    en: 'Writing',
    icon: 'i-quill',
    desc: 'Task 1 图表（20 分钟）+ Task 2 议论文（40 分钟）。练结构与语料。',
    strategies: [
      { title: 'Task 1 学会概括', body: '描述趋势、对比、极值，而不是罗列所有数字；开头改写题干。' },
      { title: 'Task 2 结构清晰', body: '观点 + 段落主题句 + 例证，练习四段式：引入、两段论证、结论。' },
      { title: '严格执行时间', body: 'Task 1 约 20 分钟、Task 2 约 40 分钟，留几分钟检查拼写。' },
      { title: '按话题积累语料', body: '教育、环境、科技、社会等高频话题，各积累 5–10 个词组句型。' },
      { title: '改错比新写更重要', body: '对照范文修改自己的文章，或找批改，把错误分类记录。' },
    ],
  },
  {
    id: 'speaking',
    name: '口语',
    en: 'Speaking',
    icon: 'i-bubble',
    desc: 'Part 1 问答、Part 2 独白、Part 3 深入讨论，共 11–14 分钟。',
    strategies: [
      { title: '流利度优先', body: '连贯比完美重要，用连接词（well, you know, the thing is）争取思考时间。' },
      { title: 'Part 2 用 1 分钟笔记', body: '记关键词而非整句，准备讲满 1.5–2 分钟。' },
      { title: '录音回听', body: '录下 2 分钟的回答，回听找出卡壳点和重复词，逐次改进。' },
      { title: '按话题准备词库', body: '人物、地点、经历、喜好等话题各准备 10 个地道表达。' },
      { title: '定期全真模拟', body: '按题库计时完整模拟，习惯考试节奏与压力。' },
    ],
  },
];

export const SKILL_TYPES = {
  listening: ['精听', '真题 Section', '整套模考', '听力词汇'],
  reading: ['精读', '真题 Passage', '整套模考', '泛读'],
  writing: ['Task 1 练习', 'Task 2 练习', '范文仿写', '整套模考'],
  speaking: ['Part 1', 'Part 2', 'Part 3', '录音练习', '整套模考'],
};

export const SKILL_ACCENT = {
  listening: 'listening',
  reading: 'reading',
  writing: 'writing',
  speaking: 'speaking',
};

// 听力/阅读 正确数 → Band 参考换算（以官方每次考试为准，这里为常见参考值）
const RAW_TO_BAND = [
  [40, 9.0], [39, 8.5], [38, 8.0], [37, 8.0], [36, 8.0], [35, 7.5], [34, 7.5], [33, 7.5], [32, 7.0],
  [31, 7.0], [30, 7.0], [29, 6.5], [28, 6.5], [27, 6.5], [26, 6.0], [25, 6.0], [24, 6.0], [23, 5.5],
  [22, 5.5], [21, 5.5], [20, 5.0], [19, 5.0], [18, 5.0], [17, 4.5], [16, 4.5], [15, 4.5], [14, 4.0],
  [13, 4.0], [12, 4.0], [11, 3.5], [10, 3.5], [9, 3.0], [8, 3.0], [7, 3.0], [6, 2.5], [5, 2.5],
  [4, 2.0], [3, 2.0], [2, 1.5], [1, 1.0], [0, 1.0],
];

export function correctToBand(n, total = 40) {
  if (!Number.isFinite(n) || !Number.isFinite(total) || total <= 0) return null;
  const pct = n / total;
  // 按 40 题折算到参考表
  const scaled = Math.round(pct * 40);
  const clamped = Math.max(0, Math.min(40, scaled));
  const hit = RAW_TO_BAND.find(([raw]) => raw <= clamped);
  return hit ? hit[1] : 1.0;
}

export const STARTER_VOCAB = [
  { word: 'aural', meaning: 'adj. 听觉的', example: 'The aural section of the test requires careful listening.', category: 'listening' },
  { word: 'skim', meaning: 'v. 略读；浏览', example: 'Skim the passage first to find the main idea.', category: 'reading' },
  { word: 'paraphrase', meaning: 'v./n. 改写，释义', example: 'The correct answer often paraphrases the question.', category: 'reading' },
  { word: 'cohesive', meaning: 'adj. 连贯的；有凝聚力的', example: 'Use linking words to make your essay cohesive.', category: 'writing' },
  { word: 'articulate', meaning: 'v. 清晰表达 adj. 口齿伶俐的', example: 'Try to articulate your opinion clearly in Part 3.', category: 'speaking' },
  { word: 'fluency', meaning: 'n. 流利度', example: 'Fluency matters more than perfect grammar in speaking.', category: 'speaking' },
  { word: 'meticulous', meaning: 'adj. 一丝不苟的', example: 'She is meticulous about spelling in her answers.', category: 'general' },
  { word: 'procrastinate', meaning: 'v. 拖延', example: 'Do not procrastinate; start with a 25-minute practice.', category: 'general' },
  { word: 'indispensable', meaning: 'adj. 不可或缺的', example: 'Vocabulary is indispensable for a high band score.', category: 'general' },
  { word: 'band', meaning: 'n. 分数段（0–9）', example: 'She is aiming for a band 7 in Writing.', category: 'general' },
];

export const CATEGORIES = [
  { id: 'general', name: '通用' },
  { id: 'listening', name: '听力' },
  { id: 'reading', name: '阅读' },
  { id: 'writing', name: '写作' },
  { id: 'speaking', name: '口语' },
];

export const BAND_OPTIONS = [9.0, 8.5, 8.0, 7.5, 7.0, 6.5, 6.0, 5.5, 5.0, 4.5, 4.0, 3.5, 3.0, 2.5, 2.0, 1.5, 1.0];
