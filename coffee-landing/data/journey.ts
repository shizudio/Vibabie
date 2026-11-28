import { l, type L } from '../i18n/t';

export const FRAME_COUNT = 120;
/** [from frame, to frame, caption] — frame numbers are 1-based. */
export const journeyRanges: readonly [from: number, to: number, caption: L][] = [
  [1, 20, l('Cup in', '接杯')],
  [21, 50, l('Brewing', '冲煮')],
  [51, 80, l('Through the temperature\u2011controlled channel', '穿过温控通道')],
  [81, 100, l('Kept warm or cold', '保温或保冷')],
  [101, 120, l('Ready to take', '可以取杯了')],
];
