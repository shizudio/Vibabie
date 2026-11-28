import { l, type L } from '../i18n/t';

// Copy for the product landing. One idea per section. The single concept line lives in `conceptNotice`.

export function siteNav(prefix: '' | '/'): { href: string; label: L }[] {
  return [
    { href: `${prefix}#brewing`, label: l('Experience', '体验') },
    { href: `${prefix}#design`, label: l('Design', '设计') },
    { href: '#inside', label: l('Inside', '设计背后') },
  ];
}

export const hero = {
  line1: l('Your morning ritual.', '你的晨间仪式。'),
  line2: l('Less guesswork.', '少一点猜测。'),
  intro: l('It adjusts the settings. You stay involved.', '它调整参数，你始终参与。'),
  explore: l('Explore', '了解'),
  watch: l('Watch the film', '观看影片'),
  film: l('SHIZUDIO coffee machine: the full film', 'SHIZUDIO 咖啡机完整影片'),
};

const YOU = l('You', '你');
export const brewing = {
  line: l('You make the coffee.', '咖啡由你来做。'),
  steps: [
    { who: YOU, machine: false, title: l('Choose your coffee.', '选择你的咖啡。'), body: l('Espresso, pour\u2011over, or French press.', '意式、手冲或法压。'), still: 'wake-clean', alt: l('The machine waking as someone walks up to it', '有人走近，咖啡机随之唤醒') },
    { who: l('SHIZUDIO', 'SHIZUDIO'), machine: true, title: l('It shows the settings.', '它给出设置。'), body: l('Grind, dose, and water temperature.', '研磨、粉量与水温。'), still: 'ux-4-adjust', alt: l("The machine's screen showing its adjusted settings", '机器屏幕显示调整后的设置') },
    { who: YOU, machine: false, title: l('You brew the shot.', '由你来萃取。'), body: l('Then taste the cup.', '然后品尝这一杯。'), still: 'ux-2-cup', alt: l('A hand on the brew handle, cup in place', '手扶冲煮手柄，杯子已就位') },
  ],
};

export const adaptive = {
  line: l('A familiar cup.', '一杯依旧熟悉。'),
  conditions: [
    { id: 'ctx-rainy', name: l('Rainy season', '梅雨季'), line: l('Grind one step coarser.', '研磨调粗一档。'), alt: l('The machine grinding by a window in the rainy season', '梅雨季窗边，咖啡机正在研磨') },
    { id: 'ctx-winter', name: l('Heated winter room', '冬季暖气房'), line: l('Grind one step finer.', '研磨调细一档。'), alt: l('The machine in a heated winter room', '冬季暖气房中的咖啡机') },
    { id: 'ctx-dawn', name: l('Early morning', '清晨'), line: l('A quieter, dimmer bar.', '交互条更暗、更安静。'), alt: l('The interaction bar glowing softly in a dim morning kitchen', '清晨昏暗厨房中微微亮起的交互条') },
  ],
};

export const methods = {
  line: l('Three ways from one grinder.', '一台磨豆机，三种冲煮。'),
  modes: [
    { id: 'espresso', name: l('Espresso', '意式浓缩'), line: l('Brewed on the machine.', '在机器上萃取。'), still: 'dock', alt: l('An espresso being made on the machine', '在机器上制作一杯意式浓缩') },
    { id: 'pourover', name: l('Pour\u2011over', '手冲'), line: l('Grounds only. You brew beside it.', '只出粉，你在一旁手冲。'), still: 'scene-02', alt: l('Pour-over brewed with a kettle and dripper beside the machine', '在机器旁用手冲壶和滤杯冲煮') },
    { id: 'press', name: l('French press', '法压'), line: l('A coarser dose, in your press.', '较粗的粉，用法压壶冲。'), still: 'scene-03', alt: l('A French press shared at the table, the machine behind', '餐桌上分享的法压壶，机器在一旁') },
  ],
};

export const preferences = {
  line: l('A little feedback.', '一点反馈。'),
};

export const design = {
  title: l('Every curve, considered.', '每一道曲线，都经过推敲。'),
  hero: { still: 'front-full', alt: l('The full machine from the front, on a pale ground', '浅色背景前的完整机身正面'), cap: l('One continuous shell, from the top surface down to the base.', '一道连续的曲面，从顶面一直落到底座。') },
};

export const inside = {
  title: l('Inside the idea.', '设计背后。'),
  intro: l('Research, form, and the mechanisms.', '研究、形态，以及机构。'),
  parts: l('Exploded view.', '爆炸图。'),
};

export const closing = {
  title: l('Make room for a better morning.', '为更好的早晨，留一个位置。'),
  alt: l('The machine on a table by a rainy window', '雨天窗边桌上的咖啡机'),
};

/** The only place the page says this is a design concept. */
export const conceptNotice = l(
  'SHIZUDIO is a design concept. Proposed features have not been engineering\u2011validated.',
  'SHIZUDIO 是一个设计概念，所示功能尚未经过工程验证。',
);
