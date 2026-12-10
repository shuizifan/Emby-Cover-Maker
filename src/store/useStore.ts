// ============================================================
//  状态仓库（zustand）V2 · Liquid Glass Spatial Studio
//  原则不变：参数互不依赖，无隐式派生（唯一锁死：海报高 = 宽 × 1.5）。
//  文字模型：中文标题(cn) / 英文标题(en) 各自独立 + 英文装饰(deco)。
// ============================================================
import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
import type {
  BgPickerState,
  Column,
  DecoConfig,
  DitherMode,
  DrawableImage,
  ExportScale,
  FillValue,
  LookPreset,
  PosterAsset,
  PosterShadowConfig,
  RenderState,
  RenderTitle,
  StageViewMode,
  TabId,
  TitleConfig,
  UiTheme,
  UiMode,
} from '../types';
import {
  DEFAULTS,
  defaultBgFill,
  defaultTextFill,
  makeDefaultBgPicker,
  makeDefaultCN,
  makeDefaultColumn,
  makeDefaultColumns,
  makeDefaultDeco,
  makeDefaultEN,
  makeDefaultPosterShadow,
} from '../defaults';
import { fontFamilyOf } from '../fonts/registry';
import { frameCount } from '../export/frameMath';
import { ensureTitleFonts } from '../fonts/loadFonts';
import { notifyFontsChanged } from '../render/textOverlay';
import { fillFor, reconcilePicker } from '../utils/bgPicker';
import { releasePoster } from '../utils/imageLoad';
import { getPreviewTick } from '../utils/previewClock';
import { sanitizeLook, sanitizePersisted, type PersistedData } from './sanitize';

export type ExportStatusKind = 'idle' | 'working' | 'ok' | 'error';

export interface LastExportMeta {
  bytes: number;
  frames: number;
  width: number;
  height: number;
  fileName: string;
}

interface ScalarState {
  uiTheme: UiTheme;
  uiMode: UiMode;
  width: number;
  height: number;
  duration: number;
  fps: number;
  tiltDeg: number;
  pivotXPct: number;
  pivotYPct: number;
  cols: number;
  textAreaWidth: number;
  colGap: number;
  posterWidth: number;
  posterRadius: number;
  bgImageOn: boolean;
  showText: boolean;
  shadowBlur: number;
  dragTitles: boolean;
  dither: DitherMode;
  quality: number;
  exportScale: ExportScale;
  globalPalette: boolean;
  activeTab: TabId;
  showPivot: boolean;
  previewNonce: number;

  // 空间工作台扩展交互状态（非渲染参数）
  stageView: StageViewMode;
  showGuides: boolean;
  ambientGlow: boolean;
  previewPlaying: boolean;
  scrubFrame: number | null;
  exportFileName: string;
}

interface StoreState extends ScalarState {
  bgPicker: BgPickerState;
  bgFill: FillValue;
  textFill: FillValue;
  posterShadow: PosterShadowConfig;
  cn: TitleConfig;
  en: TitleConfig;
  deco: DecoConfig;
  columns: Column[];
  postersByCol: (PosterAsset | null)[][];
  bgImage: DrawableImage | null;

  exportBusy: boolean;
  exportStatus: string;
  exportStatusKind: ExportStatusKind;
  exportProgress: number;
  exportPhase: 'idle' | 'render' | 'encode';
  lastExportUrl: string | null;
  lastExportMeta: LastExportMeta | null;

  setField: <K extends keyof ScalarState>(key: K, value: ScalarState[K]) => void;
  setCols: (n: number) => void;
  setColumnField: <K extends keyof Column>(col: number, key: K, value: Column[K]) => void;
  /** 批量同步第 1 列的海报数与上下间距到所有活动列 */
  syncColumnsFromFirst: () => void;
  /** 批量设置所有活动列滚动方向 */
  applyColumnDirectionPattern: (pattern: 'alt-up' | 'alt-down' | 'all-up' | 'all-down') => void;
  /** 背景面板改动：同步写入面板状态、bgImageOn，非图片模式下按公式生成 bgFill */
  setBgPicker: (next: BgPickerState) => void;
  setTextFill: (patch: Partial<FillValue>) => void;
  setPosterShadow: (patch: Partial<PosterShadowConfig>) => void;
  setTitleField: <K extends keyof TitleConfig>(which: 'cn' | 'en', key: K, value: TitleConfig[K]) => void;
  resetTitleOffsets: () => void;
  resetPivot: () => void;
  setDeco: (patch: Partial<DecoConfig>) => void;
  setBgImage: (img: DrawableImage | null) => void;

  uploadToSlot: (globalIndex: number, poster: PosterAsset) => void;
  /** 按顺序填空槽，返回溢出丢弃的张数 */
  uploadBatch: (posters: PosterAsset[], replaceDemos?: boolean) => number;
  /** 一键生成电影感示例海报填入空槽（或替换全部），返回实际填入张数 */
  fillDemoPosters: (overwriteAll?: boolean) => Promise<number>;
  removePoster: (globalIndex: number) => void;
  swapPosters: (a: number, b: number) => void;
  shufflePosters: () => void;
  clearAllPosters: () => void;

  togglePreviewPlay: () => void;
  stepPreviewFrame: (delta: number) => void;
  restartPreview: () => void;
  resetAll: () => void;
  runExport: () => Promise<void>;

  getLook: () => LookPreset;
  /** 应用导入的外观（任意 JSON，内部校验）；文件无可用字段时抛错 */
  applyLook: (raw: unknown) => void;

  getRenderState: () => RenderState;
}

export interface FillState {
  total: number;
  filled: number;
  missing: number;
  /** 所有槽位填满才允许导出（手册 §7） */
  complete: boolean;
}

/** 槽位填充统计：工具栏 / 导出面板 / 海报面板共用（对象结果配合 useShallow 订阅） */
export function selectFillState(s: Pick<StoreState, 'cols' | 'columns' | 'postersByCol'>): FillState {
  let total = 0;
  let filled = 0;
  for (let c = 0; c < s.cols; c++) {
    total += s.columns[c]?.count ?? 0;
    for (const p of s.postersByCol[c] ?? []) if (p) filled++;
  }
  return { total, filled, missing: total - filled, complete: total > 0 && filled === total };
}

const STORAGE_KEY = 'dynamic-cover-tool:v1';
/** 持久化格式版本：0 = 旧版直接存参数对象，1 = persist 中间件的 { state, version } */
const STORAGE_VERSION = 1;
/** 写盘节流：拖滑块、导出进度会高频 set，合并成最多每 300ms 一次写入 */
const PERSIST_THROTTLE_MS = 300;

function createThrottledStorage(): PersistStorage<PersistedData> | undefined {
  if (typeof window === 'undefined') return undefined;
  let pending: { name: string; value: StorageValue<PersistedData> } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastWritten = '';

  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!pending) return;
    const { name, value } = pending;
    pending = null;
    try {
      const text = JSON.stringify(value);
      if (text !== lastWritten) {
        window.localStorage.setItem(name, text);
        lastWritten = text;
      }
    } catch {
      // 配额满 / 隐私模式写入失败：忽略，外观仍可手动导出
    }
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  return {
    getItem: (name) => {
      try {
        const text = window.localStorage.getItem(name);
        if (!text) return null;
        lastWritten = text;
        const parsed: unknown = JSON.parse(text);
        const wrapped = typeof parsed === 'object' && parsed !== null && 'state' in parsed && 'version' in parsed;
        return wrapped ? (parsed as StorageValue<PersistedData>) : { state: parsed as PersistedData, version: 0 };
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      pending = { name, value };
      if (timer === undefined) timer = setTimeout(flush, PERSIST_THROTTLE_MS);
    },
    removeItem: (name) => {
      pending = null;
      try {
        window.localStorage.removeItem(name);
      } catch {
        /* ignore */
      }
    },
  };
}

function persistedSnapshot(s: StoreState): PersistedData {
  return {
    uiTheme: s.uiTheme,
    uiMode: s.uiMode,
    width: s.width,
    height: s.height,
    duration: s.duration,
    fps: s.fps,
    tiltDeg: s.tiltDeg,
    pivotXPct: s.pivotXPct,
    pivotYPct: s.pivotYPct,
    cols: s.cols,
    textAreaWidth: s.textAreaWidth,
    colGap: s.colGap,
    posterWidth: s.posterWidth,
    posterRadius: s.posterRadius,
    showText: s.showText,
    shadowBlur: s.shadowBlur,
    dragTitles: s.dragTitles,
    dither: s.dither,
    quality: s.quality,
    exportScale: s.exportScale,
    globalPalette: s.globalPalette,
    activeTab: s.activeTab,
    showPivot: s.showPivot,
    bgPicker: s.bgPicker,
    bgFill: s.bgFill,
    textFill: s.textFill,
    posterShadow: s.posterShadow,
    cn: s.cn,
    en: s.en,
    deco: s.deco,
    columns: s.columns,
  };
}

/** 全部默认参数（恢复默认与首次打开共用） */
function defaultData(): Omit<PersistedData, 'uiTheme' | 'uiMode' | 'activeTab'> {
  return {
    width: DEFAULTS.width,
    height: DEFAULTS.height,
    duration: DEFAULTS.duration,
    fps: DEFAULTS.fps,
    tiltDeg: DEFAULTS.tiltDeg,
    pivotXPct: DEFAULTS.pivotXPct,
    pivotYPct: DEFAULTS.pivotYPct,
    cols: DEFAULTS.cols,
    textAreaWidth: DEFAULTS.textAreaWidth,
    colGap: DEFAULTS.colGap,
    posterWidth: DEFAULTS.posterWidth,
    posterRadius: DEFAULTS.posterRadius,
    showText: DEFAULTS.showText,
    shadowBlur: DEFAULTS.shadowBlur,
    dragTitles: DEFAULTS.dragTitles,
    dither: DEFAULTS.dither,
    quality: DEFAULTS.quality,
    exportScale: DEFAULTS.exportScale,
    globalPalette: DEFAULTS.globalPalette,
    showPivot: DEFAULTS.showPivot,
    bgPicker: makeDefaultBgPicker(),
    bgFill: defaultBgFill(),
    textFill: defaultTextFill(),
    posterShadow: makeDefaultPosterShadow(),
    cn: makeDefaultCN(),
    en: makeDefaultEN(),
    deco: makeDefaultDeco(),
    columns: makeDefaultColumns(),
  };
}

type Slots = (PosterAsset | null)[];

const emptySlots = (columns: Column[]): Slots[] => columns.map((c) => new Array<PosterAsset | null>(c.count).fill(null));

/** 调整槽位数；被截掉的海报释放缩略图 */
function resizeSlots(arr: Slots, len: number): Slots {
  arr.slice(len).forEach(releasePoster);
  const next = arr.slice(0, len);
  while (next.length < len) next.push(null);
  return next;
}

const releaseAll = (postersByCol: Slots[]) => postersByCol.forEach((arr) => arr.forEach(releasePoster));

function locate(globalIndex: number, columns: Column[], cols: number): { col: number; i: number } | null {
  if (globalIndex < 0) return null;
  let base = 0;
  for (let c = 0; c < cols && c < columns.length; c++) {
    const n = columns[c].count;
    if (globalIndex < base + n) return { col: c, i: globalIndex - base };
    base += n;
  }
  return null;
}

function toRenderTitle(t: TitleConfig): RenderTitle {
  const { fontId, ...rest } = t;
  return { ...rest, family: fontFamilyOf(fontId) };
}

function sanitizeExportName(raw: string, cnText: string, w: number, h: number): string {
  const cleaned = raw.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\.gif$/i, '');
  if (cleaned) return cleaned;
  const tag = cnText.trim().replace(/[\\/:*?"<>|\s]+/g, '-') || 'cover';
  return `emby_${tag}_${w}x${h}`;
}

const initialData = defaultData();

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...initialData,
      uiTheme: DEFAULTS.uiTheme,
      uiMode: DEFAULTS.uiMode,
      activeTab: DEFAULTS.activeTab,
      bgImageOn: false,
      previewNonce: 0,
      stageView: 'fit',
      showGuides: false,
      ambientGlow: true,
      previewPlaying: true,
      scrubFrame: null,
      exportFileName: '',

      postersByCol: emptySlots(initialData.columns),
      bgImage: null,

      exportBusy: false,
      exportStatus: '实时无缝循环预览中',
      exportStatusKind: 'idle',
      exportProgress: 0,
      exportPhase: 'idle',
      lastExportUrl: null,
      lastExportMeta: null,

      setField: (key, value) => set({ [key]: value } as Partial<ScalarState>),

      setCols: (n) => {
        const next = Math.max(1, Math.min(6, Math.round(n)));
        const { columns, postersByCol } = get();
        const cols = columns.slice();
        const posters = postersByCol.slice();
        while (cols.length < next) {
          const idx = cols.length;
          const def = makeDefaultColumn(idx);
          cols.push(def);
          posters.push(new Array<PosterAsset | null>(def.count).fill(null));
        }
        set({ cols: next, columns: cols, postersByCol: posters });
      },

      setColumnField: (col, key, value) => {
        const { columns, postersByCol } = get();
        if (col < 0 || col >= columns.length) return;
        const cols = columns.slice();
        cols[col] = { ...cols[col], [key]: value };
        let posters = postersByCol;
        if (key === 'count') {
          posters = postersByCol.slice();
          posters[col] = resizeSlots(posters[col] ?? [], value as number);
        }
        set({ columns: cols, postersByCol: posters });
      },

      syncColumnsFromFirst: () => {
        const { cols, columns, postersByCol } = get();
        const first = columns[0];
        if (!first) return;
        const nextCols = columns.slice();
        const nextPosters = postersByCol.slice();
        for (let c = 1; c < cols && c < nextCols.length; c++) {
          nextCols[c] = { ...nextCols[c], count: first.count, gap: first.gap };
          nextPosters[c] = resizeSlots(nextPosters[c] ?? [], first.count);
        }
        set({ columns: nextCols, postersByCol: nextPosters });
      },

      applyColumnDirectionPattern: (pattern) => {
        const { cols, columns } = get();
        const nextCols = columns.slice();
        for (let c = 0; c < cols && c < nextCols.length; c++) {
          const dir =
            pattern === 'all-up'
              ? -1
              : pattern === 'all-down'
                ? 1
                : pattern === 'alt-up'
                  ? c % 2 === 0
                    ? -1
                    : 1
                  : c % 2 === 0
                    ? 1
                    : -1;
          nextCols[c] = { ...nextCols[c], direction: dir };
        }
        set({ columns: nextCols });
      },

      setBgPicker: (next) =>
        set(next.mode === 'image' ? { bgPicker: next, bgImageOn: true } : { bgPicker: next, bgImageOn: false, bgFill: fillFor(next) }),
      setTextFill: (patch) => set((st) => ({ textFill: { ...st.textFill, ...patch } })),
      setPosterShadow: (patch) => set((st) => ({ posterShadow: { ...st.posterShadow, ...patch } })),
      setTitleField: (which, key, value) =>
        set((st) => ({ [which]: { ...st[which], [key]: value } } as Partial<StoreState>)),
      resetTitleOffsets: () =>
        set((st) => ({
          cn: { ...st.cn, offsetX: 0, offsetY: 0 },
          en: { ...st.en, offsetX: 0, offsetY: 0 },
        })),
      resetPivot: () => set({ pivotXPct: DEFAULTS.pivotXPct, pivotYPct: DEFAULTS.pivotYPct }),
      setDeco: (patch) => set((st) => ({ deco: { ...st.deco, ...patch } })),
      setBgImage: (img) => set({ bgImage: img }),

      uploadToSlot: (globalIndex, poster) => {
        const { columns, postersByCol, cols } = get();
        const loc = locate(globalIndex, columns, cols);
        if (!loc) {
          releasePoster(poster);
          return;
        }
        releasePoster(postersByCol[loc.col][loc.i]);
        set({
          postersByCol: postersByCol.map((arr, i) =>
            i === loc.col ? arr.map((p, j) => (j === loc.i ? poster : p)) : arr,
          ),
        });
      },

      uploadBatch: (imgs, replaceDemos = false) => {
        const { columns, postersByCol, cols } = get();
        const posters = postersByCol.map((arr) => arr.slice());
        const empty = [];
        const demos = [];
        for (let col = 0; col < cols; col++) {
          for (let i = 0; i < columns[col].count; i++) {
            const asset = posters[col][i];
            if (!asset) empty.push({ col, i });
            else if (asset.demo) demos.push({ col, i });
          }
        }
        const targets = [...empty, ...demos];
        let added = 0;
        for (const img of imgs) {
          const loc = targets[added];
          if (!loc || (img.demo && posters[loc.col][loc.i] && !replaceDemos)) {
            releasePoster(img);
            continue;
          }
          releasePoster(posters[loc.col][loc.i]);
          posters[loc.col][loc.i] = img;
          added++;
        }
        if (added) set({ postersByCol: posters });
        return imgs.length - added;
      },

      fillDemoPosters: async (overwriteAll = false) => {
        const s = get();
        const { missing } = selectFillState(s);
        const demoCount = s.postersByCol.slice(0, s.cols).flat().filter((p) => p?.demo).length;
        const need = missing + (overwriteAll ? demoCount : 0);
        if (need <= 0) return 0;
        const { generateDemoPosters } = await import('../utils/demoPosters');
        const demos = await generateDemoPosters(need, overwriteAll ? Math.floor(Math.random() * 15) : s.cols);
        if (get().postersByCol !== s.postersByCol) {
          demos.forEach(releasePoster);
          return 0;
        }
        const overflow = get().uploadBatch(demos, overwriteAll);
        return demos.length - overflow;
      },

      removePoster: (globalIndex) => {
        const { columns, postersByCol, cols } = get();
        const loc = locate(globalIndex, columns, cols);
        if (!loc) return;
        releasePoster(postersByCol[loc.col][loc.i]);
        set({
          postersByCol: postersByCol.map((arr, i) =>
            i === loc.col ? arr.map((p, j) => (j === loc.i ? null : p)) : arr,
          ),
        });
      },

      swapPosters: (a, b) => {
        const { columns, postersByCol, cols } = get();
        const la = locate(a, columns, cols);
        const lb = locate(b, columns, cols);
        if (!la || !lb) return;
        const posters = postersByCol.map((arr) => arr.slice());
        const tmp = posters[la.col][la.i];
        posters[la.col][la.i] = posters[lb.col][lb.i];
        posters[lb.col][lb.i] = tmp;
        set({ postersByCol: posters });
      },

      shufflePosters: () => {
        const { postersByCol, cols } = get();
        const filled = postersByCol.slice(0, cols).flatMap((arr) => arr.filter(Boolean)) as PosterAsset[];
        for (let i = filled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [filled[i], filled[j]] = [filled[j], filled[i]];
        }
        let cursor = 0;
        set({
          postersByCol: postersByCol.map((arr, col) =>
            col >= cols ? arr : arr.map((p) => (p ? filled[cursor++] : null)),
          ),
        });
      },

      clearAllPosters: () => {
        const { postersByCol } = get();
        releaseAll(postersByCol);
        set({ postersByCol: postersByCol.map((arr) => arr.map(() => null)) });
      },

      togglePreviewPlay: () => {
        const s = get();
        if (s.previewPlaying) {
          set({ previewPlaying: false, scrubFrame: getPreviewTick().frame });
        } else {
          set({ previewPlaying: true, scrubFrame: null });
        }
      },

      stepPreviewFrame: (delta) => {
        const s = get();
        const total = Math.max(1, frameCount(s.duration, s.fps));
        const base = s.scrubFrame ?? getPreviewTick().frame;
        const next = ((base + delta) % total + total) % total;
        set({ previewPlaying: false, scrubFrame: next });
      },

      restartPreview: () => set((st) => ({ previewNonce: st.previewNonce + 1, scrubFrame: null, previewPlaying: true })),

      runExport: async () => {
        const s = get();
        if (s.exportBusy || !selectFillState(s).complete) return;
        set({
          exportBusy: true,
          exportStatusKind: 'working',
          exportStatus: '准备导出环境…',
          exportProgress: 0.02,
          exportPhase: 'render',
        });
        try {
          const rs = { ...s.getRenderState(), dragHint: false };
          if (rs.showText) {
            set({ exportStatus: '正在加载海报字体…', exportProgress: 0.05 });
            await ensureTitleFonts([rs.cn, rs.en]);
            notifyFontsChanged();
          }
          const finalName = sanitizeExportName(s.exportFileName, s.cn.text, rs.width, rs.height);
          const { exportGif } = await import('../export/exportGif');
          const res = await exportGif(rs, {
            dither: s.dither,
            quality: s.quality,
            exportScale: s.exportScale,
            globalPalette: s.globalPalette,
            fileName: finalName,
            onPhase: (p) => {
              // 渲染占 0~45%，Worker 编码占 45%~100%，让总进度条平滑连续推进
              const overall = p.phase === 'render' ? p.progress * 0.45 : 0.45 + p.progress * 0.55;
              set({
                exportStatus: p.message,
                exportStatusKind: 'working',
                exportPhase: p.phase,
                exportProgress: Math.max(0.05, Math.min(0.99, overall)),
              });
            },
          });
          const prevUrl = get().lastExportUrl;
          if (prevUrl) URL.revokeObjectURL(prevUrl);
          const previewUrl = URL.createObjectURL(res.blob);
          set({
            exportStatusKind: 'ok',
            exportProgress: 1,
            exportPhase: 'idle',
            lastExportUrl: previewUrl,
            lastExportMeta: {
              bytes: res.bytes,
              frames: res.frames,
              width: rs.width,
              height: rs.height,
              fileName: `${finalName}.gif`,
            },
            exportStatus: `✓ 已导出 ${(res.bytes / 1024).toFixed(1)} KB · ${res.frames} 帧`,
          });
        } catch (err) {
          set({
            exportStatusKind: 'error',
            exportProgress: 0,
            exportPhase: 'idle',
            exportStatus: `✗ 导出失败：${err instanceof Error ? err.message : String(err)}`,
          });
        } finally {
          set({ exportBusy: false });
        }
      },

      // 恢复默认：清空所有改过的样式与图片（保留 UI 主题、繁简模式与当前标签页）
      resetAll: () => {
        const data = defaultData();
        const prevUrl = get().lastExportUrl;
        if (prevUrl) URL.revokeObjectURL(prevUrl);
        releaseAll(get().postersByCol);
        set({
          ...data,
          bgImageOn: false,
          postersByCol: emptySlots(data.columns),
          bgImage: null,
          exportFileName: '',
          exportStatus: '实时无缝循环预览中',
          exportStatusKind: 'idle',
          exportProgress: 0,
          exportPhase: 'idle',
          lastExportUrl: null,
          lastExportMeta: null,
        });
        get().restartPreview();
      },

      getLook: () => {
        const s = get();
        return {
          version: 1,
          bgImageOn: s.bgImageOn,
          bgFill: s.bgFill,
          bgPicker: s.bgPicker,
          textFill: s.textFill,
          shadowBlur: s.shadowBlur,
          posterShadow: s.posterShadow,
          cn: s.cn,
          en: s.en,
          deco: s.deco,
        };
      },

      applyLook: (raw) => {
        const p = sanitizeLook(raw);
        const s = get();
        const bgImageOn = p.bgImageOn ?? s.bgImageOn;
        const bgFill = p.bgFill ?? s.bgFill;
        set({
          ...p,
          bgImageOn,
          bgFill,
          bgPicker: reconcilePicker(p.bgPicker ?? s.bgPicker, bgFill, bgImageOn),
        });
      },

      getRenderState: () => {
        const s = get();
        const posters: (DrawableImage | null)[] = [];
        for (let c = 0; c < s.cols; c++) for (const p of s.postersByCol[c] ?? []) posters.push(p?.image ?? null);
        return {
          width: s.width,
          height: s.height,
          duration: s.duration,
          fps: s.fps,
          tiltDeg: s.tiltDeg,
          pivotXPct: s.pivotXPct,
          pivotYPct: s.pivotYPct,
          cols: s.cols,
          textAreaWidth: s.textAreaWidth,
          colGap: s.colGap,
          posterWidth: s.posterWidth,
          posterRadius: s.posterRadius,
          posterShadow: s.posterShadow,
          columns: s.columns,
          bgImageOn: s.bgImageOn,
          bgFill: s.bgFill,
          showText: s.showText,
          cn: toRenderTitle(s.cn),
          en: toRenderTitle(s.en),
          shadowBlur: s.shadowBlur,
          deco: s.deco,
          textFill: s.textFill,
          dragHint: s.uiMode === 'pro' && s.dragTitles && !s.showPivot,
          posters,
          bgImage: s.bgImage,
        };
      },
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createThrottledStorage(),
      // 只存参数；图片、导出状态不入库（手册 §10.12.4）
      partialize: persistedSnapshot,
      migrate: (state) => state as PersistedData,
      merge: (stored, current) => {
        const data = sanitizePersisted(stored);
        return {
          ...current,
          ...data,
          bgPicker: reconcilePicker(data.bgPicker, data.bgFill, false),
          postersByCol: emptySlots(data.columns),
        };
      },
    },
  ),
);
