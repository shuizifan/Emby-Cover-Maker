import { makeDefaultBgPicker } from '../defaults';
import { fillToCss } from '../render/fill';
import type { BgPickerState } from '../types';
import { fillFor } from '../utils/bgPicker';

export interface MediaTitleTemplate {
  id: string;
  cn: string;
  en: string;
}

export const MEDIA_TITLE_TEMPLATES: MediaTitleTemplate[] = [
  { id: 'movie', cn: '电影', en: 'MOVIE' },
  { id: 'tv', cn: '剧集', en: 'TV SERIES' },
  { id: 'anime', cn: '动漫', en: 'ANIME' },
  { id: 'doc', cn: '纪录片', en: 'DOCUMENTARY' },
  { id: 'variety', cn: '综艺', en: 'VARIETY' },
  { id: 'concert', cn: '演唱会', en: 'CONCERT' },
  { id: 'uhd', cn: '4K 臻彩', en: '4K ULTRA HD' },
  { id: 'chinese', cn: '华语院线', en: 'CHINESE CINEMA' },
  { id: 'western', cn: '欧美剧场', en: 'HOLLYWOOD' },
  { id: 'family', cn: '少儿家庭', en: 'FAMILY & KIDS' },
];

function backgroundPreset(id: string, name: string, settings: Partial<BgPickerState>) {
  const picker = { ...makeDefaultBgPicker(), ...settings };
  return { id, name, picker, preview: fillToCss(fillFor(picker)) };
}

export const SCENE_PRESETS = [
  backgroundPreset('ocean-cinema', '深海蓝影', {}),
  backgroundPreset('cyber-neon', '霓虹幻夜', {
    mode: 'dual', hue1: 258, hue2: 192, mood: 'rich', lightnessSpan: 48, angle: 115,
  }),
  backgroundPreset('golden-classic', '流金岁月', {
    mode: 'dual', hue1: 24, hue2: 42, lightnessSpan: 46, angle: 105,
  }),
  backgroundPreset('crimson-theater', '绯红剧场', {
    mode: 'dual', hue1: 342, hue2: 14, lightnessSpan: 44, angle: 100,
  }),
  backgroundPreset('emerald-earth', '翡翠森境', {
    hue1: 156, hue2: 156, mood: 'soft', lightnessSpan: 42, angle: 95,
  }),
  backgroundPreset('obsidian-uhd', '曜石臻彩', {
    hue1: 225, hue2: 225, mood: 'soft', lightnessSpan: 34, angle: 125,
    customStart: '#0f131d', customEnd: '#2b354a',
  }),
  backgroundPreset('sakura-breeze', '樱花轻语', {
    mode: 'dual', hue1: 318, hue2: 348, mood: 'soft', lightnessSpan: 38,
  }),
  backgroundPreset('mist-stage', '星光现场', {
    mode: 'dual', hue1: 268, hue2: 305, lightnessSpan: 45, angle: 110,
  }),
];
