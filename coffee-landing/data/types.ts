import type { L } from '../i18n/t';

export type UxStep = { id: string; who: L; title: L; body: L };
export type CtxCard = { id: string; title: L; line: L; sense: L; act: L; alt: L };
export type Scene = { id: string; n: L; mode: L; title: L; body: L; alt: L };
export type LoopStep = { n: string; title: L; who: L; kind: 'machine' | 'human' | 'both'; body: L };
export type GrindMode = {
  name: L; note: L; eyebrow: L; title: L; line: L;
  still: string; alt: L; cup: L; dose: string; size: L; fill: string; pos: string;
};
export type HeadStep = { title: L; deg: number; body: L };
export type Detail = { name: L; cap: L; still: string; alt: L };
export type ProcessImage = { src: string; alt: L; w: number; h: number; grow: number; basis: number };
