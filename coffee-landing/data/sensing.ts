import { l, type L } from '../i18n/t';

/** Example sensor inputs (illustrative values). Cards 0–3 each drive one output; card 4 is an in-brew signal. */
export const senseCards: { label: L; value: L }[] = [
  { label: l('Ambient temperature · Relative humidity', '环境温度 · 相对湿度'), value: l('26 °C · 68%', '26 °C · 68%') },
  { label: l('Roast / opening date (user input)', '烘焙 / 开封日期（用户输入）'), value: l('Day 9 / Day 3', '第 9 天 / 第 3 天') },
  { label: l('Motor load · Grind time', '电机负载 · 研磨时间'), value: l('High · 9.2 s', '偏高 · 9.2 s') },
  { label: l('Powder flow behavior', '咖啡粉流动表现'), value: l('Slight clumping', '轻微结块') },
  { label: l('Pre-infusion flow · Pressure', '预浸流量 · 压力'), value: l('1.4 ml/s · 3 bar', '1.4 ml/s · 3 bar') },
];

/**
 * Output parameters (illustrative values). Stage k (1–4) applies the parameter of link k−1: it moves from `from` to `to`.
 * Stage 0 is the baseline, stage 4 the settled result.
 */
export const senseParams = [
  { label: l('Grind size', '研磨粗细'), from: 14, to: 12, digits: 0, unit: l('steps', '档') },
  { label: l('Dose', '粉量'), from: 18, to: 18.6, digits: 1, unit: l('g', 'g') },
  { label: l('Water temp', '水温'), from: 92, to: 93.5, digits: 1, unit: l('°C', '°C') },
  { label: l('Extraction time', '萃取时间'), from: 25, to: 28, digits: 0, unit: l('s', 's') },
];

/** Stage 0 plus one stage per parameter. */
export const senseStageCount = senseParams.length + 1;

/**
 * Which input drives which output at each stage (stage k uses link k−1). Example mapping for the demo only:
 * humidity → grind, open date → water temperature, motor load → dose, powder flow → extraction time.
 */
export const senseLinks = [
  { input: 0, param: 0 },
  { input: 1, param: 2 },
  { input: 2, param: 1 },
  { input: 3, param: 3 },
];
