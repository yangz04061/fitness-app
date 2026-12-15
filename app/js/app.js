// app.js — 界面：今天 / 日历 / 计划 / 饮食 / 设置。所有数据只保存在本机。
import * as P from './plan.js';
import * as S from './store.js';
import * as MD from './media.js';

const main = document.getElementById('main');
const titleEl = document.getElementById('title');
let state = S.load();
let calCache = null;
let calMap = null;

const WD = ['一', '二', '三', '四', '五', '六', '日'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => P.fmtLocal(new Date());
const num = (v) => { const n = Number(v); return v === '' || !Number.isFinite(n) ? '' : n; };

function cal() {
  if (!calCache) {
    calCache = P.generateCalendar(state.settings.startDate, state.settings.mode);
    calMap = new Map(calCache.map((d) => [d.date, d]));
  }
  return calCache;
}
function dayOf(date) { cal(); return calMap.get(date) || null; }
function resetCal() { calCache = null; calMap = null; }
function persist() { if (!S.save(state)) toast('保存失败：手机存储空间不足或处于无痕模式'); }
function ensureLog(date) { return (state.logs[date] ??= {}); }

function cnDate(s, withWd = true) {
  const d = P.parseDate(s);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日${withWd ? ` 周${WD[P.weekdayOf(s)]}` : ''}`;
}
function fmtWeight(ex, w) {
  if (!w) return ex.bodyweight ? '自重' : '—';
  return `${ex.perHand ? '每只 ' : ''}${w} kg`;
}
// ---------------------------------------------------------------- 视频按钮
let clipReg = [];
/** 生成"▶ 视频"按钮；clips 可以是单个片段、数组或 null。 */
function vbtn(clips, label = '看视频', title = '', cls = '') {
  const arr = MD.list(clips).filter(Boolean);
  if (!arr.length) return '';
  const id = clipReg.push({ title: title || label, clips: arr }) - 1;
  return `<button type="button" class="vbtn ${cls}" data-action="video" data-vid="${id}" aria-label="播放视频：${esc(title || label)}">▶ ${esc(label)}</button>`;
}
/** 把一段要点文字拆成列表，便于扫读。 */
function cueList(text) {
  const parts = String(text || '').split(/[；。]/).map((s) => s.trim()).filter(Boolean);
  return `<ul class="cues">${parts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`;
}
/** 清单：每一项后面带对应视频按钮。 */
function mediaList(items, media, cls = 'steps') {
  return `<ol class="${cls}">${items.map((w, i) => `<li><span>${esc(w)}</span>${vbtn(media?.[i], '看', w, 'sm')}</li>`).join('')}</ol>`;
}
function painOf(l) {
  const v = [l?.shoulder, l?.shoulderNext].filter((x) => typeof x === 'number');
  return v.length ? Math.max(...v) : null;
}

// ================================================================ 路由
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'today';
  const [view, arg] = h.split('/');
  const tab = view === 'day' ? 'today' : view;
  document.querySelectorAll('.tabbar a').forEach((a) => a.setAttribute('aria-current', a.dataset.tab === (tab === 'library' ? 'plan' : tab) ? 'page' : 'false'));
  clipReg = [];
  try {
    if (view === 'day' && /^\d{4}-\d{2}-\d{2}$/.test(arg || '')) renderDay(arg);
    else if (view === 'calendar') renderCalendar(arg);
    else if (view === 'plan') renderPlan();
    else if (view === 'library') renderLibrary(arg);
    else if (view === 'diet') renderDiet();
    else if (view === 'settings') renderSettings();
    else renderDay(today());
  } catch (e) {
    console.error(e);
    main.innerHTML = `<section class="card error">出错了：${esc(e.message)}</section>`;
  }
}
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }

// ================================================================ 今天 / 某一天
function renderDay(date) {
  const days = cal();
  const first = days[0].date;
  const last = days[days.length - 1].date;
  const day = dayOf(date);
  const nav = `<nav class="daynav" aria-label="切换日期">
    <a href="#/day/${P.addDays(date, -1)}" aria-label="前一天">‹</a>
    <span>${cnDate(date)}${date !== today() ? ` · <a href="#/today">回到今天</a>` : ''}</span>
    <a href="#/day/${P.addDays(date, 1)}" aria-label="后一天">›</a></nav>`;

  if (!day) {
    titleEl.textContent = date < first ? '准备开始' : '计划已结束';
    main.innerHTML = nav + (date < first
      ? `<section class="card"><h2>距离计划开始还有 ${P.diffDays(date, first)} 天</h2>
          <p>计划从 <strong>${cnDate(first)}</strong> 开始（第 1 周 · 推日），到 ${cnDate(last)} 结束。</p>
          <p class="row"><a class="btn" href="#/day/${first}">预览第一天</a><a class="btn ghost" href="#/settings">修改开始日期</a></p></section>`
      : `<section class="card"><h2>12 个月计划已完成</h2><p>在设置里把开始日期改成新的周一，就能开始下一轮。</p></section>`);
    return;
  }

  const sess = P.sessionFor(day);
  const log = state.logs[date] || {};
  titleEl.textContent = date === today() ? '今天' : cnDate(date);
  const block = P.BLOCKS[day.block - 1];
  let html = nav + `<section class="card hero t-${day.type}">
    <div class="badges"><span class="badge">第 ${day.week} / 52 周</span><span class="badge">${esc(block.short)}</span>
      <span class="badge ph-${day.phase}">${esc(day.label)}</span>${log.done ? '<span class="badge ok">已完成</span>' : ''}</div>
    <h2>${esc(sess.title)} <small>${esc(sess.sub)}</small></h2>
    ${sess.items.length ? `<p class="muted">${esc(day.desc)}</p>` : ''}
    ${sess.tips?.length ? `<ul class="tips">${sess.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${(() => { const m = MD.SESSION_MEDIA[day.type] || []; return m.length ? `<p class="row">${m.map((c) => vbtn(c, c.label, `${sess.title} · ${c.label}`, 'big')).join('')}</p>` : ''; })()}</section>`;

  if (sess.items.length) {
    html += shoulderWarning(date);
    const wKey = day.type === 'upper' ? 'push' : day.type;
    html += `<details class="card"><summary><strong>热身</strong>（10–15 分钟，视频建议多做：热身越充分，大脑越快进入训练状态）· 每项可点 ▶ 看示范</summary>
      ${mediaList(sess.warmup, MD.WARMUP_MEDIA[wKey])}</details>`;
    html += sess.items.map((it, i) => itemCard(date, day, it, i, log)).join('');
    if (sess.core.length) html += coreCard(date, sess, log);
  } else {
    html += `<section class="card">${mediaList(sess.notes, day.type === 'rest' ? MD.WARMUP_MEDIA.rest : null, 'steps checklist')}</section>`;
  }
  html += finishCard(date, log, sess.items.length > 0);
  main.innerHTML = html;
}

function shoulderWarning(date) {
  const recent = Object.keys(state.logs).filter((d) => d < date && P.diffDays(d, date) <= 14).sort();
  const pains = recent.map((d) => painOf(state.logs[d])).filter((v) => v != null);
  if (!pains.length) return '';
  const high = pains.filter((v) => v > 3).length;
  const latest = pains[pains.length - 1];
  if (high >= 3) {
    return `<section class="card alert danger" role="alert"><strong>右肩：近两周 ${high} 次疼痛超过 3 分。</strong>
      今天带 ⚠ 的动作全部换成替代动作，并建议去医院运动医学科或找康复师评估。</section>`;
  }
  if (latest > 3) {
    return `<section class="card alert" role="alert"><strong>右肩：上次疼痛 ${latest} 分（超过 3 分）。</strong>
      今天带 ⚠ 的动作降重约 20% 或换成替代动作。</section>`;
  }
  return '';
}

function lastLog(exKey, beforeDate) {
  const dates = Object.keys(state.logs).filter((d) => d < beforeDate).sort().reverse();
  for (const d of dates) {
    const sets = (state.logs[d].ex?.[exKey] || []).filter(Boolean);
    if (sets.some((s) => s.w !== '' && s.w != null)) return { date: d, sets };
  }
  return null;
}

function itemCard(date, day, it, i, log) {
  const ex = P.EXERCISES[it.key];
  const logged = log.ex?.[it.key] || [];
  const last = lastLog(it.key, date);
  const sug = P.suggestNext(it.key, day, last?.sets);
  const rows = it.sets.map((s, si) => setRow(date, it, s, si, logged[si] || {}, sug)).join('');
  return `<section class="card ex">
    <header class="ex-head"><span class="ex-no" aria-hidden="true">${i + 1}</span>
      <div><h3>${esc(ex.name)}${ex.shoulderRisk ? ' <span class="warn-ico" title="对右肩有压力">⚠<span class="vh">对右肩有压力</span></span>' : ''}</h3>
      <p class="muted">${esc(ex.target)} · ${esc(ex.equip)}${it.side ? ' · <strong>每侧</strong>' : ''}</p></div>
      ${vbtn(MD.EXERCISE_MEDIA[it.key], '视频', ex.name, 'head')}</header>
    <p class="sug">建议重量 <strong>${esc(fmtWeight(ex, sug.w))}</strong><small>${esc(sug.why)}${last ? ` · 上次 ${esc(cnDate(last.date, false))}` : ''}</small></p>
    ${it.warm ? `<p class="note">热身：${esc(it.warm)}</p>` : ''}
    <div class="sets" role="group" aria-label="${esc(ex.name)} 每组记录">
      <div class="set-row set-head" aria-hidden="true"><span>组</span><span>目标</span><span>kg</span><span>次数</span><span>RPE</span><span>✓</span></div>
      ${rows}
    </div>
    <details><summary>动作要点${ex.alt ? ' / 替代动作' : ''}</summary>
      ${cueList(ex.cue)}${ex.alt ? `<p class="alt">🔁 替代：${esc(ex.alt)}</p>` : ''}${it.note ? `<p class="note">📝 ${esc(it.note)}</p>` : ''}
      ${exClips(it.key, ex.name)}</details>
  </section>`;
}

/** 列出一个动作的全部视频片段按钮。 */
function exClips(key, name) {
  const clips = MD.list(MD.EXERCISE_MEDIA[key]);
  if (!clips.length) return '';
  return `<p class="row">${clips.map((c) => vbtn(c, c.label, `${name} · ${c.label}`, 'sm')).join('')}</p>`;
}

function setRow(date, it, s, si, v, sug) {
  const tag = s.kind !== 'normal' ? `<em class="k k-${s.kind}">${esc(P.KIND_LABEL[s.kind])}</em>` : '';
  const n = si + 1;
  return `<div class="set-row kind-${s.kind}${v.done ? ' is-done' : ''}" data-date="${date}" data-ex="${it.key}" data-set="${si}" data-t="${esc(s.reps)}" data-k="${s.kind}">
    <span class="set-no">${n}</span>
    <span class="set-target">${esc(s.reps)}${/\d$/.test(s.reps) ? ' 次' : ''}<small>RPE ${s.rpe}</small>${tag}</span>
    <input aria-label="第${n}组重量 kg" type="number" inputmode="decimal" step="0.5" placeholder="${esc(sug.w)}" data-f="w" value="${esc(v.w ?? '')}">
    <input aria-label="第${n}组次数" type="number" inputmode="numeric" min="0" placeholder="次" data-f="r" value="${esc(v.r ?? '')}">
    <input aria-label="第${n}组 RPE" type="number" inputmode="decimal" step="0.5" min="1" max="10" placeholder="${s.rpe}" data-f="rpe" value="${esc(v.rpe ?? '')}">
    <input aria-label="第${n}组完成" type="checkbox" data-f="done"${v.done ? ' checked' : ''}>
  </div>`;
}

function coreCard(date, sess, log) {
  return `<section class="card"><h3>核心 / 收尾</h3><ul class="checklist">${sess.core.map((c, i) => `
    <li class="with-v"><label><input type="checkbox" data-date="${date}" data-core="${i}"${log.core?.[i] ? ' checked' : ''}>
    ${esc(c.name)} ${c.sets} 组 × ${esc(c.reps)}</label>${vbtn(MD.coreMedia(c.name), '看', c.name, 'sm')}</li>`).join('')}</ul></section>`;
}

function finishCard(date, log, training) {
  const range = (field, label) => `<label class="field">${label}
      <span class="range"><input type="range" min="0" max="10" step="1" data-date="${date}" data-field="${field}" value="${log[field] ?? 0}">
      <output>${typeof log[field] === 'number' ? `${log[field]} 分` : '未记录'}</output></span></label>`;
  return `<section class="card">
    ${training ? range('shoulder', '训练中右肩疼痛（0–10）') + range('shoulderNext', '次日右肩疼痛（第二天回来补记）') : ''}
    <label class="field">备注<textarea rows="2" data-date="${date}" data-field="note" placeholder="状态、睡眠、器械情况…">${esc(log.note ?? '')}</textarea></label>
    <button type="button" class="btn wide${log.done ? ' ghost' : ''}" data-action="toggle-done" data-date="${date}">${log.done ? '撤销完成' : training ? '完成训练' : '完成打卡'}</button>
  </section>`;
}

function onSetChange(row, el) {
  const { date, ex, t, k } = row.dataset;
  const si = Number(row.dataset.set);
  const log = ensureLog(date);
  const arr = ((log.ex ??= {})[ex] ??= []);
  for (let i = 0; i <= si; i++) arr[i] ??= null;
  const v = (arr[si] ??= {});
  v.t = t;
  v.k = k;
  const f = el.dataset.f;
  if (f === 'done') {
    v.done = el.checked;
    row.classList.toggle('is-done', el.checked);
    if (el.checked) {
      const wIn = row.querySelector('[data-f=w]');
      const rIn = row.querySelector('[data-f=r]');
      if (wIn.value === '' && wIn.placeholder !== '') { wIn.value = wIn.placeholder; v.w = num(wIn.value); }
      const rg = P.parseRange(t);
      if (rIn.value === '' && rg) { rIn.value = rg.lo; v.r = rg.lo; }
      startTimer(P.restSeconds(ex, t));
    }
  } else {
    v[f] = num(el.value);
  }
  persist();
}

// ================================================================ 日历
function ymAdd(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function renderCalendar(ym) {
  const days = cal();
  const first = days[0].date;
  const last = days[days.length - 1].date;
  const t = today();
  if (!/^\d{4}-\d{2}$/.test(ym || '')) ym = (t >= first && t <= last ? t : first).slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = P.weekdayOf(`${ym}-01`);
  const prev = ymAdd(ym, -1);
  const next = ymAdd(ym, 1);
  titleEl.textContent = '日历';

  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span class="cell blank" aria-hidden="true"></span>';
  let monthTrain = 0;
  let monthDone = 0;
  for (let d = 1; d <= dim; d++) {
    const date = `${ym}-${String(d).padStart(2, '0')}`;
    const day = dayOf(date);
    const done = !!state.logs[date]?.done;
    if (!day) {
      cells += `<span class="cell out"><span class="dnum">${d}</span></span>`;
      continue;
    }
    const ty = P.DAY_TYPES[day.type];
    if (ty.training) { monthTrain++; if (done) monthDone++; }
    const cls = ['cell', `t-${day.type}`, day.phase === 'deload' ? 'deload' : '', done ? 'done' : '', date === t ? 'today' : ''].join(' ');
    const label = `${cnDate(date)}，第${day.week}周，${ty.name}${day.phase === 'deload' ? '（减载）' : ''}${done ? '，已完成' : ''}`;
    cells += `<a class="${cls}" href="#/day/${date}" aria-label="${esc(label)}">
      <span class="dnum">${d}</span><span class="dlab">${esc(ty.short)}</span>
      ${day.weekday === 0 ? `<span class="wk">W${day.week}</span>` : ''}${done ? '<span class="chk" aria-hidden="true">✓</span>' : ''}</a>`;
  }

  const allTrain = days.filter((d) => P.DAY_TYPES[d.type].training);
  const allDone = allTrain.filter((d) => state.logs[d.date]?.done).length;
  main.innerHTML = `<section class="card">
    <div class="calnav">
      ${prev >= first.slice(0, 7) ? `<a href="#/calendar/${prev}" aria-label="上个月">‹</a>` : '<span></span>'}
      <h2>${y} 年 ${m} 月</h2>
      ${next <= last.slice(0, 7) ? `<a href="#/calendar/${next}" aria-label="下个月">›</a>` : '<span></span>'}
    </div>
    <div class="cal-head" aria-hidden="true">${WD.map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="cal">${cells}</div>
    <p class="muted">本月训练 ${monthDone} / ${monthTrain} 次 · 全年 ${allDone} / ${allTrain.length} 次</p>
    <div class="legend">${Object.entries(P.DAY_TYPES).map(([k, v]) => `<span class="lg t-${k}">${esc(v.name)}</span>`).join('')}
      <span class="lg deload-lg">斜纹 = 减载周</span></div>
  </section>
  <p class="row center"><a class="btn ghost" href="#/today">回到今天</a></p>`;
}

// ================================================================ 计划总览
function renderPlan() {
  const days = cal();
  const start = days[0].date;
  const cur = dayOf(today());
  titleEl.textContent = '12 个月计划';
  const allTrain = days.filter((d) => P.DAY_TYPES[d.type].training);
  const done = allTrain.filter((d) => state.logs[d.date]?.done).length;
  const pct = allTrain.length ? Math.round((done / allTrain.length) * 100) : 0;
  const ranges = [[1, 4], [5, 8], [9, 12], [13, 13]];

  const blocks = P.BLOCKS.map((b, bi) => {
    const w0 = bi * P.WEEKS_PER_BLOCK;
    const ex = P.blockExercises(bi);
    const rows = ranges.map(([a, z]) => {
      const ph = P.phaseOf(w0 + a);
      const from = P.addDays(start, (w0 + a - 1) * 7);
      const to = P.addDays(start, (w0 + z) * 7 - 1);
      const isCur = cur && cur.week >= w0 + a && cur.week <= w0 + z;
      return `<tr${isCur ? ' class="cur"' : ''}><td>第 ${w0 + a}${z > a ? `–${w0 + z}` : ''} 周</td><td>${cnDate(from, false)}–${cnDate(to, false)}</td>
        <td><strong>${esc(ph.label)}</strong>${isCur ? ' <span class="badge ok">当前</span>' : ''}<br><small>${esc(ph.desc)}</small></td></tr>`;
    }).join('');
    return `<section class="card${cur && cur.block === bi + 1 ? ' current' : ''}">
      <h3>${esc(b.name)}</h3><p>${esc(b.goal)}</p>
      <ul>${b.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      <div class="table-wrap"><table><thead><tr><th>周</th><th>日期</th><th>内容</th></tr></thead><tbody>${rows}</tbody></table></div>
      <details><summary>本阶段动作</summary>
        <p><strong>推：</strong>${esc(ex.push.join('、'))}</p><p><strong>拉：</strong>${esc(ex.pull.join('、'))}</p><p><strong>腿：</strong>${esc(ex.legs.join('、'))}</p>
      </details></section>`;
  }).join('');

  main.innerHTML = `<section class="card">
      <h2>总进度 ${pct}%</h2>
      <progress max="${allTrain.length}" value="${done}" aria-label="已完成训练次数">${done}</progress>
      <p class="muted">${cnDate(start)} 至 ${cnDate(days[days.length - 1].date)}，共 52 周、${allTrain.length} 次训练，已完成 ${done} 次。
      ${cur ? `今天是第 ${cur.week} 周（${esc(P.BLOCKS[cur.block - 1].short)} · ${esc(cur.label)}）。` : ''}</p>
      <p class="muted">${esc(P.MODES[state.settings.mode])}</p>
      <p class="row"><a class="btn" href="#/library">📚 动作库与视频</a>${MD.OVERVIEW_MEDIA.map((c) => vbtn(c, c.label, c.label)).join('')}</p></section>
    ${blocks}
    <section class="card"><h3>训练原则</h3>${ruleList(P.PRINCIPLES, MD.PRINCIPLE_MEDIA)}</section>
    <section class="card"><h3>右肩规则</h3>${ruleList(P.SHOULDER_RULES, MD.SHOULDER_MEDIA)}</section>
    <p class="muted small">训练方法来源：凯圣王 · 谭成义三分化（B 站 BV17ooLBUEqS）。视频版权归原作者，App 只链接到 B 站播放。本计划仅作训练参考，不能代替医生或康复师对右肩的评估。</p>`;
}

function ruleList(items, media) {
  return `<ul class="rules">${items.map((p, i) => `<li><span>${esc(p)}</span>${MD.list(media?.[i]).map((c) => vbtn(c, '看', `${c.label}`, 'sm')).join('')}</li>`).join('')}</ul>`;
}

// ================================================================ 动作库
const LIB_GROUPS = [
  ['推日', ['bench', 'inclineDb', 'dips', 'pushdown', 'skull', 'latRaise', 'yRaise', 'machineChest']],
  ['拉日', ['latPull', 'sArmPull', 'neutralPull', 'dbRow', 'machineRow', 'wideRow', 'seatedRow', 'facePull', 'cableCurl', 'dbCurl']],
  ['腿日', ['slRdl', 'dbRdl', 'bbRdl', 'bulgarian', 'goblet', 'frontSquat', 'legPress', 'backExt']],
  ['肩部保护', ['extRot', 'facePull']],
];

function renderLibrary(focus) {
  titleEl.textContent = '动作库';
  const exCard = (key) => {
    const ex = P.EXERCISES[key];
    return `<details class="card ex lib" id="ex-${key}"${focus === key ? ' open' : ''}>
      <summary><strong>${esc(ex.name)}</strong>${ex.shoulderRisk ? ' <span class="warn-ico">⚠</span>' : ''}
        <span class="muted small"> ${esc(ex.target)} · ${esc(ex.equip)}</span></summary>
      ${cueList(ex.cue)}${ex.alt ? `<p class="alt">🔁 替代：${esc(ex.alt)}</p>` : ''}
      ${exClips(key, ex.name)}</details>`;
  };
  const warm = [['推日热身', P.WARMUP_PUSH, MD.WARMUP_MEDIA.push], ['拉日热身', P.WARMUP_PULL, MD.WARMUP_MEDIA.pull],
    ['腿日热身', P.WARMUP_LEGS, MD.WARMUP_MEDIA.legs]];
  main.innerHTML = `<section class="card"><p class="muted">点 ▶ 在 App 里播放 B 站视频，片段会自动跳到对应时间。⚠ = 对右肩有压力的动作。</p>
      <p class="row"><a class="btn ghost" href="#/plan">‹ 返回计划</a></p></section>
    ${LIB_GROUPS.map(([g, keys]) => `<h2 class="group">${esc(g)}</h2>${keys.map(exCard).join('')}`).join('')}
    <h2 class="group">热身</h2>
    ${warm.map(([t, items, media]) => `<details class="card"><summary><strong>${esc(t)}</strong></summary>${mediaList(items, media)}</details>`).join('')}
    <h2 class="group">核心</h2>
    <section class="card">${mediaList(MD.CORE_MEDIA.map(([k]) => k), MD.CORE_MEDIA.map(([, c]) => c))}</section>`;
  if (focus) document.getElementById?.(`ex-${focus}`)?.scrollIntoView?.();
}

// ================================================================ 视频播放（底部弹层）
const sheet = document.getElementById('sheet');
const player = document.getElementById('player');
const playerWrap = document.getElementById('player-wrap');
const clipsEl = document.getElementById('clips');
const sheetTitle = document.getElementById('sheet-title');
let sheetClips = [];
let lastFocus = null;

const cspNote = document.getElementById('csp-note');
let cur = 0;

// 服务器还在用旧 nginx.conf（没放行 B 站播放器）时，浏览器会触发 CSP 违规事件
document.addEventListener('securitypolicyviolation', (e) => {
  if (String(e.violatedDirective || e.effectiveDirective || '').startsWith('frame-src') && cspNote) cspNote.hidden = false;
});

function openSheet(entry) {
  sheetClips = entry.clips;
  sheetTitle.textContent = entry.title;
  lastFocus = document.activeElement;
  sheet.hidden = false;
  document.body.classList.add('noscroll');
  selectClip(0);
  sheet.querySelector('[data-sheet=close]')?.focus?.();
}

/** 选中一个片段。内嵌播放器默认不加载（iPhone 上经常放不了），按"内嵌试播"或在设置里选"内嵌"才加载。 */
function selectClip(i, forceEmbed = false) {
  cur = i;
  const c = sheetClips[i];
  const embed = !c.search && (forceEmbed || state.settings.videoMode === 'embed');
  playerWrap.hidden = !embed;
  document.getElementById('ratio-row').hidden = !embed;
  player.src = embed ? MD.embedUrl(c) : 'about:blank';
  if (embed) playerWrap.classList.toggle('land', !c.vertical);
  const ts = c.t ? MD.fmtT(c.t) : '';
  const appFirst = state.settings.videoMode !== 'web';
  const appBtn = `<a class="btn${appFirst ? '' : ' ghost'}" href="${esc(MD.appUrl(c))}" data-open="app">📱 B 站 App 打开${ts ? `（${ts}）` : ''}</a>`;
  const webBtn = `<a class="btn${appFirst ? ' ghost' : ''}" href="${esc(MD.openUrl(c))}" target="_blank" rel="noopener noreferrer" data-open="web">🌐 浏览器打开</a>`;
  clipsEl.innerHTML = `
    <div class="open-box">
      <p class="now"><strong>${esc(c.label)}</strong>${ts ? `<span class="ts">从 ${ts} 开始</span>` : ''}</p>
      <p class="row center">${appFirst ? appBtn + webBtn : webBtn + appBtn}
        ${c.search || embed ? '' : '<button type="button" class="btn ghost" data-sheet="embed">▶ 内嵌试播</button>'}</p>
      ${ts ? `<p class="muted small">如果打开后没有自动跳到 ${ts}，把进度条拖到 ${ts} 即可。</p>` : ''}
    </div>
    ${sheetClips.length > 1 ? `<h3 class="small muted">全部片段（${sheetClips.length}）</h3>` + sheetClips.map((x, j) => `<div class="clip${j === i ? ' cur' : ''}">
      <button type="button" class="link-btn" data-clip="${j}">${j === i ? '▶ ' : ''}${esc(x.label)}${x.t ? ` · ${MD.fmtT(x.t)}` : ''}</button></div>`).join('') : ''}`;
}
function closeSheet() {
  sheet.hidden = true;
  player.src = 'about:blank';
  document.body.classList.remove('noscroll');
  lastFocus?.focus?.();
}
sheet?.addEventListener('click', (e) => {
  if (e.target === sheet || e.target.closest('[data-sheet=close]')) { closeSheet(); return; }
  if (e.target.closest('[data-sheet=ratio]')) { playerWrap.classList.toggle('land'); return; }
  if (e.target.closest('[data-sheet=embed]')) { selectClip(cur, true); return; }
  const b = e.target.closest('[data-clip]');
  if (b) selectClip(Number(b.dataset.clip));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet && !sheet.hidden) closeSheet(); });
// 视频按钮可能出现在 main 以外（不会），统一在 main 上委托
main.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action=video]');
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  const entry = clipReg[Number(b.dataset.vid)];
  if (entry) openSheet(entry);
}, true);

// ================================================================ 饮食 + 体重
function sparkline(entries) {
  const pts = entries.filter((e) => typeof e.weight === 'number').slice(-60);
  if (pts.length < 2) return '';
  const ws = pts.map((e) => e.weight);
  const lo = Math.min(...ws) - 0.3;
  const hi = Math.max(...ws) + 0.3;
  const W = 300;
  const H = 80;
  const t0 = P.parseDate(pts[0].date).getTime();
  const span = Math.max(1, P.parseDate(pts[pts.length - 1].date).getTime() - t0);
  const xy = pts.map((e) => [((P.parseDate(e.date).getTime() - t0) / span) * (W - 10) + 5, H - 5 - ((e.weight - lo) / (hi - lo)) * (H - 10)]);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="体重趋势：${pts[0].weight} 到 ${pts[pts.length - 1].weight} kg">
    <polyline fill="none" stroke="currentColor" stroke-width="2" points="${xy.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}"/>
    ${xy.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="currentColor"/>`).join('')}</svg>
    <p class="muted small">${pts[0].date} ${pts[0].weight} kg → ${pts[pts.length - 1].date} ${pts[pts.length - 1].weight} kg</p>`;
}

function renderDiet() {
  const t = today();
  const d = dayOf(t);
  const training = d ? P.DAY_TYPES[d.type].training : false;
  const n = training ? P.NUTRITION.training : P.NUTRITION.rest;
  const body = [...state.body].sort((a, b) => a.date.localeCompare(b.date));
  const adv = P.bodyAdvice(body, t);
  const f1 = (v) => (v == null ? '—' : v.toFixed(1));
  titleEl.textContent = '饮食';
  main.innerHTML = `<section class="card hero t-${d ? d.type : 'rest'}">
      <div class="badges"><span class="badge">今天：${esc(n.label)}${d ? ` · ${esc(P.DAY_TYPES[d.type].name)}` : ''}</span></div>
      <div class="macros">
        <div><strong>${n.kcal}</strong><small>kcal</small></div>
        <div><strong>${n.protein}</strong><small>蛋白质 g</small></div>
        <div><strong>${n.carbs}</strong><small>碳水 g</small></div>
        <div><strong>${n.fat}</strong><small>脂肪 g</small></div>
      </div>
      <p class="muted small">${esc(P.NUTRITION.basis)}</p></section>
    <section class="card"><h3>一天怎么吃</h3><div class="table-wrap"><table><thead><tr><th>时间</th><th>内容</th><th>蛋白质</th></tr></thead><tbody>
      ${P.NUTRITION.meals.map((m) => `<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td><td>${esc(m[2])}</td></tr>`).join('')}</tbody></table></div>
      <ul>${P.NUTRITION.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
    <section class="card"><h3>体重 / 腰围</h3>
      <form id="body-form" class="body-form">
        <label>日期<input type="date" name="date" value="${t}" required></label>
        <label>空腹晨重 kg<input type="number" name="weight" inputmode="decimal" step="0.1" min="30" max="200" placeholder="75.0"></label>
        <label>腰围 cm（肚脐一圈）<input type="number" name="waist" inputmode="decimal" step="0.1" min="40" max="200" placeholder="选填"></label>
        <button class="btn" type="submit">保存</button>
      </form>
      <div class="advice lv-${adv.level}" role="status"><strong>建议：</strong>${esc(adv.text)}
        <small>近 14 天平均 ${f1(adv.wCur)} kg / 腰围 ${f1(adv.zCur)} cm；前 14 天 ${f1(adv.wPrev)} kg / ${f1(adv.zPrev)} cm</small></div>
      ${sparkline(body)}
      ${body.length ? `<details><summary>全部记录（${body.length}）</summary><ul class="body-list">${body.slice().reverse().map((e) => `
        <li><span>${e.date}</span><span>${e.weight ?? '—'} kg</span><span>${e.waist ?? '—'} cm</span>
        <button type="button" class="link" data-action="del-body" data-date="${e.date}" aria-label="删除 ${e.date} 的记录">删除</button></li>`).join('')}</ul></details>` : ''}
    </section>`;
}

function addBody(form) {
  const fd = new FormData(form);
  const date = String(fd.get('date'));
  const weight = num(fd.get('weight'));
  const waist = num(fd.get('waist'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (weight === '' && waist === '')) { toast('请至少填写体重或腰围'); return; }
  const old = state.body.find((e) => e.date === date) || {};
  state.body = state.body.filter((e) => e.date !== date);
  state.body.push({ date, weight: weight === '' ? old.weight ?? null : weight, waist: waist === '' ? old.waist ?? null : waist });
  persist();
  toast('已保存');
  rerender();
}

// ================================================================ 设置
function renderSettings() {
  const s = state.settings;
  const snapped = P.snapToMonday(s.startDate);
  titleEl.textContent = '设置';
  main.innerHTML = `<section class="card"><h3>计划</h3>
      <label class="field">开始日期
        <input type="date" data-setting="startDate" value="${esc(s.startDate)}"></label>
      <p class="muted small">${snapped !== s.startDate ? `不是周一，自动顺延到 ${cnDate(snapped)}。` : ''}计划共 52 周：${cnDate(snapped)} 至 ${cnDate(P.addDays(snapped, P.TOTAL_DAYS - 1))}。</p>
      <label class="field">每周训练次数
        <select data-setting="mode">${Object.entries(P.MODES).map(([k, v]) => `<option value="${k}"${k === s.mode ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
      <label class="field">训练时间（用于日历提醒）
        <input type="time" data-setting="trainTime" value="${esc(s.trainTime)}"></label>
      <p class="muted small">修改开始日期或训练次数后，日历会重新排列。已记录的数据按日期保留。</p></section>
    <section class="card"><h3>视频</h3>
      <label class="field">点 ▶ 后优先用
        <select data-setting="videoMode">
          ${[['app', 'B 站 App（推荐，自动跳到时间点）'], ['web', '浏览器（没装 B 站 App 时）'], ['embed', 'App 内嵌播放器（不稳定）']]
            .map(([k, v]) => `<option value="${k}"${k === s.videoMode ? ' selected' : ''}>${esc(v)}</option>`).join('')}
        </select></label>
      <p class="muted small">iPhone 上 B 站内嵌播放器经常放不了（B 站对外链播放的限制，和 Safari 拦截第三方 Cookie 有关），所以默认改为直接唤起 B 站 App。</p></section>
    <section class="card"><h3>日历 / 备份</h3>
      <p class="row"><button type="button" class="btn" data-action="export-ics">导出到 iPhone 日历（.ics）</button></p>
      <p class="muted small">包含 52 周所有训练日和有氧日。在主屏幕 App 里没反应时，用 Safari 打开同一网址再导出。</p>
      <p class="row"><button type="button" class="btn ghost" data-action="export-json">导出备份</button>
        <button type="button" class="btn ghost" data-action="import-json">导入备份</button>
        <input type="file" id="import-file" accept="application/json,.json" hidden></p>
      <p class="muted small">数据只保存在这台手机上，服务器不保存任何内容。建议每月导出一次备份；换手机或换网址时用导入恢复。</p></section>
    <section class="card"><h3>危险操作</h3>
      <button type="button" class="btn danger" data-action="reset">清除全部数据</button></section>
    <p class="muted small center">三分化训练计划 v1.3 · 离线可用（视频需联网） · 数据仅存本机</p>`;
}

function onSettingChange(el) {
  const k = el.dataset.setting;
  if (k === 'startDate' && !/^\d{4}-\d{2}-\d{2}$/.test(el.value)) return;
  state.settings[k] = el.value;
  persist();
  resetCal();
  rerender();
  toast('已更新');
}

async function shareOrDownload(filename, text, mime, preferShare) {
  const blob = new Blob([text], { type: mime });
  if (preferShare && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: mime });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: filename }); return; }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function onImport(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const next = S.importJSON(await file.text());
    if (!confirm(`导入会覆盖当前所有数据（${Object.keys(next.logs).length} 天训练记录、${next.body.length} 条体重记录），继续吗？`)) return;
    state = next;
    persist();
    resetCal();
    toast('导入成功');
    rerender();
  } catch (e) {
    toast(`导入失败：${e.message}`);
  }
}

// ================================================================ 事件
main.addEventListener('input', (e) => {
  const el = e.target;
  if (el.type === 'range') {
    const out = el.closest('.range')?.querySelector('output');
    if (out) out.textContent = `${el.value} 分`;
  }
});

main.addEventListener('change', (e) => {
  const el = e.target;
  const row = el.closest('.set-row[data-ex]');
  if (row) { onSetChange(row, el); return; }
  if (el.dataset.core != null) {
    ((ensureLog(el.dataset.date).core ??= {})[el.dataset.core] = el.checked);
    persist();
    return;
  }
  if (el.dataset.field) {
    ensureLog(el.dataset.date)[el.dataset.field] = el.type === 'range' ? Number(el.value) : el.value;
    persist();
    return;
  }
  if (el.dataset.setting) { onSettingChange(el); return; }
  if (el.id === 'import-file') onImport(el);
});

main.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const a = btn.dataset.action;
  if (a === 'toggle-done') {
    const log = ensureLog(btn.dataset.date);
    log.done = !log.done;
    log.doneAt = log.done ? new Date().toISOString() : undefined;
    persist();
    if (log.done) stopTimer();
    toast(log.done ? '已完成，辛苦了' : '已撤销');
    rerender();
  } else if (a === 'del-body') {
    if (!confirm(`删除 ${btn.dataset.date} 的体重记录？`)) return;
    state.body = state.body.filter((x) => x.date !== btn.dataset.date);
    persist();
    rerender();
  } else if (a === 'export-ics') {
    shareOrDownload('三分化训练计划.ics', P.buildICS(cal(), state.settings), 'text/calendar;charset=utf-8', false);
  } else if (a === 'export-json') {
    shareOrDownload(`fitplan-backup-${today()}.json`, S.exportJSON(state), 'application/json', true);
  } else if (a === 'import-json') {
    document.getElementById('import-file').click();
  } else if (a === 'reset') {
    if (!confirm('清除全部训练记录、体重记录和设置？此操作不可撤销，建议先导出备份。')) return;
    state = S.defaultState();
    persist();
    resetCal();
    toast('已清除');
    rerender();
  }
});

main.addEventListener('submit', (e) => {
  if (e.target.id === 'body-form') { e.preventDefault(); addBody(e.target); }
});

// ================================================================ 组间休息计时器
const timerEl = document.getElementById('timer');
const timerLeft = document.getElementById('timer-left');
let timerEnd = 0;
let timerId = null;
let audioCtx = null;

function startTimer(sec) {
  try { audioCtx ??= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume?.(); } catch { /* 无声音也能用 */ }
  timerEnd = Date.now() + sec * 1000;
  timerEl.hidden = false;
  if (!timerId) timerId = setInterval(tick, 250);
  tick();
}
function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  timerEl.hidden = true;
}
function tick() {
  const left = Math.max(0, Math.round((timerEnd - Date.now()) / 1000));
  timerLeft.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (left <= 0) { stopTimer(); beep(); toast('休息结束，开始下一组'); }
}
function beep() {
  navigator.vibrate?.([200, 100, 200]);
  if (!audioCtx) return;
  [0, 0.35].forEach((at) => {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = 880;
    g.gain.value = 0.15;
    o.connect(g).connect(audioCtx.destination);
    o.start(audioCtx.currentTime + at);
    o.stop(audioCtx.currentTime + at + 0.2);
  });
}
timerEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-timer]');
  if (!b) return;
  if (b.dataset.timer === 'stop') stopTimer();
  else { timerEnd += Number(b.dataset.timer) * 1000; tick(); }
});

// ================================================================ 提示
const toastEl = document.getElementById('toast');
let toastId = null;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastId);
  toastId = setTimeout(() => { toastEl.hidden = true; }, 2200);
}

// ================================================================ 启动
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => {
  // 第二天打开 App 时刷新"今天"
  if (!document.hidden && /^#?\/?(today)?$/.test(location.hash)) rerender();
});
if (!location.hash) history.replaceState(null, '', '#/today');
route();

// Service Worker 只能在 HTTPS 或 localhost 下工作（提供离线缓存）
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service Worker 注册失败', e));
}
navigator.storage?.persist?.();
