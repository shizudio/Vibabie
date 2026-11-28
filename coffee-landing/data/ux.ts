import { l } from '../i18n/t';
import type { CtxCard, UxStep } from './types';

const USER = l('User', '用户');
export const uxSteps: UxStep[] = [
  { id: 'ux-1-wake', who: USER, title: l('Approach, the machine wakes', '靠近，机器唤醒'), body: l('The interaction bar lights up to match the ambient light.', '交互条按环境光亮起。') },
  { id: 'ux-2-cup', who: USER, title: l('Place the cup', '放好杯子'), body: l('The cup is detected and the machine is ready.', '杯位感应，机器就绪。') },
  { id: 'ux-3-select', who: USER, title: l('Choose a coffee type', '选择咖啡类别'), body: l('Espresso, pour-over, French press and more, with no parameters to set.', '意式、手冲、法压等，无需设定参数。') },
  { id: 'ux-4-adjust', who: l('Machine', '机器'), title: l('Senses and adjusts', '感知并调整'), body: l('Reads humidity and bean condition, then corrects grind, dose and water temperature.', '读取湿度与豆况，修正研磨、粉量、水温。') },
  { id: 'ux-5-serve', who: l('Both', '双方'), title: l('Take the cup, give feedback', '取杯，给出反馈'), body: l("Taste feedback is written into the next cup's parameters.", '口味反馈写入下一杯的参数。') },
];

export const ctxMedia: CtxCard[] = [
  { id: 'ctx-rainy', title: l('Humid southern rainy season', '南方梅雨季'), line: l('Damp air makes grounds clump and slows the flow.', '空气潮湿，咖啡粉易结块，流速变慢。'), sense: l('Senses · Relative humidity 85% · Powder flow drops', '感知 · 相对湿度 85% · 粉体流动性下降'), act: l('Adjusts · Grind 1 step coarser · Pre-infusion +2 s', '调整 · 研磨调粗 1 档 · 预浸延长 2 s'), alt: l('By a window in the rainy season, the machine grinding', '梅雨季窗边，咖啡机正在研磨') },
  { id: 'ctx-winter', title: l('Heated rooms in northern winter', '北方冬季暖气房'), line: l('Dry indoor air adds static, so grounds scatter easily.', '室内干燥，静电增加，咖啡粉易飞散。'), sense: l('Senses · Relative humidity 28% · Room 24 °C', '感知 · 相对湿度 28% · 室温 24 °C'), act: l('Adjusts · Grind 1 step finer · Slower powder output', '调整 · 研磨调细 1 档 · 降低出粉速度'), alt: l('The machine in a heated winter room', '冬季暖气房中的咖啡机') },
  { id: 'ctx-dawn', title: l('Low light at dawn', '清晨低光环境'), line: l('Just up, and not wanting bright light or alert sounds.', '刚起床，不希望被强光与提示音打扰。'), sense: l('Senses · Ambient light 12 lux · Time 06:40', '感知 · 环境光 12 lux · 时间 06:40'), act: l('Adjusts · Interaction bar dims · Alert sounds muted', '调整 · 交互条降低亮度 · 提示音静音'), alt: l('The interaction bar glowing softly in a dim morning kitchen', '清晨昏暗厨房中微微亮起的交互条') },
];
