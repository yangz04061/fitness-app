// store.js — 本机存储（localStorage）。服务器不保存任何数据。
import { snapToMonday, fmtLocal, MODES } from './plan.js';

const KEY = 'fitplan.v1';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function defaultState() {
  return {
    version: 1,
    settings: { startDate: snapToMonday(fmtLocal(new Date())), mode: '3', trainTime: '19:00', videoMode: 'app' },
    logs: {}, // { 'YYYY-MM-DD': { ex: { key: [{w,r,rpe,done,t,k}] }, core: {}, shoulder, shoulderNext, note, done } }
    body: [], // [{ date, weight, waist }]
  };
}

function normalize(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  const set = { ...d.settings, ...(s.settings || {}) };
  if (!DATE_RE.test(set.startDate)) set.startDate = d.settings.startDate;
  if (!Object.prototype.hasOwnProperty.call(MODES, set.mode)) set.mode = '3';
  if (!/^\d{2}:\d{2}$/.test(set.trainTime)) set.trainTime = '19:00';
  if (!['app', 'web', 'embed'].includes(set.videoMode)) set.videoMode = 'app';
  const logs = {};
  if (s.logs && typeof s.logs === 'object') {
    for (const [k, v] of Object.entries(s.logs)) if (DATE_RE.test(k) && v && typeof v === 'object') logs[k] = v;
  }
  const body = Array.isArray(s.body) ? s.body.filter((e) => e && DATE_RE.test(e.date)) : [];
  return { version: 1, settings: set, logs, body };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) {
    console.warn('读取本地数据失败', e);
  }
  return defaultState();
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.error('保存失败', e);
    return false;
  }
}

export function exportJSON(state) {
  return JSON.stringify({ app: 'fitplan', exportedAt: new Date().toISOString(), ...state }, null, 2);
}

export function importJSON(text) {
  const obj = JSON.parse(text);
  if (!obj || obj.app !== 'fitplan') throw new Error('这不是本应用导出的备份文件');
  return normalize(obj);
}
