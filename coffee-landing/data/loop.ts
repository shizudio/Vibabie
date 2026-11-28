import { l } from '../i18n/t';
import type { LoopStep } from './types';

const MACHINE = l('Machine', '机器');
export const loopSteps: LoopStep[] = [
  { n: '01', title: l('Sense', '感知'), who: MACHINE, kind: 'machine', body: l('Collects indirect signals from the environment, the beans and the grinding process.', '采集环境、豆子与研磨过程中的间接信号。') },
  { n: '02', title: l('Estimate', '估计'), who: MACHINE, kind: 'machine', body: l('Combines the signals to infer ingredient and brewing state.', '综合信号推测原料与冲煮状态。') },
  { n: '03', title: l('Adjust', '调整'), who: MACHINE, kind: 'machine', body: l('Sets grind, dose, water temperature and extraction parameters.', '设定研磨、粉量、水温与萃取参数。') },
  { n: '04', title: l('Feedback', '反馈'), who: l('Person', '人'), kind: 'human', body: l('Gives a simple rating or voice description after tasting.', '品尝后给出简单评价或语音描述。') },
  { n: '05', title: l('Optimize', '优化'), who: l('Person + machine', '人机协同'), kind: 'both', body: l('Proposes one reversible suggestion, and the user decides.', '提出一项可撤回的建议，由用户决定。') },
];
