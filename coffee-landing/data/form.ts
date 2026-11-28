import { l } from '../i18n/t';
import type { Detail } from './types';

export const details: Detail[] = [
  { name: l('One-piece shell', '一体壳体'), cap: l('One continuous curve runs from the top surface down to the base, with no visible seams or screws.', '顺着一道连续的曲线从顶面落到底座，没有可见的接缝与螺丝。'), still: 'cmf-body', alt: l('Front of the one-piece rounded body, with transparent bean hopper and water tank on the sides', '一体式圆角机身正面，两侧透明豆仓与水箱') },
  { name: l('Matte warm gray', '哑光暖灰'), cap: l("A soft matte feel that doesn't reflect light, so it sits quietly in the home.", '柔和的哑光触感，不反光，放在家里不抢眼。'), still: 'cmf-matte', alt: l('Macro of the matte warm gray material at a body corner', '哑光暖灰机身转角的材质微距') },
  { name: l('Champagne copper', '香槟铜'), cap: l('Metal is used only where the hand touches: the handle and the trim.', '金属只用在手会碰到的地方：手柄与饰边。'), still: 'cmf-copper', alt: l('Close-up of the brushed champagne-copper handle', '香槟铜色拉丝金属手柄特写') },
  { name: l('Amber glass', '琥珀玻璃'), cap: l('Beans and water level are visible at a glance, and light passing through the amber glass adds a little warmth to the body.', '豆子与水位一眼可见，光穿过琥珀色玻璃，给机身一点暖意。'), still: 'cmf-glass', alt: l('Coffee beans in the amber glass hopper', '琥珀色玻璃豆仓中的咖啡豆') },
];
