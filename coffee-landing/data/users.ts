import { l, type L } from '../i18n/t';
import type { Scene } from './types';

export const traits: L[] = [
  l('Interested in coffee, but unsure how grinding, dose and extraction relate', '对咖啡有兴趣，但不理解研磨、粉量与萃取之间的关系'),
  l('Wants reasonably consistent coffee every day', '希望每天制作出相对稳定的咖啡'),
  l('Likes the ritual of making it by hand, without too much complexity', '喜欢手工制作的仪式感，却不希望操作过于复杂'),
  l('Occasionally wants to try different beans or brewing methods', '偶尔希望尝试不同的咖啡豆或冲煮方法'),
  l('Wants a device that is both practical and good-looking, fit to stay at home long term', '希望设备兼具实用与美观，适合长期放置在家中'),
];

export const scenes: Scene[] = [
  { id: 'scene-01', n: l('Scenario 01', '场景 01'), mode: l('Espresso', '意式浓缩'), title: l('Weekday morning', '工作日早晨'), body: l('The user wants a quick Espresso or Americano. The machine analyzes and adjusts parameters automatically and completes the extraction, reducing repetitive steps.', '用户希望快速制作一杯 Espresso 或 Americano。机器自动分析并调整参数，完成浓缩咖啡萃取，减少重复操作。'), alt: l('Weekday morning: espresso scenario', '工作日早晨：意式浓缩 使用场景') },
  { id: 'scene-02', n: l('Scenario 02', '场景 02'), mode: l('Pour-over · Grinding', '手冲 · 磨豆'), title: l('Slow weekend coffee', '周末的慢咖啡时间'), body: l("The user picks pour-over mode. The machine prepares grounds at a suitable size and dose for the bean state and brewing method, and the user finishes the cup with their own dripper and kettle.", '用户选择手冲模式，机器根据豆子状态与冲煮方式准备适当粗细与粉量的咖啡粉，用户以自己的滤杯与手冲壶完成制作。'), alt: l('Slow weekend coffee: pour-over scenario', '周末的慢咖啡时间：手冲 · 磨豆 使用场景') },
  { id: 'scene-03', n: l('Scenario 03', '场景 03'), mode: l('French press · Grinding', '法压 · 磨豆'), title: l('Sharing with family and friends', '与家人朋友共享'), body: l('The user picks French press mode. The machine prepares a larger dose at a suitable coarseness, making coffee for several people easy.', '用户选择法压壶模式，机器自动准备较大粉量及适当粗细的咖啡粉，方便制作多人份咖啡。'), alt: l('Sharing with family and friends: French press scenario', '与家人朋友共享：法压 · 磨豆 使用场景') },
  { id: 'scene-04', n: l('Scenario 04', '场景 04'), mode: l('Adaptive', '自适应'), title: l('Changing conditions', '环境变化'), body: l('In the southern rainy season, heated northern winter rooms or the turn of seasons, the machine notices changes in the environment and grinding behavior and readjusts, reducing extraction drift for the same batch of beans on different days.', '南方梅雨季、北方冬季暖气房或季节交替时，机器察觉环境及研磨表现的变化并重新调整参数，减少同一批豆子在不同日期的萃取偏差。'), alt: l('Changing conditions: adaptive scenario', '环境变化：自适应 使用场景') },
];
