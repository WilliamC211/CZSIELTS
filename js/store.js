// 数据层：localStorage 持久化、导入/导出、统计计算

const KEY = 'ielts-workbench.v1';
const APP_TAG = 'ielts-workbench';

export function uid() {
  return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
}

export function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toDateStr(d);
}

export function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromDateStr(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function defaultState() {
  return {
    profile: {
      name: '',
      targetBand: 7.0,
      testDate: '',
      dailyMinutes: 60,
    },
    sessions: [],
    vocab: [],
    materials: [],
  };
}

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.app !== APP_TAG) return defaultState();
    // 统一信封格式 { app, version, savedAt, data }; 兼容旧的直接格式
    const src = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    const base = defaultState();
    return {
      profile: { ...base.profile, ...(src.profile || {}) },
      sessions: Array.isArray(src.sessions) ? src.sessions : [],
      vocab: Array.isArray(src.vocab) ? src.vocab : [],
      materials: Array.isArray(src.materials) ? src.materials : [],
    };
  } catch (e) {
    console.warn('加载本地数据失败', e);
    return defaultState();
  }
}

export function save() {
  state.savedAt = new Date().toISOString();
  localStorage.setItem(KEY, JSON.stringify({
    app: APP_TAG,
    version: 1,
    savedAt: state.savedAt,
    data: state,
  }));
}

export function getState() { return state; }
export function getProfile() { return state.profile; }

// ---------- 学习记录 ----------
export function addSession(data) {
  const s = {
    id: uid(),
    date: todayStr(),
    skill: 'listening',
    type: '精听',
    durationMin: 30,
    band: null,
    correct: null,
    note: '',
    ...data,
  };
  state.sessions.push(s);
  save();
  return s;
}

export function updateSession(id, patch) {
  const s = state.sessions.find((x) => x.id === id);
  if (!s) return null;
  Object.assign(s, patch);
  save();
  return s;
}

export function deleteSession(id) {
  state.sessions = state.sessions.filter((x) => x.id !== id);
  save();
}

// ---------- 词汇 ----------
export function addWord(data) {
  const w = {
    id: uid(),
    word: '',
    meaning: '',
    example: '',
    category: 'general',
    learned: false,
    addedAt: new Date().toISOString(),
    learnedAt: null,
    ...data,
  };
  state.vocab.unshift(w);
  save();
  return w;
}

export function updateWord(id, patch) {
  const w = state.vocab.find((x) => x.id === id);
  if (!w) return null;
  Object.assign(w, patch);
  if (patch.learned !== undefined) w.learnedAt = patch.learned ? new Date().toISOString() : null;
  save();
  return w;
}

export function deleteWord(id) {
  state.vocab = state.vocab.filter((x) => x.id !== id);
  save();
}

// ---------- 素材（元数据；文件本体在 IndexedDB，见 materials.js） ----------
export function addMaterial(meta) {
  const m = {
    id: uid(),
    skill: 'listening',
    category: 'practice', // practice | answer
    name: '未命名素材',
    type: '',
    size: 0,
    note: '',
    source: '',
    addedAt: new Date().toISOString(),
    ...meta,
  };
  state.materials.unshift(m);
  save();
  return m;
}

export function updateMaterial(id, patch) {
  const m = state.materials.find((x) => x.id === id);
  if (!m) return null;
  Object.assign(m, patch);
  save();
  return m;
}

export function removeMaterialMeta(id) {
  state.materials = state.materials.filter((x) => x.id !== id);
  save();
}

// ---------- 个人与目标 ----------
export function updateProfile(patch) {
  Object.assign(state.profile, patch);
  save();
}

// ---------- 导出 / 导入 ----------
export function exportJSON() {
  return JSON.stringify({
    app: APP_TAG,
    version: 1,
    savedAt: new Date().toISOString(),
    data: state,
  }, null, 2);
}

export function exportFilename() {
  return `ielts-workbench-${todayStr()}.json`;
}

export function validateImport(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: '文件不是有效的 JSON' };
  }
  if (!obj || obj.app !== APP_TAG) {
    return { ok: false, error: '这不是雅思备考工坊导出的备份文件' };
  }
  if (!obj.data || typeof obj.data !== 'object') {
    return { ok: false, error: '备份文件缺少数据内容' };
  }
  return { ok: true, payload: obj };
}

// 合并：会话与词汇按 id 去重合并；个人资料与目标保留本地
function mergeData(incoming) {
  const byId = (list) => new Map(list.map((x) => [x.id, x]));
  const mergedSessions = [...byId(incoming.sessions).values()];
  for (const s of state.sessions) if (!byId(incoming.sessions).has(s.id)) mergedSessions.push(s);
  const mergedVocab = [...byId(incoming.vocab).values()];
  for (const w of state.vocab) if (!byId(incoming.vocab).has(w.id)) mergedVocab.push(w);
  const mergedMaterials = [...byId(incoming.materials || []).values()];
  for (const m of state.materials) if (!byId(incoming.materials || []).has(m.id)) mergedMaterials.push(m);
  return {
    profile: state.profile,
    sessions: mergedSessions.sort((a, b) => (a.date < b.date ? 1 : -1)),
    vocab: mergedVocab,
    materials: mergedMaterials,
  };
}

export function applyImport(payload, mode) {
  const incoming = {
    profile: { ...defaultState().profile, ...(payload.data.profile || {}) },
    sessions: Array.isArray(payload.data.sessions) ? payload.data.sessions : [],
    vocab: Array.isArray(payload.data.vocab) ? payload.data.vocab : [],
    // 进度备份不含文件本体，导入的素材一律先标记为「文件未包含」，由 app 层检查本地 IDB 后自愈
    materials: Array.isArray(payload.data.materials)
      ? payload.data.materials.map((m) => ({ ...m, missing: true }))
      : [],
  };
  state = mode === 'merge' ? mergeData(incoming) : incoming;
  save();
  return mode === 'merge'
    ? `已合并 ${incoming.sessions.length} 条练习与 ${incoming.vocab.length} 个词汇`
    : '已用备份替换全部数据';
}

export function resetAll() {
  state = defaultState();
  save();
  try { localStorage.removeItem('ielts-atelier.seeded'); } catch (e) { /* noop */ }
}

// ---------- 统计 ----------
function sessionsOn(sessions, dateStr) {
  return sessions.filter((s) => s.date === dateStr);
}

export function streakDays() {
  if (!state.sessions.length) return 0;
  const dates = new Set(state.sessions.map((s) => s.date));
  let streak = 0;
  // 今天没学的话，从昨天开始算，避免今天还没学就断签
  let cursor = todayStr();
  if (!dates.has(cursor)) cursor = todayStr(-1);
  while (dates.has(cursor)) {
    streak++;
    cursor = todayStr(-1 * streak);
  }
  return streak;
}

export function totalMinutes() {
  return state.sessions.reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0);
}

export function todayMinutes() {
  return sessionsOn(state.sessions, todayStr()).reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0);
}

// 最近 n 天（含今天）每天学习分钟数
export function lastNDays(n = 7) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const ds = todayStr(-i);
    const min = sessionsOn(state.sessions, ds).reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0);
    out.push({ date: ds, minutes: min });
  }
  return out;
}

export function skillStats(skillId) {
  const list = state.sessions.filter((s) => s.skill === skillId);
  const bands = list.filter((s) => s.band != null).map((s) => Number(s.band));
  return {
    count: list.length,
    totalMin: list.reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0),
    latestBand: bands.length ? bands[bands.length - 1] : null,
    bestBand: bands.length ? Math.max(...bands) : null,
    bandHistory: bands, // 按时间顺序
    dates: list.filter((s) => s.band != null).map((s) => s.date),
  };
}

// 当前估算水平：四项各取最近一次 band，平均后四舍五入到 0.5
export function estimatedBand() {
  const bands = SKILL_IDS.map((id) => skillStats(id).latestBand).filter((b) => b != null);
  if (!bands.length) return null;
  const avg = bands.reduce((a, b) => a + b, 0) / bands.length;
  return Math.round(avg * 2) / 2;
}

// 每个技能的最近 band（用于标尺上的点）
export function latestBands() {
  const out = {};
  for (const id of SKILL_IDS) {
    const st = skillStats(id);
    if (st.latestBand != null) out[id] = st.latestBand;
  }
  return out;
}

export function daysToTest() {
  if (!state.profile.testDate) return null;
  const d = fromDateStr(state.profile.testDate);
  const diff = Math.round((d - fromDateStr(todayStr())) / 86400000);
  return diff;
}

export const SKILL_IDS = ['listening', 'reading', 'writing', 'speaking'];

export function sortedSessions() {
  return [...state.sessions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
