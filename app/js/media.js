// media.js — 动作 / 热身 / 注意事项对应的 B 站视频片段。
// 时间点来自合集 BV17ooLBUEqS 的字幕（秒）。不在合集里的动作，选用凯圣王、谭成义或播放量高的教学视频。

export const MAIN = 'BV17ooLBUEqS';
// vertical：竖屏视频（9:16）；其余按横屏 16:9 显示，播放器里可以手动切换比例
const M = (t, label = '合集 · 跟练片段') => ({ bvid: MAIN, t, label, vertical: true });
const V = (bvid, label, t = 0, vertical = false) => ({ bvid, t, label, vertical });
const S = (keyword) => ({ search: keyword, label: `B 站搜索：${keyword}` });

const EXT_ROT = V('BV1yW421A7rn', '凯圣王 · 肩袖肌群训练详解');
const FACE_PULL = V('BV1wZ421e7K2', '凯圣王 · 绳索面拉详解');
const RDL = [M(15116, '合集 · 罗马尼亚硬拉跟练'), V('BV1qF6wBaEWu', '凯圣王 · 透视学罗马尼亚硬拉', 0, true), V('BV1hauq6EEfW', '谭成义 · 罗马尼亚硬拉')];

export const EXERCISE_MEDIA = {
  bench: [M(2489, '合集 · 卧推跟练'), M(3924, '合集 · 卧推呼吸节奏'), M(2753, '合集 · 开肘还是夹肘'), V('BV1ZHzMBmEtj', '凯圣王 · 透视学卧推详解', 0, true)],
  inclineDb: [M(4095, '合集 · 哑铃上斜卧推跟练')],
  dips: [M(5266, '合集 · 双杠臂屈伸跟练'), M(612, '合集 · 做不了怎么退阶')],
  pushdown: [V('BV1fjMyzZEt5', 'ALEX · 绳索下压教学')],
  skull: [M(5797, '合集 · 仰卧臂屈伸跟练')],
  latRaise: [V('BV128bX6eExV', '谭成义 · 哑铃侧平举')],
  yRaise: [M(6535, '合集 · Y 字侧平举跟练'), M(672, '合集 · 为什么做 10+10')],
  latPull: [V('BV1zyAUztE1n', '凯圣王 · 正反高位下拉的区别', 0, true)],
  sArmPull: [M(7547, '合集 · 单手钢线下拉跟练')],
  neutralPull: [M(10648, '合集 · 对握下拉跟练')],
  dbRow: [V('BV1ij411H773', '凯圣王 · 哑铃划船详解')],
  machineRow: [M(9216, '合集 · 单手器械划船跟练')],
  wideRow: [M(11255, '合集 · 坐姿开肘划船跟练'), M(163, '合集 · 为什么它能改善肩痛')],
  facePull: [FACE_PULL],
  cableCurl: [M(11889, '合集 · 钢线弯举跟练')],
  dbCurl: [V('BV1anmCYNEbK', 'ALEX · 哑铃弯举')],
  extRot: [EXT_ROT],
  dbRdl: RDL,
  bbRdl: RDL,
  slRdl: [M(13175, '合集 · 单腿硬拉跟练')],
  goblet: [M(14503, '合集 · 高脚杯深蹲跟练'), M(14641, '合集 · 箱式深蹲退阶')],
  frontSquat: [M(14503, '合集 · 颈前 / 高脚杯深蹲跟练')],
  bulgarian: [M(13960, '合集 · 保加利亚分腿蹲跟练')],
  legPress: [V('BV1mT4y1b7Z5', '凯圣王 · 倒蹬详解')],
  backExt: [M(15655, '合集 · 山羊挺身跟练')],
  machineChest: [V('BV1cUevzTEb4', '凯圣王 · 坐姿器械推胸详解')],
  seatedRow: [V('BV1y14y1X7by', 'ALEX · 坐姿划船')],
};

// 每天的整段跟练
export const SESSION_MEDIA = {
  push: [M(2470, '跟练推日全程'), M(7145, '推日热身全程')],
  pull: [M(7520, '跟练拉日全程'), M(12338, '拉日热身全程')],
  legs: [M(12585, '腿日热身 + 跟练全程')],
};

// 与 plan.js 中 WARMUP_* / REST_NOTES 按顺序一一对应（null = 无视频）
export const WARMUP_MEDIA = {
  push: [M(7156), M(7186), M(7240), M(7281), M(7307), M(7349), M(7417), M(7447), M(7486), EXT_ROT],
  pull: [M(12352), M(12378), M(12410), M(12473), M(12485), M(12538), EXT_ROT],
  legs: [M(12600), M(12655), M(12730), M(12804), M(13124)],
  rest: [null, M(12655), null, EXT_ROT, null],
};

// 核心 / 收尾动作（按名称前缀匹配）
export const CORE_MEDIA = [
  ['卷腹', S('卷腹 正确做法')],
  ['平板支撑', V('BV1Q34y1j79r', 'Gandy · 平板支撑保姆级教学')],
  ['悬垂举腿', S('悬垂举腿 仰卧抬腿 教学')],
  ['哥本哈根', V('BV1My411v7Gf', '凯圣王 · 哥本哈根支撑详解')],
  ['死虫', V('BV1RXdUBiEsa', '标准死虫式动作')],
];

// 与 plan.js 中 PRINCIPLES / SHOULDER_RULES 按顺序一一对应
export const PRINCIPLE_MEDIA = [
  M(1785, '名词释义 · RPE'),
  M(305, '计划讲解 · 线性递进'),
  M(552, '计划讲解 · 力竭组怎么加'),
  M(1074, '计划讲解 · 什么时候该力竭'),
  M(1313, '名词释义 · 组间歇'),
  M(14881, '腿日 · 运动饮料与摸脉搏'),
  M(1552, '名词释义 · 组间歇不死守秒数'),
  M(1958, '名词释义 · 公斤与重量选择'),
  M(2224, '名词释义 · 晨脉 / 握力监测疲劳'),
  null,
];
export const SHOULDER_MEDIA = [
  null, null, null, null,
  [EXT_ROT, FACE_PULL],
  M(7240, '推日热身 · 滚二头肌'),
  [M(2690, '卧推 · 肩胛后倾内收'), M(163, '开肘划船改善肩痛')],
  null,
];

export const OVERVIEW_MEDIA = [
  M(0, '第①集 · 训练计划讲解（动作选择与进阶）'),
  M(1285, '第③集 · 名词释义（组间歇 / RM / RPE / 频率）'),
];

/** 统一成数组 */
export const list = (m) => (m == null ? [] : Array.isArray(m) ? m : [m]);

export function coreMedia(name) {
  const hit = CORE_MEDIA.find(([k]) => name.startsWith(k));
  return hit ? [hit[1]] : [];
}

export function fmtT(t) {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

// BV 号 → av 号（B 站公开的换算规则），B 站 App 的 URL Scheme 用 av 号最稳妥
const BV_TABLE = 'FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf';
export function bv2av(bvid) {
  const a = Array.from(bvid);
  [a[3], a[9]] = [a[9], a[3]];
  [a[4], a[7]] = [a[7], a[4]];
  const n = a.slice(3).reduce((acc, ch) => acc * 58n + BigInt(BV_TABLE.indexOf(ch)), 0n);
  return ((n & 2251799813685247n) ^ 23442827791579n).toString();
}

/** 直接唤起 B 站 App 并跳到对应时间（start_progress 单位为毫秒）。 */
export function appUrl(v) {
  if (v.search) return `bilibili://search?keyword=${encodeURIComponent(v.search)}`;
  const q = v.t ? `?start_progress=${v.t * 1000}` : '';
  return `bilibili://video/${bv2av(v.bvid)}${q}`;
}

export function embedUrl(v) {
  const q = new URLSearchParams({ isOutside: 'true', bvid: v.bvid, p: '1', t: String(v.t || 0), autoplay: '1', danmaku: '0', high_quality: '1' });
  return `https://player.bilibili.com/player.html?${q}`;
}

export function openUrl(v) {
  if (v.search) return `https://search.bilibili.com/all?keyword=${encodeURIComponent(v.search)}`;
  return `https://www.bilibili.com/video/${v.bvid}/${v.t ? `?t=${v.t}` : ''}`;
}
