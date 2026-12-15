// plan.js — 训练计划数据 + 12 个月（52 周 / 364 天）日历生成器。
// 纯函数、无 DOM 依赖，方便测试。日期统一用 'YYYY-MM-DD' 字符串，内部按 UTC 计算避免时区偏移。

export const TOTAL_WEEKS = 52;
export const TOTAL_DAYS = TOTAL_WEEKS * 7;
export const WEEKS_PER_BLOCK = 13;

// ---------------------------------------------------------------- 日期工具
const pad = (n) => String(n).padStart(2, '0');

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function fmtDate(dt) {
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}
/** 本地时区的日期字符串（用于"今天"）。 */
export function fmtLocal(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function addDays(s, n) {
  const d = parseDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmtDate(d);
}
/** 周一 = 0 … 周日 = 6 */
export function weekdayOf(s) {
  return (parseDate(s).getUTCDay() + 6) % 7;
}
/** 对齐到当天（若为周一）或下一个周一。 */
export function snapToMonday(s) {
  const w = weekdayOf(s);
  return w === 0 ? s : addDays(s, 7 - w);
}
export function diffDays(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

// ---------------------------------------------------------------- 训练日类型与周排法
export const DAY_TYPES = {
  push: { name: '推日', short: '推', sub: '胸 · 肩中束 · 三头', training: true },
  pull: { name: '拉日', short: '拉', sub: '背 · 肩后束 · 二头', training: true },
  legs: { name: '腿日', short: '腿', sub: '臀 · 股四 · 腘绳', training: true },
  upper: { name: '上肢补充', short: '上', sub: '上肢 + 核心 + 坡度走', training: true },
  cardio: { name: '有氧', short: '有氧', sub: '30 分钟中低强度', training: false },
  rest: { name: '休息', short: '休', sub: '步行 8000 步以上', training: false },
};

const SCHEDULES = {
  3: ['push', 'rest', 'pull', 'rest', 'legs', 'cardio', 'rest'],
  4: ['push', 'pull', 'rest', 'legs', 'rest', 'upper', 'rest'],
};

export const MODES = {
  3: '每周 3 练（周一推 · 周三拉 · 周五腿 · 周六有氧）',
  4: '每周 4 练（周一推 · 周二拉 · 周四腿 · 周六上肢）',
  auto: '前 4 周 3 练，第 5 周起 4 练',
};

export function scheduleFor(mode, week) {
  const m = mode === 'auto' ? (week <= 4 ? 3 : 4) : Number(mode);
  return SCHEDULES[m] || SCHEDULES[3];
}

// ---------------------------------------------------------------- 动作库
// start = 新手起始参考重量（kg，哑铃为单只）；inc = 最小加重档位
export const EXERCISES = {
  bench: { name: '杠铃卧推', target: '胸', equip: '杠铃 / 史密斯', start: 20, inc: 2.5, compound: true, shoulderRisk: true,
    cue: '握距同肩或略宽，肘部与躯干约 45°，下放到下胸，肩胛全程收紧下沉。', alt: '史密斯卧推或器械推胸（右肩不适时）' },
  inclineDb: { name: '哑铃上斜卧推', target: '上胸', equip: '哑铃 + 30° 凳', start: 7, inc: 2, perHand: true,
    cue: '凳子调到 30°，可以半对握（掌心略相对），下放到肩线略下。', alt: '器械上斜推胸' },
  pushdown: { name: '绳索下压', target: '三头', equip: '龙门架 + 绳索', start: 12.5, inc: 2.5,
    cue: '大臂贴身不动，底部把绳子向两侧分开。' },
  dips: { name: '双杠臂屈伸', target: '下胸 · 三头', equip: '双杠 / 辅助器', start: 0, inc: 2.5, bodyweight: true, shoulderRisk: true,
    cue: '身体略前倾，下放到大臂与地面平行即可，不追求深度。辅助器可记负数，如 -20 表示辅助 20 kg。', alt: '绳索下压（右肩疼痛 >3 分时）' },
  skull: { name: '哑铃仰卧臂屈伸', target: '三头长头', equip: '哑铃 + 平凳', start: 5, inc: 1, perHand: true,
    cue: '大臂微向头后倾斜并固定，只动小臂。', alt: '单手绳索下压' },
  latRaise: { name: '肩胛面侧平举', target: '肩中束', equip: '哑铃', start: 4, inc: 1, perHand: true,
    cue: '手臂向前约 30°（肩胛骨平面），抬到与肩同高，不耸肩。' },
  yRaise: { name: 'Y 字侧平举', target: '肩中束', equip: '哑铃 / 绳索', start: 4, inc: 1, perHand: true, shoulderRisk: true,
    cue: '手臂呈 Y 字向斜上方抬起，拇指略朝上。', alt: '肩胛面侧平举（右肩不适时）' },
  latPull: { name: '宽握高位下拉', target: '背阔', equip: '下拉器', start: 32.5, inc: 5,
    cue: '拉到锁骨附近，手肘往裤兜方向带，不要拉到颈后。' },
  sArmPull: { name: '单手钢线下拉', target: '背阔', equip: '龙门架', start: 10, inc: 2.5,
    cue: '身体略侧倾，手肘沿体侧下拉到髋部，顶端充分伸展。' },
  neutralPull: { name: '对握下拉', target: '背 · 肩后束', equip: '下拉器 + 对握把', start: 32.5, inc: 5,
    cue: '挺胸，下拉到上胸，顶部充分伸展。动作质量优先。' },
  dbRow: { name: '单手哑铃划船', target: '背', equip: '哑铃 + 平凳', start: 14, inc: 2,
    cue: '往髋部方向拉，背保持平直，不耸肩。' },
  machineRow: { name: '单手器械划船', target: '背', equip: '划船器械', start: 20, inc: 5,
    cue: '胸贴靠垫，手肘向后向下拉。', alt: '单手哑铃划船' },
  wideRow: { name: '坐姿开肘划船', target: '肩后束 · 中下斜方', equip: '坐姿划船 / 龙门架', start: 20, inc: 2.5,
    cue: '宽握，手肘外展约 60–70°，拉向下胸，挤压肩胛。' },
  facePull: { name: '绳索面拉', target: '肩后束 · 肩袖', equip: '龙门架 + 绳索', start: 10, inc: 2.5,
    cue: '拉向额头，同时外旋，双手拉到耳侧。对右肩有保护作用。' },
  cableCurl: { name: '钢线弯举', target: '二头', equip: '龙门架', start: 12.5, inc: 2.5,
    cue: '大臂贴身，顶端停顿 1 秒。' },
  dbCurl: { name: '哑铃弯举', target: '二头', equip: '哑铃', start: 7, inc: 1, perHand: true,
    cue: '大臂贴身不动，慢放。' },
  extRot: { name: '侧卧哑铃外旋', target: '肩袖', equip: '轻哑铃', start: 1.5, inc: 0.5, perHand: true,
    cue: '手肘夹毛巾贴身，慢起慢放。右侧多做 1 组。' },
  dbRdl: { name: '哑铃罗马尼亚硬拉', target: '腘绳 · 臀', equip: '哑铃', start: 14, inc: 2, perHand: true, compound: true,
    cue: '屁股向后推，背平，哑铃贴腿下放到膝盖下方即可。' },
  bbRdl: { name: '杠铃罗马尼亚硬拉', target: '腘绳 · 臀', equip: '杠铃', start: 30, inc: 5, compound: true,
    cue: '握距略宽于肩，杠铃贴腿下放到膝盖位，骨盆中立，瓦式呼吸撑腹压。' },
  slRdl: { name: '单腿硬拉', target: '臀 · 腘绳', equip: '哑铃', start: 8, inc: 2, perHand: true,
    cue: '以髋为轴转动，支撑脚全脚掌抓地，肩和后脚同步移动，身体不翻转。', alt: '哑铃罗马尼亚硬拉' },
  goblet: { name: '高脚杯深蹲', target: '股四', equip: '哑铃 / 壶铃', start: 14, inc: 2, compound: true,
    cue: '脚尖和膝盖同向，蹲到背能保持挺直的深度。' },
  frontSquat: { name: '颈前深蹲', target: '股四', equip: '杠铃 / 史密斯', start: 20, inc: 2.5, compound: true,
    cue: '手肘抬高，躯干直立；踝关节活动度不足可垫高脚跟。', alt: '高脚杯深蹲或史密斯深蹲' },
  bulgarian: { name: '保加利亚分腿蹲', target: '臀 · 股四', equip: '凳子 + 哑铃', start: 0, inc: 2, perHand: true, bodyweight: true,
    cue: '重心在前腿，后腿只负责平衡；主动屈髋，蹬地时伸膝伸髋。' },
  legPress: { name: '腿举机', target: '股四 · 臀', equip: '腿举机', start: 40, inc: 10,
    cue: '下放到膝盖约 90°，腰不离开靠背。', alt: '腿弯举机或史密斯深蹲（门店没有腿举机时）' },
  backExt: { name: '山羊挺身', target: '臀 · 腘绳 · 竖脊', equip: '罗马椅', start: 0, inc: 2.5, bodyweight: true,
    cue: '膝盖微屈不锁死，臀部发力，上身保持一体，不过度后仰。' },
  machineChest: { name: '器械推胸', target: '胸', equip: '推胸器械', start: 25, inc: 5,
    cue: '座椅高度让把手对准中胸，肩胛收紧。' },
  seatedRow: { name: '坐姿划船', target: '背', equip: '坐姿划船', start: 30, inc: 5,
    cue: '挺胸，拉到腹部，挤压肩胛。' },
};

// ---------------------------------------------------------------- 各阶段动作模板
// tech：'fail' 最后一组力竭 / 'rp' 力竭+歇5秒+5次 / 'y' Y字 10+歇5秒+力竭
const T = (ex, sets, reps, opt = {}) => ({ ex, sets, reps, ...opt });

const UPPER = [
  T('machineChest', 3, '10-12'),
  T('seatedRow', 3, '10-12'),
  T('facePull', 3, '15'),
  T('latRaise', 3, '12-15', { tech: 'rp' }),
  T('dbCurl', 3, '12', { note: '和下一个动作组成超级组：做完弯举直接做下压，再休息。' }),
  T('pushdown', 3, '12'),
];

export const TEMPLATES = [
  { // 阶段 1：基础适应
    push: [
      T('bench', 3, '10-12', { warm: '空杆 1 组 15 次' }),
      T('inclineDb', 3, '10-12'),
      T('pushdown', 3, '12-15', { tech: 'rp', note: '替代双杠臂屈伸，减少右肩前侧压力。' }),
      T('skull', 3, '12-15'),
      T('latRaise', 3, '12-15', { tech: 'rp', note: '替代 Y 字侧平举。' }),
    ],
    pull: [
      T('latPull', 3, '10-12'),
      T('neutralPull', 3, '10-12'),
      T('dbRow', 3, '10-12', { side: true }),
      T('wideRow', 3, '12-15'),
      T('cableCurl', 3, '12', { tech: 'rp' }),
      T('extRot', 2, '15', { side: true }),
    ],
    legs: [
      T('dbRdl', 3, '10-12'),
      T('goblet', 3, '12-15'),
      T('bulgarian', 3, '10', { side: true }),
      T('legPress', 3, '12-15', { tech: 'rp' }),
      T('backExt', 3, '10-12'),
    ],
    upper: UPPER,
  },
  { // 阶段 2：向原版靠拢
    push: [
      T('bench', 4, null, { scheme: [12, 10, 8, 8], warm: '空杆 1 组 15 次' }),
      T('inclineDb', 4, '10-12', { tech: 'fail' }),
      T('pushdown', 4, '12-15', { tech: 'fail' }),
      T('skull', 4, '12-15', { tech: 'fail' }),
      T('yRaise', 3, '12-15', { tech: 'y', note: '右肩疼痛 ≤3 分才做，否则换肩胛面侧平举。' }),
    ],
    pull: [
      T('sArmPull', 4, '12', { tech: 'rp', side: true }),
      T('neutralPull', 4, '8-12', { tech: 'fail' }),
      T('machineRow', 4, '10', { tech: 'rp', side: true }),
      T('wideRow', 4, '12-15'),
      T('cableCurl', 3, '12'),
      T('facePull', 2, '15'),
    ],
    legs: [
      T('slRdl', 3, '12', { side: true }),
      T('bulgarian', 3, '10', { side: true }),
      T('goblet', 3, '15'),
      T('bbRdl', 3, '12'),
      T('backExt', 3, '8-10'),
    ],
    upper: UPPER,
  },
  { // 阶段 3：原版三分化
    push: [
      T('bench', 4, null, { scheme: [8, 8, 8, 8], warm: '空杆、50% 重量各 1 组' }),
      T('inclineDb', 4, '12', { tech: 'fail' }),
      T('dips', 4, '12', { tech: 'fail', note: '右肩疼痛 >3 分就换回绳索下压。' }),
      T('skull', 4, '12-15', { tech: 'fail' }),
      T('yRaise', 3, '12-15', { tech: 'y' }),
    ],
    pull: [
      T('sArmPull', 4, '12', { tech: 'rp', side: true }),
      T('neutralPull', 4, '8-12', { tech: 'fail' }),
      T('machineRow', 4, '10', { tech: 'rp', side: true }),
      T('wideRow', 4, '12-15'),
      T('cableCurl', 3, '12'),
      T('facePull', 2, '15'),
    ],
    legs: [
      T('slRdl', 4, '12', { side: true }),
      T('bulgarian', 4, '10', { side: true }),
      T('frontSquat', 3, '12'),
      T('bbRdl', 3, '12'),
      T('backExt', 3, '8', { note: '可以抱杠铃片负重。' }),
    ],
    upper: UPPER,
  },
  { // 阶段 4：力量提升
    push: [
      T('bench', 4, null, { schemeByPhase: [[6, 6], [6, 6, 6], [6, 6, 6, 6]], warm: '空杆、50%、75% 重量各 1 组',
        note: '视频卧推路线：热身外 2 组 6 次 → 3 组 → 4 组。' }),
      T('inclineDb', 4, '8-10', { tech: 'fail' }),
      T('dips', 4, '10', { tech: 'fail' }),
      T('skull', 4, '12', { tech: 'fail' }),
      T('yRaise', 3, '12-15', { tech: 'y' }),
    ],
    pull: [
      T('neutralPull', 4, '6-8', { tech: 'fail' }),
      T('sArmPull', 4, '10', { tech: 'rp', side: true }),
      T('machineRow', 4, '8-10', { tech: 'rp', side: true }),
      T('wideRow', 4, '12'),
      T('cableCurl', 3, '10'),
      T('facePull', 2, '15'),
    ],
    legs: [
      T('frontSquat', 4, '8'),
      T('bbRdl', 4, '8'),
      T('bulgarian', 3, '8', { side: true }),
      T('slRdl', 3, '10', { side: true }),
      T('backExt', 3, '10', { note: '可以抱杠铃片负重。' }),
    ],
    upper: UPPER,
  },
];

export const BLOCKS = [
  { short: '阶段1 基础适应', name: '第 1 阶段 · 基础适应',
    goal: '学会动作、建立发力感。卧推从空杆起步，以器械和哑铃为主。',
    notes: ['暂不做双杠臂屈伸、Y 字侧平举（保护右肩）', '前 8 周不做力竭；第 9–12 周只在器械孤立动作最后一组力竭'] },
  { short: '阶段2 向原版靠拢', name: '第 2 阶段 · 向原版靠拢',
    goal: '换入视频原动作：单手钢线下拉、单手器械划船、单腿硬拉、杠铃罗马尼亚硬拉；卧推 12-10-8-8。',
    notes: ['Y 字侧平举只在右肩疼痛 ≤3 分时做', '按视频"一次进阶 / 二次进阶"使用力竭组，每个动作最多两组'] },
  { short: '阶段3 原版三分化', name: '第 3 阶段 · 原版三分化',
    goal: '执行凯圣王 · 谭成义原版动作和容量：卧推 4×8，加入双杠臂屈伸和颈前深蹲。',
    notes: ['双杠臂屈伸时右肩疼痛 >3 分就换回绳索下压', '颈前深蹲踝活动度不够可以垫高脚跟或用史密斯'] },
  { short: '阶段4 力量提升', name: '第 4 阶段 · 力量提升',
    goal: '按视频卧推路线 2×6 → 3×6 → 4×6，主项降次数、加重量。',
    notes: ['第 52 周做年度复测，记录各主项 8RM', '之后在设置里把开始日期改成新的周一，开始下一轮'] },
];

export const PRINCIPLES = [
  'RPE = 自觉用力程度，10 为力竭；RPE 8 = 做完还能再做 2 次。',
  '双进阶：同一重量先把每组做到次数上限（RPE ≤ 8），再加最小一档重量，次数回到下限。',
  '每次只改一个变量：先提强度（力竭组）→ 再加组 → 再加重量。',
  '每个动作最多两组力竭；卧推、深蹲、硬拉等自由重量复合动作不做力竭。',
  '组间休息：复合动作 2 分钟，孤立动作 60–90 秒。',
  '每 13 周一个阶段，第 13 周减载并复测。',
];

export const SHOULDER_RULES = [
  '训练中右肩疼痛不超过 3 分（满分 10）。',
  '第二天不比训练前更疼。',
  '超过就降重或换替代动作；连续两周没好转，去医院运动医学科或找康复师评估。',
  '暂不做：杠铃颈后推举 / 颈后下拉、直立划船、大重量站姿推举。',
  '每次训练都做弹力带外旋和面拉。',
  '打羽毛球的日子和推日至少隔开一天。',
];

export const WARMUP_UPPER = [
  '伟大者伸展 每侧 5 次',
  '胸椎开书式 每侧 8 次',
  '弹力带外旋 2×15（右肩重点）',
  '弹力带面拉 2×15',
  '第一个动作先用轻重量做 1–2 组',
];
export const WARMUP_LEGS = [
  '动态青蛙趴 10 次',
  '髋关节 90/90 每侧 5 次',
  '闭眼单脚平衡 每侧 30 秒',
  '泡沫轴：小腿、大腿前后、臀、阔筋膜张肌 各 30 秒',
  '伟大者伸展 + 勾脚尖拉伸腘绳 20 秒',
];
export const REST_NOTES = [
  '步行 8000 步以上',
  '髋关节 90/90 每侧 5 次',
  '胸椎开书式 每侧 8 次',
  '弹力带外旋 2×15（右肩保养）',
  '睡够 7–8 小时',
];
export const CARDIO_NOTES = [
  '坡度快走 / 椭圆机 / 单车 30 分钟',
  '强度：能说完整句子（心率约 120–140）',
  '结束后拉伸 5 分钟',
];

export const KIND_LABEL = { normal: '', fail: '力竭', rp: '力竭+歇5秒+5次', y: 'Y字 10+10', test: '复测 8RM' };

export const NUTRITION = {
  training: { label: '训练日', kcal: 2200, protein: '140–150', fat: '60–70', carbs: '230–250' },
  rest: { label: '休息 / 有氧日', kcal: 2000, protein: '140–150', fat: '60–70', carbs: '170–190' },
  basis: '按 178 cm / 75 kg / 坐办公室 / 每周 3–4 练估算：每日消耗约 2400–2500 kcal，每天缺口约 300 kcal，目标每周降 0.25–0.5 kg。',
  meals: [
    ['早餐', '2 个鸡蛋、1 杯牛奶或无糖豆浆、燕麦或全麦面包、1 份水果', '约 25 g'],
    ['午餐', '1 拳米饭、150 g 肉或鱼、2 拳蔬菜，少油少酱', '约 35 g'],
    ['练前 1–1.5 小时', '1 根香蕉，或 2 片面包 + 1 杯酸奶', '约 8 g'],
    ['练后 / 晚餐', '1–1.5 拳米饭、鸡胸 / 牛肉 / 虾 150–200 g、蔬菜', '约 40 g'],
    ['加餐', '1 勺乳清蛋白，或希腊酸奶，或 1 盒低脂牛奶', '约 25 g'],
  ],
  tips: [
    '外卖优先：轻食、潮汕牛肉、清蒸鱼、白切鸡（去皮）、日式定食。',
    '少点：盖浇饭、麻辣烫油汤、奶茶、油炸。',
    '休息日主要减碳水（少半碗到一碗米饭），蛋白质不减。',
    '每天喝水 2.5–3 升，睡 7–8 小时。',
    '训练重量连续 2 周退步：每天加 30–50 g 碳水。',
  ],
};

// ---------------------------------------------------------------- 阶段与日历
export function phaseOf(week) {
  const block = Math.min(4, Math.ceil(week / WEEKS_PER_BLOCK));
  const wib = week - (block - 1) * WEEKS_PER_BLOCK;
  const base = { block, weekInBlock: wib };
  if (wib === 13) {
    return { ...base, phase: 'deload', phaseIdx: 0, label: '减载 + 复测', rpe: 6, techStage: 0,
      desc: '组数减半、重量约 ×0.85；每次训练第一个动作做 8RM 复测（RPE 9，只测 1 组）。' };
  }
  if (block === 1) {
    if (wib <= 4) return { ...base, phase: 'acc', phaseIdx: 0, label: '学动作', rpe: 7, techStage: 0,
      desc: 'RPE 7，不追重量，重点找目标肌肉的发力感。' };
    if (wib <= 8) return { ...base, phase: 'build', phaseIdx: 1, label: '双进阶', rpe: 8, techStage: 0,
      desc: '每组都做到次数上限且 RPE ≤ 8 后，下次加最小一档重量。' };
    return { ...base, phase: 'int', phaseIdx: 2, label: '引入力竭技巧', rpe: 8, techStage: 1,
      desc: '只在器械孤立动作的最后一组做到力竭或"力竭+歇5秒+5次"；自由重量复合动作不力竭。' };
  }
  if (wib <= 4) return { ...base, phase: 'acc', phaseIdx: 0, label: '积累', rpe: 8, techStage: 0,
    desc: '常规组 RPE 8，适应新动作和新容量。' };
  if (wib <= 8) return { ...base, phase: 'build', phaseIdx: 1, label: '一次进阶', rpe: 8, techStage: 1,
    desc: '按视频一次进阶：标记动作的最后一组做到力竭。' };
  return { ...base, phase: 'int', phaseIdx: 2, label: '二次进阶', rpe: 8, techStage: 2,
    desc: '按视频二次进阶：最后两组力竭，或加一组（每个动作最多两组力竭）。' };
}

export function generateCalendar(startDate, mode = '3') {
  const start = snapToMonday(startDate);
  const days = [];
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const week = Math.floor(i / 7) + 1;
    const weekday = i % 7;
    days.push({ date: addDays(start, i), idx: i, week, weekday, type: scheduleFor(mode, week)[weekday], ...phaseOf(week) });
  }
  return days;
}

// ---------------------------------------------------------------- 单日训练内容
function applyTech(sets, tech, stage) {
  if (tech === 'rp' && stage >= 2) sets.push({ ...sets[sets.length - 1] }); // 二次进阶：加一组
  const n = Math.min(stage, 2, sets.length); // 最多两组力竭
  for (let k = 0; k < n; k++) {
    const s = sets[sets.length - 1 - k];
    s.rpe = 10;
    s.kind = tech;
    if (tech === 'y') s.reps = '10 + 歇5秒 + 力竭';
  }
}

function buildItem(it, day, isTest) {
  const ex = EXERCISES[it.ex];
  const deload = day.phase === 'deload';
  let scheme;
  if (it.schemeByPhase) scheme = it.schemeByPhase[Math.min(day.phaseIdx, 2)];
  else if (it.scheme) scheme = it.scheme;
  else scheme = Array(it.sets).fill(it.reps);

  let sets;
  if (isTest) {
    sets = [{ reps: '8', rpe: 9, kind: 'test' }];
  } else {
    if (deload) scheme = scheme.slice(0, Math.max(1, Math.ceil(scheme.length / 2)));
    sets = scheme.map((r) => ({ reps: String(r), rpe: deload ? 6 : day.rpe, kind: 'normal' }));
    const stage = ex.compound || deload ? 0 : day.techStage;
    if (it.tech && stage > 0) applyTech(sets, it.tech, stage);
  }
  return {
    key: it.ex,
    name: ex.name,
    sets,
    side: !!it.side,
    warm: isTest ? '热身后逐步加重，找到能标准完成 8 次的重量' : it.warm || '',
    note: it.note || '',
  };
}

function coreFor(type, block) {
  const plank = ['30–45 秒', '45–60 秒', '60 秒', '60 秒'][block - 1];
  if (type === 'push') return [{ name: '卷腹', sets: 3, reps: '12–15 次' }, { name: '平板支撑', sets: 3, reps: plank }];
  if (type === 'legs') return [{ name: '悬垂举腿 / 仰卧抬腿', sets: 3, reps: '10–12 次' }];
  if (type === 'upper') return [{ name: '死虫', sets: 3, reps: '每侧 8 次' }, { name: '坡度快走', sets: 1, reps: '20 分钟' }];
  return [];
}

export function sessionFor(day) {
  const t = DAY_TYPES[day.type];
  const base = { type: day.type, title: t.name, sub: t.sub, items: [], core: [], warmup: [], notes: [] };
  if (day.type === 'rest') return { ...base, notes: REST_NOTES };
  if (day.type === 'cardio') return { ...base, notes: CARDIO_NOTES };
  const tpl = TEMPLATES[day.block - 1][day.type];
  const testDay = day.phase === 'deload' && day.type !== 'upper';
  return {
    ...base,
    items: tpl.map((it, i) => buildItem(it, day, testDay && i === 0)),
    core: coreFor(day.type, day.block),
    warmup: day.type === 'legs' ? WARMUP_LEGS : WARMUP_UPPER,
  };
}

export function blockExercises(blockIdx) {
  const tpl = TEMPLATES[blockIdx];
  const names = (arr) => arr.map((it) => EXERCISES[it.ex].name);
  return { push: names(tpl.push), pull: names(tpl.pull), legs: names(tpl.legs) };
}

// ---------------------------------------------------------------- 建议重量（双进阶）
export function parseRange(str) {
  if (!str || /\+/.test(str)) return null;
  const nums = String(str).match(/\d+/g);
  if (!nums) return null;
  const v = nums.map(Number);
  return { lo: Math.min(...v), hi: Math.max(...v) };
}

/**
 * @param exKey 动作 key
 * @param day   日历中的一天（需要 phase）
 * @param lastSets 上一次该动作的记录 [{w, r, rpe, t(目标次数), k(组类型)}]
 */
export function suggestNext(exKey, day, lastSets) {
  const ex = EXERCISES[exKey];
  const r05 = (w) => Math.round(w * 2) / 2;
  const valid = (lastSets || []).filter((s) => s && s.w !== '' && s.w != null && Number.isFinite(Number(s.w)));
  if (!valid.length) return { w: ex.start, why: ex.start ? '起始参考重量，按实际调整' : '先用自重' };
  const lastW = Math.max(...valid.map((s) => Number(s.w)));
  if (day.phase === 'deload') return { w: r05(lastW * 0.85), why: '减载周：上次重量 × 0.85' };
  if (valid.every((s) => s.k === 'test')) return { w: r05(lastW * 0.85), why: '新阶段：复测 8RM × 0.85 起步' };
  const normal = valid.filter((s) => Number(s.w) === lastW && (s.k || 'normal') === 'normal' && parseRange(s.t));
  if (!normal.length) return { w: lastW, why: '保持上次重量' };
  const allTop = normal.every((s) => {
    const rg = parseRange(s.t);
    const rpeOk = s.rpe === '' || s.rpe == null || Number(s.rpe) <= 8.5;
    return Number(s.r) >= rg.hi && rpeOk;
  });
  if (allTop) return { w: r05(lastW + ex.inc), why: `上次常规组都做满且 RPE ≤ 8，加 ${ex.inc} kg` };
  const anyLow = normal.some((s) => Number(s.r) < parseRange(s.t).lo);
  return { w: lastW, why: anyLow ? '上次有组没到次数下限，保持重量' : '保持重量，把每组做到次数上限' };
}

// ---------------------------------------------------------------- 体重 / 腰围建议
export function bodyAdvice(entries, today) {
  const pick = (a, b) => entries.filter((e) => { const d = diffDays(e.date, today); return d >= a && d <= b; });
  const avg = (arr, k) => {
    const v = arr.map((e) => e[k]).filter((x) => typeof x === 'number' && Number.isFinite(x));
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
  };
  const cur = pick(0, 13);
  const prev = pick(14, 27);
  const r = { wCur: avg(cur, 'weight'), wPrev: avg(prev, 'weight'), zCur: avg(cur, 'waist'), zPrev: avg(prev, 'waist') };
  if (r.wCur == null || r.wPrev == null) {
    return { ...r, level: 'info', text: '连续记录满 4 周（每周 2–3 次空腹晨重）后，这里会给出调整建议。' };
  }
  const dW = r.wCur - r.wPrev;
  const rate = dW / 2;
  const dZ = r.zCur != null && r.zPrev != null ? r.zCur - r.zPrev : null;
  const out = (level, text) => ({ ...r, dW, dZ, rate, level, text });
  if (rate < -0.75) return out('warn', `体重每周下降约 ${(-rate).toFixed(2)} kg，偏快。每天加约 150 kcal（半碗米饭），避免掉肌肉。`);
  if (dZ != null && dZ <= -0.5) return out('ok', `腰围比前两周少 ${(-dZ).toFixed(1)} cm，重组有效，保持当前吃法。`);
  if (rate <= -0.25) return out('ok', `体重每周下降约 ${(-rate).toFixed(2)} kg，速度合适，保持。`);
  if (Math.abs(dW) < 0.3 && (dZ == null || Math.abs(dZ) < 0.5)) {
    return out('adjust', '近两周体重和腰围都没明显变化：每天少吃约 150 kcal（半碗米饭），或每天多走 2000 步。');
  }
  if (dW >= 0.3 && (dZ == null || dZ >= 0.5)) return out('adjust', '体重和腰围都在上升：每天少吃 150–200 kcal。');
  return out('info', '变化不明显，继续观察 1–2 周。');
}

// ---------------------------------------------------------------- iCalendar 导出
function icsEsc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}
function icsFold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = parts.length ? 74 : 75; // 续行开头有 1 个空格
    if (bytes + b > limit) { parts.push(cur); cur = ''; bytes = 0; }
    cur += ch;
    bytes += b;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

export function buildICS(days, { trainTime = '19:00' } = {}) {
  const [hh, mm] = trainTime.split(':').map(Number);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FitPlan//Three Split//ZH', 'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH', 'X-WR-CALNAME:三分化训练计划', 'X-WR-TIMEZONE:Asia/Shanghai'];
  for (const d of days) {
    if (d.type === 'rest') continue;
    const s = sessionFor(d);
    const dur = d.type === 'cardio' ? 30 : 70;
    const dt = d.date.replace(/-/g, '');
    const startMin = hh * 60 + mm;
    const endMin = Math.min(startMin + dur, 23 * 60 + 59);
    const t = (m) => `${dt}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`;
    const body = s.items.length
      ? s.items.map((it, i) => `${i + 1}. ${it.name}${it.side ? '（每侧）' : ''} ${it.sets.map((x) => x.reps).join(' / ')}`).join('\n')
      : s.notes.join('\n');
    lines.push('BEGIN:VEVENT', `UID:fitplan-${dt}-${d.type}@fitplan.local`, `DTSTAMP:${stamp}`,
      `DTSTART:${t(startMin)}`, `DTEND:${t(endMin)}`,
      `SUMMARY:${icsEsc(`${s.title} · 第${d.week}周 · ${d.label}`)}`,
      `DESCRIPTION:${icsEsc(`${body}\n\n${d.desc}`)}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
}
