import { l } from '../i18n/t';
import type { HeadStep } from './types';

export const headSteps: HeadStep[] = [
  { title: l('Grinding, powder drops', '研磨落粉'), deg: 0, body: l('The valve disc turns to the powder port and the water path closes. Powder falls through the powder path into the portafilter or grounds container, and a distribution ring in the outlet head levels the powder bed.', '阀盘转至粉口，水路关闭。咖啡粉经粉道落入手柄或接粉容器，出口头内的布粉环使粉层均匀。') },
  { title: l('Switch and seal', '切换密封'), deg: 90, body: l('After grinding, the valve disc rotates and a sealing plate closes the powder path, keeping steam from flowing back in and clumping the powder.', '研磨结束后阀盘旋转，粉道被密封盖板关闭，避免蒸汽倒灌进入粉道导致结块。') },
  { title: l('Water in, extraction', '注水萃取'), deg: 180, body: l('The water port lines up with the shower screen, and hot water from the boiler is spread evenly through it onto the powder bed to complete extraction.', '水口对准分水网，温控锅炉中的热水经分水网均匀注入粉层，完成萃取。') },
  { title: l('Purge and clean', '吹扫清洁'), deg: 270, body: l('After extraction, airflow blows leftover powder out of the powder path, a little hot water rinses the shower screen, and both paths return to standby.', '萃取后气流吹扫粉道残粉，少量热水冲洗分水网，两路均回到待机状态。') },
];

/** Visual state of the diagram for the active step index. */
export function headVisual(i: number) {
  return {
    chuteColor: i === 3 ? '#BDBAB3' : '#5B4636',
    chuteO: i === 0 || i === 3 ? 1 : 0,
    waterO: i === 2 || i === 3 ? 1 : 0,
    outO: i === 1 ? 0 : 1,
    outColor: i === 0 ? '#5B4636' : i === 2 ? '#E2A35C' : '#BDBAB3',
    grinderBg: i === 0 ? '#F4EDE6' : '#FFFFFF',
    boilerBg: i === 2 ? '#FBF0E3' : '#FFFFFF',
    headGlow: i === 2 ? 10 : 0,
    bedH: i === 0 ? '55%' : i === 3 ? '0%' : '60%',
    bedLabel: i === 3 ? '#1A1A19' : '#FFFFFF',
  };
}
