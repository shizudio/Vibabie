import { l } from '../i18n/t';
import type { ProcessImage } from './types';

// Equal-height rows: flex-grow = aspect ratio (w/h); flex-basis values are taken verbatim from the reference.
const img = (src: string, alt: ReturnType<typeof l>, w: number, h: number, grow: number, basis: number): ProcessImage => ({
  src: `/work/coffee/assets/process/${src}.jpg`, alt, w, h, grow, basis,
});

export const otherForms = [
  img('form-a', l('Hand sketch: an early coffee machine form with vertical layers', '手绘草图：纵向分层的咖啡机早期形态'), 1620, 2160, 0.75, 112),
  img('form-b', l('Annotated sketch: transparent bean hopper, interaction screen, shared grounds position and espresso brew head', '标注草图：透明豆仓、交互屏、共享接粉位与意式冲煮头'), 1425, 1629, 0.875, 131),
  img('form-c', l('Blender white-model render: a taller-bodied espresso machine', 'Blender 白模渲染：加高机身的意式咖啡机'), 1800, 1019, 1.766, 265),
  img('form-d', l('An automated coffee machine with a robotic arm fetching the cup', '机械臂取杯的自动化咖啡设备'), 1800, 1200, 1.5, 225),
];
export const futuristic = [
  img('futuristic-1', l('Futuristic coffee machine reference: pink transparent lid, one-piece rounded shell and translucent cover', '未来感咖啡机形态参考：粉色透明顶盖、一体式圆角外壳与半透明罩体'), 2000, 2655, 0.753, 240),
  img('futuristic-2', l('Futuristic appliance mood board: modular rounded corners, organic one-piece forming, fluorescent sensing light ring, height-adjustable cup rest', '未来家电造型灵感板：模块化圆角、有机一体成型、荧光感应灯圈、可调节高度杯垫'), 2000, 1206, 1.658, 530),
];
export const finalSketch = { src: '/work/coffee/assets/process/form-final.jpg', alt: l('Final form sketch: soft one-piece shell, central arched opening, transparent bean hopper and water tank on the sides', '最终形态草图：柔和的一体式外壳、中央拱形开口、两侧透明豆仓与水箱'), w: 1672, h: 941 };
export const explodedView = { src: '/work/coffee/assets/process/exploded.jpg', alt: l('Exploded view: lid, burr grinding assembly, temperature-controlled boiler, one-piece shell, portafilter, side bean hopper and water tank, tray and base laid out in layers', '爆炸图：顶盖、锥刀研磨组件、温控锅炉、一体外壳、冲煮手柄、两侧豆仓与水箱、托盘与底座分层展开'), w: 2000, h: 1500 };
