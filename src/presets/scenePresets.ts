// ============================================================
//  灵感外观预设库 + Emby 媒体库常用分类文案快填模板
//  一键套用完整配色、字体、装饰、投影组合，激发封面设计灵感。
// ============================================================
import type { LookPreset } from '../types';
import {
  defaultTextFill,
  makeDefaultBgPicker,
  makeDefaultCN,
  makeDefaultDeco,
  makeDefaultEN,
  makeDefaultPosterShadow,
} from '../defaults';
import { fillFor } from '../utils/bgPicker';

export interface ScenePreset {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  preview: string;
  look: Partial<LookPreset>;
}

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

function buildPreset(
  meta: Omit<ScenePreset, 'look' | 'preview'>,
  opts: {
    picker: Partial<ReturnType<typeof makeDefaultBgPicker>>;
    cn?: Partial<ReturnType<typeof makeDefaultCN>>;
    en?: Partial<ReturnType<typeof makeDefaultEN>>;
    deco?: Partial<ReturnType<typeof makeDefaultDeco>>;
    textFill?: Partial<ReturnType<typeof defaultTextFill>>;
    shadowBlur?: number;
    posterShadow?: Partial<ReturnType<typeof makeDefaultPosterShadow>>;
  },
): ScenePreset {
  const bgPicker = { ...makeDefaultBgPicker(), ...opts.picker };
  const bgFill = fillFor(bgPicker);
  const preview =
    bgFill.mode === 'solid'
      ? bgFill.c1
      : `linear-gradient(135deg, ${bgFill.c1}, ${bgFill.c2})`;

  return {
    ...meta,
    preview,
    look: {
      version: 1,
      bgImageOn: false,
      bgPicker,
      bgFill,
      cn: { ...makeDefaultCN(), ...opts.cn },
      en: { ...makeDefaultEN(), ...opts.en },
      deco: { ...makeDefaultDeco(), ...opts.deco },
      textFill: { ...defaultTextFill(), ...opts.textFill },
      shadowBlur: opts.shadowBlur ?? 0,
      posterShadow: { ...makeDefaultPosterShadow(), ...opts.posterShadow },
    },
  };
}

export const SCENE_PRESETS: ScenePreset[] = [
  buildPreset(
    { id: 'ocean-cinema', name: '深海蓝影', subtitle: '经典海洋蓝 · 方正风雅宋', badge: '默认经典' },
    {
      picker: { mode: 'single', hue1: 217, hue2: 217, mood: 'standard', lightnessSpan: 43, angle: 90 },
      cn: { text: '电影', fontId: 'fz-fengyasong', size: 40 },
      en: { text: 'MOVIE', fontId: 'melete-ultralight', size: 10, trackPct: -10 },
      posterShadow: { enabled: true, opacity: 32, angle: 180, distance: 6, blur: 12, spread: 0 },
    },
  ),
  buildPreset(
    { id: 'cyber-neon', name: '霓虹幻夜', subtitle: '青紫双色相 · 赛博微光', badge: '科幻动漫' },
    {
      picker: { mode: 'dual', hue1: 258, hue2: 192, mood: 'rich', lightnessSpan: 48, angle: 115 },
      cn: { text: '动漫', fontId: 'douyin-sans', size: 38 },
      en: { text: 'ANIME', fontId: 'melete-light', size: 10, trackPct: 4 },
      textFill: { mode: 'gradient', gradType: 'linear', c1: '#ffffff', c2: '#9beeff', angle: 120 },
      shadowBlur: 8,
      posterShadow: { enabled: true, opacity: 40, angle: 155, distance: 7, blur: 14, spread: 1 },
    },
  ),
  buildPreset(
    { id: 'golden-classic', name: '流金岁月', subtitle: '琥珀暖调 · 典藏胶片感', badge: '华语院线' },
    {
      picker: { mode: 'dual', hue1: 24, hue2: 42, mood: 'standard', lightnessSpan: 46, angle: 105 },
      cn: { text: '华语经典', fontId: 'fz-fengyasong', size: 32 },
      en: { text: 'CLASSIC ARCHIVE', fontId: 'cormorant-garamond', size: 12, trackPct: 14, wrapWidth: 130 },
      deco: { barOn: false, lineOn: true, linePos: 'below', lineWeight: 1, colorAuto: false, color: '#ffd485' },
      textFill: { mode: 'solid', c1: '#fff6e6' },
      posterShadow: { enabled: true, opacity: 35, angle: 180, distance: 6, blur: 12, spread: 0 },
    },
  ),
  buildPreset(
    { id: 'crimson-theater', name: '绯红剧场', subtitle: '珊瑚绯红 · 现代圆体', badge: '热门剧集' },
    {
      picker: { mode: 'dual', hue1: 342, hue2: 14, mood: 'standard', lightnessSpan: 44, angle: 100 },
      cn: { text: '剧集', fontId: 'youshe-biaotiyuan', size: 42 },
      en: { text: 'TV SERIES', fontId: 'melete-regular', size: 9, trackPct: -6, wrapWidth: 120 },
      posterShadow: { enabled: true, opacity: 34, angle: 170, distance: 6, blur: 11, spread: 0 },
    },
  ),
  buildPreset(
    { id: 'emerald-earth', name: '翡翠森境', subtitle: '低饱和森林绿 · 沉静自然', badge: '纪录片' },
    {
      picker: { mode: 'single', hue1: 156, hue2: 156, mood: 'soft', lightnessSpan: 42, angle: 95 },
      cn: { text: '纪录片', fontId: 'fz-fengyasong', size: 34 },
      en: { text: 'DOCUMENTARY', fontId: 'cormorant-garamond', size: 11, trackPct: 18, wrapWidth: 130 },
      deco: { barOn: true, barWidth: 3, barGap: 4, lineOn: false, colorAuto: true },
      textFill: { mode: 'solid', c1: '#f1fbf7' },
      posterShadow: { enabled: true, opacity: 30, angle: 180, distance: 5, blur: 10, spread: 0 },
    },
  ),
  buildPreset(
    { id: 'obsidian-uhd', name: '曜石臻彩', subtitle: '深邃暗夜黑金 · 4K 杜比', badge: '4K 影院' },
    {
      picker: {
        mode: 'single',
        hue1: 225,
        hue2: 225,
        mood: 'soft',
        lightnessSpan: 34,
        angle: 125,
        customStart: '#0f131d',
        customEnd: '#2b354a',
      },
      cn: { text: '4K 影院', fontId: 'dingtalk-jinbuti', size: 34 },
      en: { text: 'DOLBY VISION', fontId: 'melete-medium', size: 9, trackPct: -5, wrapWidth: 130 },
      deco: { barOn: true, barWidth: 3, barGap: 3, colorAuto: false, color: '#f0c878' },
      textFill: { mode: 'gradient', gradType: 'linear', c1: '#fff9eb', c2: '#e8bc66', angle: 135 },
      posterShadow: { enabled: true, opacity: 50, angle: 180, distance: 8, blur: 16, spread: 1 },
    },
  ),
  buildPreset(
    { id: 'sakura-breeze', name: '樱花轻语', subtitle: '柔雾玫瑰粉 · 治愈番剧', badge: '轻柔治愈' },
    {
      picker: { mode: 'dual', hue1: 318, hue2: 348, mood: 'soft', lightnessSpan: 38, angle: 90 },
      cn: { text: '番剧', fontId: 'youshe-biaotiyuan', size: 42 },
      en: { text: 'ANIMATION', fontId: 'melete-light', size: 9, trackPct: -8, wrapWidth: 125 },
      textFill: { mode: 'solid', c1: '#ffffff' },
      posterShadow: { enabled: true, opacity: 26, angle: 180, distance: 5, blur: 10, spread: 0 },
    },
  ),
  buildPreset(
    { id: 'mist-stage', name: '星光现场', subtitle: '皇家紫调 · 音乐舞台感', badge: '综艺音乐' },
    {
      picker: { mode: 'dual', hue1: 268, hue2: 305, mood: 'standard', lightnessSpan: 45, angle: 110 },
      cn: { text: '演唱会', fontId: 'dingtalk-jinbuti', size: 36 },
      en: { text: 'LIVE CONCERT', fontId: 'melete-regular', size: 9, trackPct: -6, wrapWidth: 130 },
      shadowBlur: 6,
      posterShadow: { enabled: true, opacity: 38, angle: 180, distance: 6, blur: 14, spread: 0 },
    },
  ),
];
