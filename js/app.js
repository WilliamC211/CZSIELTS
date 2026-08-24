// 雅思备考工坊 · 应用入口：路由、视图、对话框、交互
import * as store from './store.js';
import * as mat from './materials.js';
import {
  SKILLS, SKILL_TYPES, CATEGORIES, STARTER_VOCAB, BAND_OPTIONS, correctToBand,
} from './data.js';

const view = document.getElementById('view');
const dialogRoot = document.getElementById('dialogRoot');
const toastRoot = document.getElementById('toastRoot');
const importInput = document.getElementById('importInput');
const ONBOARD_KEY = 'ielts-workbench.onboarded';

/* ================= 小工具 ================= */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${name}"/></svg>`;
const skillById = (id) => SKILLS.find((s) => s.id === id);
const accentOf = (id) => SKILLS.find((s) => s.id === id)?.accent || 'ink';

function fmtDayCN(dateStr) {
  const d = store.fromDateStr(dateStr);
  const wd = '日一二三四五六'[d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日 · 周${wd}`;
}
function fmtMin(min) {
  min = Number(min) || 0;
  if (min >= 60) { const h = Math.floor(min / 60), m = min % 60; return m ? `${h} 小时 ${m} 分` : `${h} 小时`; }
  return `${min} 分钟`;
}
function bandText(b) { return b == null ? '—' : b.toFixed(1); }
function greeting() {
  const h = new Date().getHours();
  if (h < 5) return '夜深了';
  if (h < 9) return '早上好';
  if (h < 12) return '上午好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  if (h < 22) return '晚上好';
  return '夜深了';
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon('i-check')}<span>${esc(msg)}</span>`;
  toastRoot.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/* ================= 对话框 ================= */
function openDialog(html, { onClose } = {}) {
  const backdrop = document.createElement('div');
  backdrop.className = 'dialog-backdrop';
  backdrop.innerHTML = `<div class="dialog" role="dialog" aria-modal="true">${html}</div>`;
  dialogRoot.appendChild(backdrop);
  const dialog = backdrop.querySelector('.dialog');
  const close = () => { backdrop.remove(); onClose && onClose(); };
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
  dialog.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  const first = dialog.querySelector('input,select,textarea,button');
  if (first) setTimeout(() => first.focus(), 60);
  return { backdrop, dialog, close };
}

function confirmDialog(title, body, { danger = false, okText = '确认' } = {}) {
  return new Promise((resolve) => {
    const dlg = openDialog(`
      <div class="dialog-head">
        <div>
          <h2 class="dialog-title">${esc(title)}</h2>
          ${body ? `<p class="dialog-sub">${body}</p>` : ''}
        </div>
        <button class="icon-btn" data-close aria-label="关闭">${icon('i-close')}</button>
      </div>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-close>取消</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirmOk">${esc(okText)}</button>
      </div>`);
    dlg.dialog.querySelector('#confirmOk').addEventListener('click', () => { dlg.close(); resolve(true); });
    dlg.backdrop.addEventListener('click', (e) => { if (e.target === dlg.backdrop) resolve(false); });
  });
}

/* ================= 学习记录对话框 ================= */
function sessionDialog(preset = {}) {
  const editing = Boolean(preset.id);
  const s = preset;
  const skillId = s.skill || 'listening';
  const typeOptions = SKILL_TYPES[skillId].map((t) => `<option value="${t}" ${s.type === t ? 'selected' : ''}>${t}</option>`).join('');
  const bandOptions = BAND_OPTIONS.map((b) => `<option value="${b}" ${Number(s.band) === b ? 'selected' : ''}>${b.toFixed(1)}</option>`).join('');
  const scoreMode = s.correct ? 'correct' : (s.band != null ? 'band' : 'none');
  const dlg = openDialog(`
    <div class="dialog-head">
      <div>
        <h2 class="dialog-title">${editing ? '编辑学习记录' : '记录一次学习'}</h2>
        <p class="dialog-sub">${editing ? '修改后保存，统计会随之更新' : '约 30 秒，为你的进步留痕'}</p>
      </div>
      <button class="icon-btn" data-close aria-label="关闭">${icon('i-close')}</button>
    </div>
    <form id="sessionForm">
      <div class="form-row">
        <div class="field">
          <label for="sf-date">日期</label>
          <input class="input" id="sf-date" type="date" value="${esc(s.date || store.todayStr())}" required>
        </div>
        <div class="field">
          <label for="sf-skill">单项</label>
          <select class="select" id="sf-skill">
            ${SKILLS.map((k) => `<option value="${k.id}" ${k.id === skillId ? 'selected' : ''}>${k.name} · ${k.en}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label for="sf-type">练习类型</label>
          <select class="select" id="sf-type">${typeOptions}</select>
        </div>
        <div class="field">
          <label for="sf-duration">时长（分钟）</label>
          <input class="input" id="sf-duration" type="number" min="1" max="600" step="any" value="${esc(s.durationMin || 30)}" required>
        </div>
      </div>
      <div class="field">
        <label>成绩</label>
        <div style="display:flex;gap:18px;flex-wrap:wrap">
          <label class="check"><input type="radio" name="sf-score" value="none" ${scoreMode === 'none' ? 'checked' : ''}> 不记录</label>
          <label class="check"><input type="radio" name="sf-score" value="band" ${scoreMode === 'band' ? 'checked' : ''}> Band 分</label>
          <label class="check"><input type="radio" name="sf-score" value="correct" ${scoreMode === 'correct' ? 'checked' : ''}> 正确数（听力/阅读）</label>
        </div>
      </div>
      <div class="form-row" id="sf-bandWrap" style="${scoreMode === 'band' ? '' : 'display:none'}">
        <div class="field">
          <label for="sf-band">Band（0–9，可 0.5）</label>
          <select class="select" id="sf-band">${bandOptions}</select>
        </div>
      </div>
      <div class="form-row" id="sf-correctWrap" style="${scoreMode === 'correct' ? '' : 'display:none'}">
        <div class="field">
          <label for="sf-correct-n">正确数</label>
          <input class="input" id="sf-correct-n" type="number" min="0" max="40" value="${s.correct ? s.correct.n : ''}" placeholder="如 30">
        </div>
        <div class="field">
          <label for="sf-correct-t">总数</label>
          <input class="input" id="sf-correct-t" type="number" min="1" max="40" value="${s.correct ? s.correct.total : 40}" placeholder="40">
        </div>
      </div>
      <p class="dialog-sub" id="sf-correct-hint" style="margin:0 0 14px;display:none"></p>
      <div class="field">
        <label for="sf-note">备注（可写错题、收获、计划）</label>
        <textarea class="textarea" id="sf-note" placeholder="例如：Section 2 地图题错了 3 题，需练方位词…">${esc(s.note || '')}</textarea>
      </div>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-close>取消</button>
        <button class="btn btn-primary" type="submit">${editing ? '保存修改' : '记录'}</button>
      </div>
    </form>`);
  const form = dlg.dialog.querySelector('#sessionForm');
  const skillSel = dlg.dialog.querySelector('#sf-skill');
  const typeSel = dlg.dialog.querySelector('#sf-type');
  const bandWrap = dlg.dialog.querySelector('#sf-bandWrap');
  const correctWrap = dlg.dialog.querySelector('#sf-correctWrap');
  const hint = dlg.dialog.querySelector('#sf-correct-hint');
  const refreshScoreUI = () => {
    const mode = form.querySelector('input[name="sf-score"]:checked').value;
    bandWrap.style.display = mode === 'band' ? '' : 'none';
    correctWrap.style.display = mode === 'correct' ? '' : 'none';
    if (mode === 'correct') {
      const n = Number(dlg.dialog.querySelector('#sf-correct-n').value);
      const t = Number(dlg.dialog.querySelector('#sf-correct-t').value);
      const est = correctToBand(n, t);
      hint.style.display = 'block';
      hint.textContent = est != null ? `约等于 Band ${est.toFixed(1)}（参考换算，以官方评分标准为准）` : '输入正确数与总数后自动估算 Band';
    } else {
      hint.style.display = 'none';
    }
  };
  form.querySelectorAll('input[name="sf-score"]').forEach((el) => el.addEventListener('change', refreshScoreUI));
  form.querySelectorAll('#sf-correct-n, #sf-correct-t').forEach((el) => el.addEventListener('input', refreshScoreUI));
  skillSel.addEventListener('change', () => {
    typeSel.innerHTML = SKILL_TYPES[skillSel.value].map((t) => `<option>${t}</option>`).join('');
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const mode = form.querySelector('input[name="sf-score"]:checked').value;
    const data = {
      date: dlg.dialog.querySelector('#sf-date').value || store.todayStr(),
      skill: skillSel.value,
      type: typeSel.value,
      durationMin: Math.max(1, Number(dlg.dialog.querySelector('#sf-duration').value) || 1),
      note: dlg.dialog.querySelector('#sf-note').value.trim(),
      band: null,
      correct: null,
    };
    if (mode === 'band') data.band = Number(dlg.dialog.querySelector('#sf-band').value);
    if (mode === 'correct') {
      const n = Number(dlg.dialog.querySelector('#sf-correct-n').value);
      const t = Number(dlg.dialog.querySelector('#sf-correct-t').value);
      if (!Number.isFinite(n) || n < 0 || !Number.isFinite(t) || t < 1) { toast('请填写有效的正确数与总数'); return; }
      data.correct = { n, total: t };
      data.band = correctToBand(n, t);
    }
    if (editing) store.updateSession(s.id, data); else store.addSession(data);
    dlg.close();
    toast(editing ? '已保存修改' : '已记录，继续保持！');
    render();
  });
}

/* ================= 导入对话框 ================= */
function importDialog(text) {
  const v = store.validateImport(text);
  if (!v.ok) { toast(v.error); return; }
  const payload = v.payload;
  const nS = payload.data.sessions?.length || 0;
  const nV = payload.data.vocab?.length || 0;
  const dlg = openDialog(`
    <div class="dialog-head">
      <div>
        <h2 class="dialog-title">导入备份</h2>
        <p class="dialog-sub">备份时间：${esc(payload.savedAt ? payload.savedAt.replace('T', ' ').slice(0, 16) : '未知')} · 含 ${nS} 条学习记录、${nV} 个词汇</p>
      </div>
      <button class="icon-btn" data-close aria-label="关闭">${icon('i-close')}</button>
    </div>
    <p style="font-size:14px;color:var(--ink-soft);margin-bottom:16px">选择导入方式：</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px">
      <label class="check"><input type="radio" name="imp-mode" value="replace" checked> 替换 — 用备份覆盖当前全部数据</label>
      <label class="check"><input type="radio" name="imp-mode" value="merge"> 合并 — 保留本地数据，按条目去重合并</label>
    </div>
    <div class="dialog-actions">
      <button class="btn btn-ghost" data-close>取消</button>
      <button class="btn btn-primary" id="impOk">开始导入</button>
    </div>`);
  dlg.dialog.querySelector('#impOk').addEventListener('click', () => {
    const mode = dlg.dialog.querySelector('input[name="imp-mode"]:checked').value;
    const msg = store.applyImport(payload, mode);
    dlg.close();
    toast(msg);
    render();
    // 若本地 IndexedDB 已存在对应文件，把「文件未包含」标记自愈为可用
    (async () => {
      let healed = 0;
      for (const m of store.getState().materials) {
        if (m.missing) {
          const rec = await mat.getFile(m.id);
          if (rec && rec.blob) { store.updateMaterial(m.id, { missing: false }); healed++; }
        }
      }
      if (healed) toast(`已恢复 ${healed} 份本地已有的素材`);
    })();
  });
}

/* ================= 视图：仪表盘 ================= */
function bandRuler() {
  const latest = store.latestBands();
  const current = store.estimatedBand();
  const target = store.getProfile().targetBand;
  const W = 900, H = 96, pad = 22;
  const x = (b) => pad + (Math.max(0, Math.min(9, b)) / 9) * (W - pad * 2);
  let ticks = '';
  for (let i = 0; i <= 9; i++) {
    const major = i % 1 === 0;
    ticks += `<line class="ruler-tick${major ? '-major' : ''}" x1="${x(i)}" y1="${major ? 44 : 50}" x2="${x(i)}" y2="58"/>`;
    ticks += `<text class="ruler-label" x="${x(i)}" y="74">${i}</text>`;
  }
  let marks = '';
  if (current != null) {
    marks += `<line class="ruler-current" x1="${x(current)}" y1="16" x2="${x(current)}" y2="58"/>`;
    marks += `<text class="ruler-label" x="${x(current)}" y="14" style="fill:var(--amber-deep);font-weight:700">当前 ${current.toFixed(1)}</text>`;
  }
  if (target != null) {
    marks += `<line class="ruler-target" x1="${x(target)}" y1="16" x2="${x(target)}" y2="58"/>`;
    marks += `<text class="ruler-label" x="${x(target)}" y="30" style="fill:var(--a-speaking);font-weight:700">目标 ${target.toFixed(1)}</text>`;
  }
  let dots = '';
  for (const id of Object.keys(latest)) {
    const b = latest[id];
    const k = skillById(id);
    dots += `<circle cx="${x(b)}" cy="40" r="5" fill="var(--a-${k.accent})" stroke="var(--panel)" stroke-width="2"><title>${k.name} · Band ${b.toFixed(1)}</title></circle>`;
  }
  return `
    <section class="section">
      <div class="section-head">
        <h2 class="section-title">分数标尺</h2>
        <span class="section-sub">当前估算 → 目标</span>
      </div>
      <div class="panel band-panel" style="margin-top:0">
        <div class="band-top">
          <span class="band-readout">
            当前 <b>${bandText(current)}</b> <span class="dim">/</span> 目标 <b>${bandText(target)}</b>
          </span>
          <span class="band-readout dim">${SKILLS.map((k) => `${k.name} ${bandText(latest[k.id])}`).join(' · ')}</span>
        </div>
        <div class="band-ruler">
          <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="从 Band 0 到 9 的分数标尺，标记当前水平与目标分数">
            <rect x="${pad}" y="44" width="${W - pad * 2}" height="14" rx="7" class="ruler-fill" style="fill:var(--paper-3)"/>
            <rect x="${pad}" y="44" width="${current != null ? x(current) - pad : 0}" height="14" rx="7" class="ruler-fill" style="fill:color-mix(in oklch, var(--amber) 30%, transparent)"/>
            ${ticks}${marks}${dots}
          </svg>
        </div>
        <div class="band-legend">
          <span class="lg"><span class="swatch current"></span> 当前估算水平</span>
          <span class="lg"><span class="swatch target"></span> 目标分数</span>
          <span class="lg"><span class="swatch" style="background:var(--a-listening);border-radius:50%"></span> 各单项最近成绩</span>
        </div>
      </div>
    </section>`;
}

function sevenDayChart() {
  const days = store.lastNDays(7);
  const max = Math.max(1, ...days.map((d) => d.minutes));
  const wd = ['日', '一', '二', '三', '四', '五', '六'];
  const bars = days.map((d, i) => {
    const isToday = i === days.length - 1;
    const dt = store.fromDateStr(d.date);
    const pct = Math.max(2, (d.minutes / max) * 100);
    return `
      <div class="bar-col" title="${fmtDayCN(d.date)} · ${d.minutes} 分钟">
        <div class="bar ${isToday ? 'today' : ''}" style="height:${pct}%">
          <span class="bar-val">${d.minutes ? d.minutes + '′' : ''}</span>
        </div>
        <span class="bar-label ${isToday ? 'today' : ''}">${isToday ? '今' : wd[dt.getDay()]}</span>
      </div>`;
  }).join('');
  return `
    <div class="panel">
      <h3 class="panel-title">近 7 日投入</h3>
      <div class="bars">${bars}</div>
    </div>`;
}

function todayGoal() {
  const p = store.getProfile();
  const done = store.todayMinutes();
  const goal = p.dailyMinutes || 60;
  const pct = Math.min(100, Math.round((done / goal) * 100));
  const rest = Math.max(0, goal - done);
  return `
    <div class="panel">
      <h3 class="panel-title">今日目标</h3>
      <div class="goal-block">
        <div class="goal-progress">
          <span class="g-num">${done}<small> / ${goal} 分钟</small></span>
          <div class="goal-track"><div class="goal-fill" id="goalFill" data-pct="${pct}"></div></div>
        </div>
        <p class="goal-copy">${done >= goal ? '目标达成，<b>做得漂亮</b>！' : `还差 <b>${rest} 分钟</b> 完成今日目标`}</p>
        <div class="goal-actions">
          <button class="btn btn-primary" data-action="open-session">${icon('i-plus')} 记录</button>
          <button class="btn btn-ghost" data-action="go-log">查看日志</button>
        </div>
      </div>
    </div>`;
}

function skillsStrip() {
  const rows = SKILLS.map((k) => {
    const st = store.skillStats(k.id);
    return `
      <a class="skill-row" href="#/skill/${k.id}">
        <span class="s-icon" data-accent="${k.accent}">${icon(k.icon)}</span>
        <span class="s-name">${k.name}<small>${k.en}</small></span>
        <span class="s-stat">最新 <b>${bandText(st.latestBand)}</b><br>${st.count} 次 · ${st.totalMin} 分钟</span>
        <span class="s-go">${icon('i-arrow-right')}</span>
      </a>`;
  }).join('');
  return `
    <section class="section">
      <div class="section-head">
        <h2 class="section-title">四个单项</h2>
        <span class="section-sub">点击进入详情与策略</span>
      </div>
      <div class="skill-rows">${rows}</div>
    </section>`;
}

function recentTimeline() {
  const list = store.sortedSessions().slice(0, 6);
  if (!list.length) {
    return `
      <section class="section">
        <div class="section-head"><h2 class="section-title">最近动态</h2></div>
        <div class="empty">
          ${icon('i-journal', 'empty-icon')}
          <h3>还没有学习记录</h3>
          <p>点右上角「记录学习」，为今天留下第一条记录吧。</p>
          <button class="btn btn-primary" data-action="open-session">${icon('i-plus')} 记录学习</button>
        </div>
      </section>`;
  }
  const items = list.map(sessionItemHTML).join('');
  return `
    <section class="section">
      <div class="section-head">
        <h2 class="section-title">最近动态</h2>
        <a class="section-sub" href="#/log" style="margin-left:auto">全部日志 →</a>
      </div>
      <div class="timeline">${items}</div>
    </section>`;
}

function sessionItemHTML(s) {
  const k = skillById(s.skill);
  return `
    <div class="tl-item">
      <span class="tl-dot" style="--dot:var(--a-${k.accent})"></span>
      <div class="tl-head">
        <span class="tl-title">${esc(s.type)} · ${k.name}</span>
        ${s.band != null ? `<span class="band-chip" style="background:var(--paper-3);color:var(--ink)">Band ${s.band.toFixed(1)}</span>` : ''}
        <div class="tl-actions">
          <button class="icon-btn" data-action="edit-session" data-id="${s.id}" aria-label="编辑">${icon('i-edit')}</button>
          <button class="icon-btn" data-action="delete-session" data-id="${s.id}" aria-label="删除">${icon('i-trash')}</button>
        </div>
      </div>
      <div class="tl-meta"><span>${fmtDayCN(s.date)}</span><span>${fmtMin(s.durationMin)}</span>${s.correct ? `<span>${s.correct.n}/${s.correct.total} 题</span>` : ''}</div>
      ${s.note ? `<p class="tl-note">${esc(s.note)}</p>` : ''}
    </div>`;
}

function dashboard() {
  const p = store.getProfile();
  const name = p.name || '同学';
  const days = store.daysToTest();
  const streak = store.streakDays();
  const testLine = days == null ? '' : (days > 0 ? `距考试还有 <b>${days} 天</b>` : (days === 0 ? '<b>今天就是考试日</b>' : `考试已过 <b>${-days} 天</b>`));
  return `
    <div class="dash-greet">
      <div>
        <h1>${greeting()}，<span class="accent">${esc(name)}</span></h1>
        <p class="greet-line">${[testLine, `目标 Band <b>${p.targetBand.toFixed(1)}</b>`].filter(Boolean).join(' · ')}</p>
      </div>
      <div class="streak-badge">${icon('i-flame')} 连续学习 <b>${streak}</b> 天</div>
    </div>
    ${bandRuler()}
    <div class="dash-grid">
      ${sevenDayChart()}
      ${todayGoal()}
    </div>
    ${skillsStrip()}
    ${recentTimeline()}`;
}

/* ================= 视图：练习场 ================= */
function skillsOverview() {
  const cards = SKILLS.map((k) => {
    const st = store.skillStats(k.id);
    return `
      <a class="skill-card" href="#/skill/${k.id}" style="--card-accent:var(--a-${k.accent})">
        <span class="s-icon">${icon(k.icon)}</span>
        <h3>${k.name}</h3>
        <p class="s-en">${k.en}</p>
        <div class="s-fig"><b>${bandText(st.latestBand)}</b><span>最新 Band</span></div>
        <p class="s-sub">${k.desc}</p>
      </a>`;
  }).join('');
  return `
    <div class="section" style="margin-top:0">
      <div class="section-head">
        <h2 class="section-title">选择单项开始练习</h2>
        <span class="section-sub">每项都有专属策略与记录</span>
      </div>
      <div class="skill-cards">${cards}</div>
    </div>
    <section class="section">
      <div class="section-head"><h2 class="section-title">四项均衡提醒</h2></div>
      <div class="panel">
        <p style="font-size:14px;color:var(--ink-soft);line-height:1.7">雅思总分是四项的平均分。别只练强项：把每周时间大致均分给听说读写，弱项每周至少 <b style="color:var(--ink)">3 次</b>专项训练。每次练完点右上角「记录学习」，让标尺如实反映你的水平。</p>
      </div>
    </section>`;
}

/* ================= 视图：单项详情 ================= */
function histChart(skillId) {
  const st = store.skillStats(skillId);
  const k = skillById(skillId);
  if (st.bandHistory.length < 2) {
    return `<div class="empty" style="padding:26px">
      ${icon('i-spark', 'empty-icon')}
      <h3>趋势待解锁</h3>
      <p>再记录 ${2 - st.bandHistory.length} 次带成绩的练习，这里会出现你的 Band 走势。</p>
    </div>`;
  }
  const W = 720, H = 190, padL = 34, padR = 16, padT = 18, padB = 26;
  const y = (b) => padT + (1 - (b - 1) / 8) * (H - padT - padB);
  const x = (i) => padL + (i / (st.bandHistory.length - 1)) * (W - padL - padR);
  let grid = '';
  for (const g of [2, 4, 6, 8]) {
    grid += `<line class="grid-line" x1="${padL}" y1="${y(g)}" x2="${W - padR}" y2="${y(g)}"/><text class="axis-label" x="${padL - 6}" y="${y(g) + 4}" text-anchor="end">${g}</text>`;
  }
  const pts = st.bandHistory.map((b, i) => `${x(i).toFixed(1)},${y(b).toFixed(1)}`);
  const dots = st.bandHistory.map((b, i) => `<circle class="hist-dot" cx="${x(i).toFixed(1)}" cy="${y(b).toFixed(1)}" r="4"><title>${fmtDayCN(st.dates[i])} · Band ${b.toFixed(1)}</title></circle>`).join('');
  const first = st.dates[0], last = st.dates[st.dates.length - 1];
  return `
    <svg class="hist-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Band 走势图">
      ${grid}
      <polyline class="hist-line" style="--chart:var(--a-${k.accent})" points="${pts.join(' ')}"/>
      ${dots}
      <text class="axis-label" x="${padL}" y="${H - 6}" text-anchor="start">${first}</text>
      <text class="axis-label" x="${W - padR}" y="${H - 6}" text-anchor="end">${last}</text>
    </svg>`;
}

function skillDetail(id) {
  const k = skillById(id);
  if (!k) return dashboard();
  const st = store.skillStats(id);
  const recent = store.sortedSessions().filter((s) => s.skill === id).slice(0, 8);
  const strategy = k.strategies.map((t, i) => `
    <div class="strategy-item">
      <span class="st-num">${String(i + 1).padStart(2, '0')}</span>
      <div><h4>${t.title}</h4><p>${t.body}</p></div>
    </div>`).join('');
  const logItems = recent.length ? `<div class="timeline">${recent.map(sessionItemHTML).join('')}</div>`
    : `<div class="empty" style="padding:24px">${icon('i-journal', 'empty-icon')}<h3>还没有练习记录</h3><p>从今天开始为${k.name}留痕吧。</p></div>`;
  return `
    <div class="skill-head">
      <span class="s-icon" style="background:var(--a-${k.accent})">${icon(k.icon)}</span>
      <div>
        <h1>${k.name}</h1>
        <p class="s-en">${k.en}</p>
      </div>
      <div class="s-actions">
        <button class="btn btn-ghost" data-action="go-skills">${icon('i-chevron')} 全部</button>
        <button class="btn btn-primary" data-action="open-session" data-skill="${id}">${icon('i-plus')} 记录练习</button>
      </div>
    </div>
    <div class="ledger">
      <div class="ledger-cell"><div class="l-label">最新 BAND</div><div class="l-value">${bandText(st.latestBand)}</div><div class="l-sub">最近一次成绩</div></div>
      <div class="ledger-cell"><div class="l-label">最高 BAND</div><div class="l-value">${bandText(st.bestBand)}</div><div class="l-sub">历史最佳</div></div>
      <div class="ledger-cell"><div class="l-label">练习次数</div><div class="l-value">${st.count}</div><div class="l-sub">累计</div></div>
      <div class="ledger-cell"><div class="l-label">总时长</div><div class="l-value" style="font-size:20px">${fmtMin(st.totalMin)}</div><div class="l-sub">投入</div></div>
    </div>
    <section class="section">
      <div class="section-head"><h2 class="section-title">Band 走势</h2><span class="section-sub">带成绩的练习</span></div>
      ${histChart(id)}
    </section>
    <section class="section">
      <div class="section-head"><h2 class="section-title">备考策略</h2><span class="section-sub">来自官方备考建议</span></div>
      <div class="strategy">${strategy}</div>
    </section>
    <section class="section">
      <div class="section-head"><h2 class="section-title">练习记录</h2><span class="section-sub">最近 ${recent.length} 条</span></div>
      ${logItems}
    </section>`;
}

/* ================= 视图：词汇本 ================= */
function vocabView() {
  const all = store.getState().vocab;
  const filter = vocabFilter;
  const learned = all.filter((w) => w.learned).length;
  const list = all
    .filter((w) => !filter.search || (w.word + w.meaning + w.example).toLowerCase().includes(filter.search.toLowerCase()))
    .filter((w) => filter.cat === 'all' || w.category === filter.cat)
    .filter((w) => !filter.unlearnedOnly || !w.learned);
  const cats = CATEGORIES.map((c) => `<button class="chip-filter ${filter.cat === c.id ? 'active' : ''}" data-action="filter-cat" data-cat="${c.id}">${c.name}</button>`).join('');
  const words = list.length ? list.map(wordItemHTML).join('') : `<div class="empty" style="border:0">${icon('i-bookmark', 'empty-icon')}<h3>没有匹配的词汇</h3><p>换一个筛选条件，或添加新词。</p></div>`;
  return `
    <div class="section" style="margin-top:0">
      <div class="section-head">
        <h2 class="section-title">词汇本</h2>
        <span class="section-sub">${all.length} 词 · 已掌握 ${learned}</span>
      </div>
      <div class="vocab-stats">
        <div class="v-stat"><b>${all.length}</b><span>总词数</span></div>
        <div class="v-stat"><b>${learned}</b><span>已掌握</span></div>
        <div class="v-stat"><b>${all.length - learned}</b><span>待复习</span></div>
      </div>
      <form class="vocab-add" id="vocabAddForm">
        <div class="field"><label>单词</label><input class="input" id="vw-word" placeholder="如 paraphrase" required></div>
        <div class="field"><label>释义</label><input class="input" id="vw-meaning" placeholder="v. 改写，释义" required></div>
        <div class="field"><label>例句</label><input class="input" id="vw-example" placeholder="The answer paraphrases the question."></div>
        <div class="field"><label>分类</label>
          <select class="select" id="vw-cat">${CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
        </div>
        <div class="field" style="padding-top:22px"><button class="btn btn-primary btn-block" type="submit">${icon('i-plus')} 添加</button></div>
      </form>
      <div class="vocab-tools">
        <div class="search">${icon('i-search')}<input class="input" id="vw-search" placeholder="搜索单词 / 释义" value="${esc(filter.search)}"></div>
        <label class="check"><input type="checkbox" id="vw-unlearned" ${filter.unlearnedOnly ? 'checked' : ''}> 只看未掌握</label>
        <button class="btn btn-ghost" data-action="quiz-open">${icon('i-eye')} 抽查复习</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        <button class="chip-filter ${filter.cat === 'all' ? 'active' : ''}" data-action="filter-cat" data-cat="all">全部</button>
        ${cats}
      </div>
      <div class="word-list">${words}</div>
    </div>`;
}

function wordItemHTML(w) {
  const catName = CATEGORIES.find((c) => c.id === w.category)?.name || '通用';
  return `
    <div class="word-item ${w.learned ? 'learned' : ''}">
      <div>
        <div class="word-main">
          <span class="w-word">${esc(w.word)}</span>
          <span class="chip" data-accent="${w.category === 'general' ? 'ink' : w.category}">${catName}</span>
          ${w.learned ? '<span class="chip" data-accent="amber">已掌握</span>' : ''}
        </div>
        <p class="w-meaning">${esc(w.meaning)}</p>
        ${w.example ? `<p class="w-example">${esc(w.example)}</p>` : ''}
      </div>
      <div class="word-actions">
        <button class="icon-btn" data-action="toggle-word" data-id="${w.id}" title="${w.learned ? '标记为未掌握' : '标记为已掌握'}" aria-label="掌握状态">${icon(w.learned ? 'i-close' : 'i-check')}</button>
        <button class="icon-btn" data-action="delete-word" data-id="${w.id}" title="删除" aria-label="删除">${icon('i-trash')}</button>
      </div>
    </div>`;
}

/* ================= 视图：学习日志 ================= */
function logView() {
  const filter = logFilter;
  const all = store.sortedSessions()
    .filter((s) => filter.skill === 'all' || s.skill === filter.skill)
    .filter((s) => !filter.search || (s.type + s.note + s.skill).toLowerCase().includes(filter.search.toLowerCase()));
  const skillOpts = `<option value="all">全部单项</option>${SKILLS.map((k) => `<option value="${k.id}" ${filter.skill === k.id ? 'selected' : ''}>${k.name}</option>`).join('')}`;
  if (!all.length) {
    return `
      <div class="section" style="margin-top:0">
        <div class="section-head"><h2 class="section-title">学习日志</h2></div>
        <div class="log-filters">
          <div class="search">${icon('i-search')}<input class="input" id="lg-search" placeholder="搜索类型 / 备注"></div>
          <select class="select" id="lg-skill" style="width:150px">${skillOpts}</select>
        </div>
        <div class="empty">${icon('i-journal', 'empty-icon')}<h3>暂无记录</h3><p>每一次练习都值得被记住。</p><button class="btn btn-primary" data-action="open-session">${icon('i-plus')} 记录学习</button></div>
      </div>`;
  }
  const groups = [];
  for (const s of all) {
    if (!groups.length || groups[groups.length - 1].date !== s.date) groups.push({ date: s.date, items: [] });
    groups[groups.length - 1].items.push(s);
  }
  const html = groups.map((g) => {
    const mins = g.items.reduce((a, s) => a + s.durationMin, 0);
    return `
      <div class="log-date-group">
        <div class="log-date-head">
          <h3>${fmtDayCN(g.date)}</h3>
          <span class="log-date-total">${g.items.length} 次 · ${fmtMin(mins)}</span>
        </div>
        <div class="timeline">${g.items.map(sessionItemHTML).join('')}</div>
      </div>`;
  }).join('');
  return `
    <div class="section" style="margin-top:0">
      <div class="section-head"><h2 class="section-title">学习日志</h2><span class="section-sub">共 ${all.length} 条</span></div>
      <div class="log-filters">
        <div class="search">${icon('i-search')}<input class="input" id="lg-search" placeholder="搜索类型 / 备注" value="${esc(filter.search)}"></div>
        <select class="select" id="lg-skill" style="width:150px">${skillOpts}</select>
      </div>
      ${html}
    </div>`;
}

/* ================= 视图：设置 ================= */
function settingsView() {
  const p = store.getProfile();
  const v = store.getState().vocab;
  const bandOpts = BAND_OPTIONS.map((b) => `<option value="${b}" ${Number(p.targetBand) === b ? 'selected' : ''}>${b.toFixed(1)}</option>`).join('');
  return `
    <div class="settings-grid">
      <div class="panel">
        <h3 class="panel-title">个人与目标</h3>
        <div class="field"><label>称呼</label><input class="input" id="set-name" value="${esc(p.name)}" placeholder="如：小张"></div>
        <div class="form-row">
          <div class="field"><label>目标分数（Band）</label><select class="select" id="set-target">${bandOpts}</select></div>
          <div class="field"><label>考试日期</label><input class="input" id="set-testdate" type="date" value="${esc(p.testDate)}"></div>
        </div>
        <div class="field"><label>每日学习目标（分钟）</label><input class="input" id="set-minutes" type="number" min="10" max="480" step="any" value="${esc(p.dailyMinutes || 60)}"></div>
        <div class="dialog-actions" style="justify-content:flex-start">
          <button class="btn btn-primary" data-action="save-profile">${icon('i-check')} 保存</button>
        </div>
      </div>

      <div class="panel">
        <h3 class="panel-title">数据管理</h3>
        <div class="settings-section">
          <div class="data-row">
            <div class="dr-copy"><b>导出备份</b><p>下载全部进度为 JSON 文件</p></div>
            <div style="display:flex;gap:8px">
              <button class="btn btn-ghost btn-sm" data-action="copy-export">${icon('i-copy')} 复制</button>
              <button class="btn btn-primary btn-sm" data-action="export">${icon('i-download')} 下载</button>
            </div>
          </div>
          <div class="data-row">
            <div class="dr-copy"><b>导入备份</b><p>从 JSON 文件恢复或合并进度</p></div>
            <button class="btn btn-ghost btn-sm" data-action="import">${icon('i-upload')} 选择文件</button>
          </div>
          <div class="data-row">
            <div class="dr-copy"><b>导出素材包（含文件）</b><p>把素材库所有文件打包为 JSON（可能较大）</p></div>
            <button class="btn btn-ghost btn-sm" data-action="export-materials">${icon('i-download')} 导出</button>
          </div>
          <div class="data-row">
            <div class="dr-copy"><b>导入素材包</b><p>从素材包 JSON 恢复文件到本浏览器</p></div>
            <button class="btn btn-ghost btn-sm" data-action="import-materials">${icon('i-upload')} 选择文件</button>
          </div>
          ${v.length === 0 ? `
          <div class="data-row">
            <div class="dr-copy"><b>载入示例词汇</b><p>内置 10 个雅思高频词，方便体验</p></div>
            <button class="btn btn-ghost btn-sm" data-action="load-sample">${icon('i-spark')} 载入</button>
          </div>` : ''}
        </div>
        <div class="danger-zone" style="border:1px solid color-mix(in oklch, var(--a-speaking) 40%, var(--line));border-radius:var(--radius-sm);padding:12px 14px">
          <h3 style="color:var(--a-speaking);font-family:var(--font-display);font-size:15px;font-weight:600;margin-bottom:4px">危险区</h3>
          <div class="data-row" style="border:0;padding:8px 0 0">
            <div class="dr-copy"><b>清空全部数据</b><p>删除本浏览器中的所有学习记录与词汇</p></div>
            <button class="btn btn-danger btn-sm" data-action="reset">${icon('i-trash')} 清空</button>
          </div>
        </div>
        <p class="storage-note">数据仅保存在当前浏览器的 localStorage 中，不会上传到任何服务器。换设备或清浏览器前，请先「导出备份」，再到新设备「导入备份」。建议每周导出一次。</p>
      </div>
    </div>`;
}

/* ================= 素材库 ================= */
function materialKind(m) {
  const t = (m.type || '').toLowerCase();
  const n = (m.name || '').toLowerCase();
  if (mat.isAudioType(t, n)) return 'audio';
  if (mat.isImageType(t)) return 'image';
  if (t.includes('pdf') || n.endsWith('.pdf')) return 'pdf';
  if (mat.isTextType(t, n)) return 'text';
  return 'other';
}
function matIconName(kind) {
  return { audio: 'i-headphones', image: 'i-image', pdf: 'i-book', text: 'i-journal', other: 'i-file' }[kind] || 'i-file';
}
function fmtSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

function materialsView() {
  const skill = matViewState.skill;
  const tabs = SKILLS.map((s) => `<button class="chip-filter ${s.id === skill ? 'active' : ''}" data-action="mat-skill" data-skill="${s.id}">${s.name} ${s.en}</button>`).join('');
  const all = store.getState().materials;
  const col = (category, label, sub) => {
    const list = all.filter((m) => m.skill === skill && m.category === category);
    const items = list.length ? list.map(matItemHTML).join('') : `<div class="mat-empty">还没有${label}，上传第一份吧。</div>`;
    return `
      <div class="mat-col">
        <div class="mat-col-head"><h3>${label}</h3><span class="count">${list.length} 项</span></div>
        <div class="upload-zone" data-drop="${skill}-${category}">
          ${icon('i-upload')}
          <p class="uz-main">${sub}</p>
          <p class="uz-sub">支持音频 / 文本 / PDF / 图片 / 压缩包，可多选、可拖拽</p>
          <span class="btn btn-ghost btn-sm uz-btn">${icon('i-upload')} 选择文件</span>
          <input type="file" id="mat-input-${skill}-${category}" multiple hidden>
        </div>
        <div class="mat-list">${items}</div>
      </div>`;
  };
  return `
    <div class="section" style="margin-top:0">
      <div class="section-head">
        <h2 class="section-title">素材库</h2>
        <span class="section-sub">${skillById(skill).name} · 共 ${all.filter((m) => m.skill === skill).length} 项</span>
      </div>
      <div class="mat-tabs">${tabs}</div>
      <div class="mat-cols">
        ${col('practice', '练习材料', '上传题目 / 音频 / 文本')}
        ${col('answer', '答案', '上传答案 / 原文 / 解析')}
      </div>
      <div class="mat-hint">
        <b>存储说明：</b>素材文件只保存在<b>当前浏览器的 IndexedDB</b> 中，不会上传到任何服务器；大音频不占 localStorage 额度。
        换设备请用「设置 → 导出素材包（含文件）」打包带走；进度备份只含素材清单，不含文件本体。
      </div>
    </div>`;
}

function matItemHTML(m) {
  const kind = materialKind(m);
  const added = (m.addedAt || '').slice(0, 10);
  return `
    <div class="mat-item ${m.missing ? 'missing' : ''}">
      <span class="mat-icon" data-kind="${kind}">${icon(matIconName(kind))}</span>
      <div style="min-width:0">
        <div class="mat-name">${esc(m.name)}${m.missing ? ' <span class="chip" data-accent="amber">文件未包含</span>' : ''}</div>
        <div class="mat-meta"><span>${fmtSize(m.size)}</span><span>${added}</span>${m.source ? `<span class="src">${esc(m.source)}</span>` : ''}</div>
      </div>
      <div class="mat-actions">
        <button class="icon-btn" data-action="mat-view" data-id="${m.id}" title="查看/播放">${icon(kind === 'audio' ? 'i-headphones' : 'i-eye')}</button>
        <button class="icon-btn" data-action="mat-edit" data-id="${m.id}" title="编辑来源/备注">${icon('i-edit')}</button>
        <button class="icon-btn" data-action="mat-delete" data-id="${m.id}" title="删除">${icon('i-trash')}</button>
      </div>
    </div>`;
}

async function matUpload(skill, category, fileList) {
  const files = [...fileList];
  if (!files.length) return;
  let n = 0;
  for (const f of files) {
    const id = store.uid();
    try {
      await mat.putFile({ id, skill, category, name: f.name, type: f.type, size: f.size, blob: f });
      store.addMaterial({ id, skill, category, name: f.name, type: f.type, size: f.size, source: '', note: '' });
      n++;
    } catch (e) {
      console.warn('素材写入失败', e);
    }
  }
  toast(`已添加 ${n} 份素材`);
  render();
}

async function matViewDialog(m) {
  const rec = await mat.getFile(m.id);
  if (!rec || !rec.blob) { toast('文件不存在或未随备份导入'); return; }
  const url = URL.createObjectURL(rec.blob);
  const kind = materialKind(m);
  let preview = '';
  if (kind === 'audio') preview = `<audio class="audio-box" controls src="${url}"></audio>`;
  else if (kind === 'image') preview = `<img class="media-preview" src="${url}" alt="${esc(m.name)}">`;
  else if (kind === 'text') preview = `<div class="text-preview">${esc(await rec.blob.text())}</div>`;
  else if (kind === 'pdf') preview = `<p style="font-size:13px;color:var(--ink-soft);margin:10px 0">PDF 无法内嵌预览，请下载或在新标签打开。</p>`;
  else preview = `<p style="font-size:13px;color:var(--ink-soft);margin:10px 0">此类型无法预览，请下载查看。</p>`;
  openDialog(`
    <div class="dialog-head">
      <div>
        <h2 class="dialog-title">${esc(m.name)}</h2>
        <p class="dialog-sub">${m.category === 'practice' ? '练习材料' : '答案'} · ${fmtSize(m.size)}${m.source ? ' · ' + esc(m.source) : ''}</p>
      </div>
      <button class="icon-btn" data-close aria-label="关闭">${icon('i-close')}</button>
    </div>
    ${preview}
    ${m.note ? `<p style="font-size:13px;color:var(--ink-soft);margin-top:12px">备注：${esc(m.note)}</p>` : ''}
    <div class="dialog-actions">
      <a class="btn btn-ghost" href="${url}" download="${esc(m.name)}">${icon('i-download')} 下载</a>
      ${kind === 'pdf' ? `<a class="btn btn-ghost" href="${url}" target="_blank" rel="noopener">${icon('i-eye')} 新标签打开</a>` : ''}
      <button class="btn btn-primary" data-close>关闭</button>
    </div>`, { onClose: () => URL.revokeObjectURL(url) });
}

async function matDownload(m) {
  const rec = await mat.getFile(m.id);
  if (!rec || !rec.blob) { toast('文件不存在'); return; }
  const url = URL.createObjectURL(rec.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = m.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function editMaterialDialog(m) {
  const dlg = openDialog(`
    <div class="dialog-head">
      <div><h2 class="dialog-title">编辑素材信息</h2><p class="dialog-sub">${esc(m.name)}</p></div>
      <button class="icon-btn" data-close aria-label="关闭">${icon('i-close')}</button>
    </div>
    <form id="matEditForm">
      <div class="field"><label for="me-source">来源（如：剑17 Test 3 / 官网样题）</label><input class="input" id="me-source" value="${esc(m.source || '')}" placeholder="可选"></div>
      <div class="field"><label for="me-note">备注</label><textarea class="textarea" id="me-note" placeholder="可选">${esc(m.note || '')}</textarea></div>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-close>取消</button>
        <button class="btn btn-primary" type="submit">保存</button>
      </div>
    </form>`);
  dlg.dialog.querySelector('#matEditForm').addEventListener('submit', (e) => {
    e.preventDefault();
    store.updateMaterial(m.id, {
      source: dlg.dialog.querySelector('#me-source').value.trim(),
      note: dlg.dialog.querySelector('#me-note').value.trim(),
    });
    dlg.close();
    toast('已保存');
    render();
  });
}

async function exportMaterialsPackage() {
  const metas = store.getState().materials;
  if (!metas.length) { toast('素材库为空，无需导出'); return; }
  toast('正在打包素材，请稍候…');
  const files = [];
  for (const m of metas) {
    const rec = await mat.getFile(m.id);
    files.push({ ...m, dataUrl: rec && rec.blob ? await mat.blobToDataURL(rec.blob) : null });
  }
  const payload = { app: 'ielts-workbench', version: 1, kind: 'materials-package', savedAt: new Date().toISOString(), files };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ielts-materials-${store.todayStr()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('素材包已导出（含文件，可能较大）');
}

async function importMaterialsPackage(text) {
  let obj;
  try { obj = JSON.parse(text); } catch (e) { toast('文件不是有效的 JSON'); return; }
  if (!obj || obj.kind !== 'materials-package' || !Array.isArray(obj.files)) { toast('这不是素材包文件，请选择设置里导出的素材包'); return; }
  const n = obj.files.length;
  const dlg = openDialog(`
    <div class="dialog-head">
      <div><h2 class="dialog-title">导入素材包</h2><p class="dialog-sub">包含 ${n} 份素材${obj.savedAt ? ' · 导出于 ' + obj.savedAt.replace('T', ' ').slice(0, 16) : ''}</p></div>
      <button class="icon-btn" data-close aria-label="关闭">${icon('i-close')}</button>
    </div>
    <p style="font-size:14px;color:var(--ink-soft);margin-bottom:16px">按 id 合并：已存在的素材会被覆盖，其余追加；不影响学习记录与词汇。</p>
    <div class="dialog-actions">
      <button class="btn btn-ghost" data-close>取消</button>
      <button class="btn btn-primary" id="matImpOk">${icon('i-upload')} 导入</button>
    </div>`);
  dlg.dialog.querySelector('#matImpOk').addEventListener('click', async () => {
    dlg.close();
    toast('正在导入素材…');
    let added = 0, overwritten = 0;
    for (const f of obj.files) {
      const meta = {
        id: f.id, skill: f.skill, category: f.category, name: f.name, type: f.type, size: f.size,
        source: f.source || '', note: f.note || '', addedAt: f.addedAt || new Date().toISOString(),
      };
      const exists = store.getState().materials.some((x) => x.id === f.id);
      if (f.dataUrl) {
        await mat.putFile({ ...meta, blob: mat.dataURLToBlob(f.dataUrl) });
        if (exists) { store.updateMaterial(f.id, meta); overwritten++; }
        else { store.addMaterial(meta); added++; }
      } else {
        meta.missing = true;
        if (!exists) { store.addMaterial(meta); added++; }
      }
    }
    toast(`素材导入完成：新增 ${added}，覆盖 ${overwritten}`);
    render();
  });
}

/* ================= 首次引导 ================= */
function onboarding() {
  return `
    <div class="onboard">
      <div class="ob-mark">${icon('i-mark')}</div>
      <h1>你的雅思备考<br>工作台，开张了。</h1>
      <p class="ob-sub">把每一次练习记下来，让听说读写四把尺子如实生长。数据只存在你的浏览器里，随时可以导出带走。</p>
      <div class="ob-steps">
        <div class="ob-step"><span class="ob-num">01</span><div><b>设好目标</b><p>在设置里填目标分数与考试日期，仪表盘会给你倒计时。</p></div></div>
        <div class="ob-step"><span class="ob-num">02</span><div><b>记录每次练习</b><p>练完听力、阅读、写作或口语，点「记录学习」，30 秒留痕。</p></div></div>
        <div class="ob-step"><span class="ob-num">03</span><div><b>定期导出备份</b><p>换设备不怕丢，导出 JSON → 新设备导入，进度无缝迁移。</p></div></div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-primary" data-action="start-with-sample">${icon('i-spark')} 载入示例词汇并开始</button>
        <button class="btn btn-ghost" data-action="start-blank">直接开始</button>
      </div>
    </div>`;
}

/* ================= 抽查复习 ================= */
function quizDialog() {
  const pool = store.getState().vocab.filter((w) => !w.learned);
  const all = store.getState().vocab;
  const source = pool.length ? pool : all;
  if (!source.length) {
    openDialog(`
      <div class="dialog-head"><div><h2 class="dialog-title">抽查复习</h2><p class="dialog-sub">词汇本是空的，先添加几个词吧。</p></div><button class="icon-btn" data-close>${icon('i-close')}</button></div>
      <div class="dialog-actions"><button class="btn btn-primary" data-close>知道了</button></div>`);
    return;
  }
  let idx = 0, order = shuffle(source.map((w) => w.id));
  const dlg = openDialog(`
    <div class="dialog-head">
      <div><h2 class="dialog-title">抽查复习</h2><p class="dialog-sub" id="qz-count"></p></div>
      <button class="icon-btn" data-close aria-label="关闭">${icon('i-close')}</button>
    </div>
    <div style="text-align:center;padding:8px 0 4px">
      <div id="qz-card">
        <span class="chip" data-accent="amber" id="qz-cat"></span>
        <h3 style="font-family:var(--font-display);font-weight:600;font-size:34px;margin:14px 0 6px" id="qz-word"></h3>
        <div id="qz-meaning" style="display:none;margin-top:14px">
          <p style="font-size:15.5px" id="qz-mean-text"></p>
          <p style="font-size:13.5px;color:var(--ink-soft);font-style:italic;margin-top:8px" id="qz-example"></p>
        </div>
      </div>
    </div>
    <div class="dialog-actions" style="justify-content:center;margin-top:18px">
      <button class="btn btn-ghost" id="qz-reveal">${icon('i-eye')} 显示释义</button>
      <button class="btn btn-primary" id="qz-next" style="display:none">${icon('i-arrow-right')} 下一个</button>
      <button class="btn btn-accent" id="qz-known" style="display:none">${icon('i-check')} 已掌握</button>
    </div>`);
  const wordEl = dlg.dialog.querySelector('#qz-word');
  const catEl = dlg.dialog.querySelector('#qz-cat');
  const meanWrap = dlg.dialog.querySelector('#qz-meaning');
  const meanText = dlg.dialog.querySelector('#qz-mean-text');
  const exampleEl = dlg.dialog.querySelector('#qz-example');
  const countEl = dlg.dialog.querySelector('#qz-count');
  const revealBtn = dlg.dialog.querySelector('#qz-reveal');
  const nextBtn = dlg.dialog.querySelector('#qz-next');
  const knownBtn = dlg.dialog.querySelector('#qz-known');
  function show() {
    const w = source.find((x) => x.id === order[idx]);
    countEl.textContent = `第 ${idx + 1} / ${source.length} 词`;
    wordEl.textContent = w.word;
    catEl.textContent = CATEGORIES.find((c) => c.id === w.category)?.name || '通用';
    meanWrap.style.display = 'none';
    revealBtn.style.display = '';
    nextBtn.style.display = 'none';
    knownBtn.style.display = 'none';
    meanText.textContent = w.meaning;
    exampleEl.textContent = w.example ? `例：${w.example}` : '';
    dlg.dialog._current = w;
  }
  revealBtn.addEventListener('click', () => {
    meanWrap.style.display = 'block';
    revealBtn.style.display = 'none';
    if (dlg.dialog._current.learned) { nextBtn.style.display = ''; }
    else { knownBtn.style.display = ''; nextBtn.style.display = ''; }
  });
  knownBtn.addEventListener('click', () => {
    store.updateWord(dlg.dialog._current.id, { learned: true });
    idx++;
    if (idx >= source.length) { dlg.close(); toast('本轮复习完成！'); render(); return; }
    show();
  });
  nextBtn.addEventListener('click', () => {
    idx++;
    if (idx >= source.length) { dlg.close(); toast('本轮复习完成！'); render(); return; }
    show();
  });
  show();
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ================= 路由 ================= */
let vocabFilter = { search: '', cat: 'all', unlearnedOnly: false };
let logFilter = { search: '', skill: 'all' };
let matViewState = { skill: 'listening' };

const ROUTES = [
  { match: /^$/, name: 'dashboard', title: '仪表盘' },
  { match: /^skills$/, name: 'skills', title: '练习场' },
  { match: /^skill\/(.+)$/, name: 'skill', title: '' },
  { match: /^materials$/, name: 'materials', title: '素材库' },
  { match: /^vocab$/, name: 'vocab', title: '词汇本' },
  { match: /^log$/, name: 'log', title: '学习日志' },
  { match: /^settings$/, name: 'settings', title: '设置' },
];

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  for (const r of ROUTES) {
    const m = raw.match(r.match);
    if (m) return { name: r.name, title: r.title, param: m[1] };
  }
  return { name: 'dashboard', title: '仪表盘', param: null };
}

function render() {
  const route = parseRoute();
  document.querySelectorAll('.nav-item, .tab-item').forEach((el) => {
    const active = (route.name === 'dashboard' && el.dataset.route === 'dashboard') ||
      (route.name === 'skill' && el.dataset.route === 'skills') ||
      (route.name === el.dataset.route);
    el.classList.toggle('active', active);
  });
  let html = '';
  if (!localStorage.getItem(ONBOARD_KEY)) {
    html = onboarding();
  } else {
    const route = parseRoute();
    if (route.name === 'dashboard') html = dashboard();
    else if (route.name === 'skills') html = skillsOverview();
    else if (route.name === 'materials') html = materialsView();
    else if (route.name === 'skill') html = skillDetail(route.param);
    else if (route.name === 'vocab') html = vocabView();
    else if (route.name === 'log') html = logView();
    else if (route.name === 'settings') html = settingsView();
  }
  document.getElementById('topbarTitle').textContent = parseRoute().name === 'skill' ? (skillById(parseRoute().param)?.name || '练习') : parseRoute().title;
  document.getElementById('topbarDate').textContent = `${new Date().getMonth() + 1}月${new Date().getDate()}日 · ${['日', '一', '二', '三', '四', '五', '六'][new Date().getDay()]}`;
  document.getElementById('sidebarStreakNum').textContent = store.streakDays();
  view.innerHTML = html;
  view.scrollTop = 0;
  window.scrollTo(0, 0);
  bindViewEvents();
  updateSidebar();
}

/* ================= 事件 ================= */
function updateSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  const scrim = document.querySelector('.sidebar-scrim');
  if (scrim) scrim.remove();
}

function bindViewEvents() {
  // 表单
  const vocabForm = document.getElementById('vocabAddForm');
  if (vocabForm) vocabForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const word = document.getElementById('vw-word').value.trim();
    const meaning = document.getElementById('vw-meaning').value.trim();
    const example = document.getElementById('vw-example').value.trim();
    const cat = document.getElementById('vw-cat').value;
    if (!word || !meaning) { toast('单词与释义不能为空'); return; }
    store.addWord({ word, meaning, example, category: cat });
    toast('已加入词汇本');
    render();
  });

  const searchEl = document.getElementById('vw-search');
  if (searchEl) searchEl.addEventListener('input', (e) => { vocabFilter.search = e.target.value; rerenderKeepFocus(e.target.id); });
  const unlearnedEl = document.getElementById('vw-unlearned');
  if (unlearnedEl) unlearnedEl.addEventListener('change', (e) => { vocabFilter.unlearnedOnly = e.target.checked; render(); });

  const lgSearch = document.getElementById('lg-search');
  if (lgSearch) lgSearch.addEventListener('input', (e) => { logFilter.search = e.target.value; rerenderKeepFocus(e.target.id); });
  const lgSkill = document.getElementById('lg-skill');
  if (lgSkill) lgSkill.addEventListener('change', (e) => { logFilter.skill = e.target.value; render(); });

  // 素材库：文件选择
  document.querySelectorAll('[id^="mat-input-"]').forEach((input) => {
    const [skill, category] = input.id.split('-').slice(2);
    input.addEventListener('change', () => { if (input.files.length) matUpload(skill, category, input.files); input.value = ''; });
  });
  // 今日目标进度条：挂载后从 0 生长到目标值（一次性作者时刻）
  const goalFill = document.getElementById('goalFill');
  if (goalFill) {
    const pct = (Number(goalFill.dataset.pct) || 0) / 100;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      goalFill.style.setProperty('--fill', String(pct));
    }));
  }

  // 素材库：拖拽上传
  document.querySelectorAll('.upload-zone[data-drop]').forEach((zone) => {
    const [skill, category] = zone.dataset.drop.split('-');
    zone.addEventListener('click', (e) => {
      if (e.target.closest('.icon-btn, a, button')) return;
      zone.querySelector('input[type="file"]').click();
    });
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag');
      if (e.dataTransfer.files.length) matUpload(skill, category, e.dataTransfer.files);
    });
  });
}

function rerenderKeepFocus(id) {
  const el = document.getElementById(id);
  const pos = el ? el.selectionStart : null;
  render();
  const next = document.getElementById(id);
  if (next && pos != null) { next.focus(); next.setSelectionRange(pos, pos); }
}

function onViewClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const { action } = el.dataset;
  if (action === 'open-session') {
    sessionDialog({ skill: el.dataset.skill || '' });
  } else if (action === 'go-log') {
    location.hash = '#/log';
  } else if (action === 'go-skills') {
    location.hash = '#/skills';
  } else if (action === 'edit-session') {
    const s = store.getState().sessions.find((x) => x.id === el.dataset.id);
    if (s) sessionDialog({ ...s });
  } else if (action === 'delete-session') {
    confirmDialog('删除这条记录？', '删除后无法恢复，统计会同步更新。', { danger: true, okText: '删除' }).then((ok) => {
      if (ok) { store.deleteSession(el.dataset.id); toast('已删除'); render(); }
    });
  } else if (action === 'toggle-word') {
    const w = store.getState().vocab.find((x) => x.id === el.dataset.id);
    if (w) { store.updateWord(w.id, { learned: !w.learned }); render(); }
  } else if (action === 'delete-word') {
    confirmDialog('删除这个词汇？', '将从词汇本中移除。', { danger: true, okText: '删除' }).then((ok) => {
      if (ok) { store.deleteWord(el.dataset.id); toast('已删除'); render(); }
    });
  } else if (action === 'filter-cat') {
    vocabFilter.cat = el.dataset.cat;
    render();
  } else if (action === 'quiz-open') {
    quizDialog();
  } else if (action === 'export') {
    exportBackup('download');
  } else if (action === 'copy-export') {
    exportBackup('copy');
  } else if (action === 'import') {
    importInput.click();
  } else if (action === 'load-sample') {
    for (const w of STARTER_VOCAB) store.addWord({ ...w });
    toast(`已载入 ${STARTER_VOCAB.length} 个示例词汇`);
    render();
  } else if (action === 'reset') {
    confirmDialog('清空全部数据？', '本浏览器中的所有学习记录与词汇将被永久删除。建议先导出备份。', { danger: true, okText: '清空' }).then((ok) => {
      if (ok) { store.resetAll(); mat.clearAllFiles().catch(() => {}); localStorage.removeItem(ONBOARD_KEY); vocabFilter = { search: '', cat: 'all', unlearnedOnly: false }; logFilter = { search: '', skill: 'all' }; matViewState = { skill: 'listening' }; toast('已清空'); render(); }
    });
  } else if (action === 'save-profile') {
    const name = document.getElementById('set-name').value.trim();
    const target = Number(document.getElementById('set-target').value);
    const testDate = document.getElementById('set-testdate').value;
    const minutes = Math.max(10, Number(document.getElementById('set-minutes').value) || 60);
    store.updateProfile({ name, targetBand: target, testDate, dailyMinutes: minutes });
    toast('已保存目标与个人设置');
    render();
  } else if (action === 'start-with-sample') {
    localStorage.setItem(ONBOARD_KEY, '1');
    for (const w of STARTER_VOCAB) store.addWord({ ...w });
    toast('欢迎！已载入示例词汇');
    render();
  } else if (action === 'start-blank') {
    localStorage.setItem(ONBOARD_KEY, '1');
    render();
  } else if (action === 'mat-skill') {
    matViewState.skill = el.dataset.skill;
    render();
  } else if (action === 'mat-view') {
    const m = store.getState().materials.find((x) => x.id === el.dataset.id);
    if (m) matViewDialog(m);
  } else if (action === 'mat-edit') {
    const m = store.getState().materials.find((x) => x.id === el.dataset.id);
    if (m) editMaterialDialog(m);
  } else if (action === 'mat-delete') {
    const m = store.getState().materials.find((x) => x.id === el.dataset.id);
    if (!m) return;
    confirmDialog('删除这份素材？', `「${m.name}」将从本浏览器中移除。`, { danger: true, okText: '删除' }).then((ok) => {
      if (ok) {
        mat.removeFile(m.id).catch(() => {});
        store.removeMaterialMeta(m.id);
        toast('已删除');
        render();
      }
    });
  } else if (action === 'export-materials') {
    exportMaterialsPackage();
  } else if (action === 'import-materials') {
    document.getElementById('materialsInput').click();
  }
}

function exportBackup(mode) {
  const text = store.exportJSON();
  const filename = store.exportFilename();
  if (mode === 'copy') {
    navigator.clipboard.writeText(text).then(() => toast('备份 JSON 已复制到剪贴板')).catch(() => toast('复制失败，请改用下载'));
    return;
  }
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('备份已下载');
}

/* ================= 初始化 ================= */
function init() {
  // 全局动作委托（视图内容每次渲染都会替换，监听器只绑一次）
  view.addEventListener('click', onViewClick);

  // 移动端侧边栏
  const sidebar = document.getElementById('sidebar');
  document.getElementById('mobileMenu').addEventListener('click', () => {
    const scrim = document.createElement('div');
    scrim.className = 'sidebar-scrim';
    scrim.addEventListener('click', () => { sidebar.classList.remove('open'); scrim.remove(); });
    document.body.appendChild(scrim);
    requestAnimationFrame(() => { sidebar.classList.add('open'); scrim.classList.add('open'); });
  });
  document.querySelectorAll('[data-nav]').forEach((a) => a.addEventListener('click', updateSidebar));

  // 导入
  importInput.addEventListener('change', () => {
    const file = importInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let obj = null;
      try { obj = JSON.parse(reader.result); } catch (e) { /* fall through */ }
      if (obj && obj.kind === 'materials-package') importMaterialsPackage(reader.result);
      else importDialog(reader.result);
    };
    reader.readAsText(file);
    importInput.value = '';
  });

  // 素材包导入
  document.getElementById('materialsInput').addEventListener('change', () => {
    const file = document.getElementById('materialsInput').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importMaterialsPackage(reader.result);
    reader.readAsText(file);
    document.getElementById('materialsInput').value = '';
  });

  // 快捷键
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { dialogRoot.querySelector('.dialog-backdrop')?.remove(); }
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); sessionDialog({}); }
  });

  // 侧边栏导出按钮
  document.getElementById('sidebarExport').addEventListener('click', () => exportBackup('download'));

  // 快速记录
  document.getElementById('quickLog').addEventListener('click', () => sessionDialog({}));

  window.addEventListener('hashchange', render);
  if (!location.hash) location.hash = '#/';
  render();
}

init();
