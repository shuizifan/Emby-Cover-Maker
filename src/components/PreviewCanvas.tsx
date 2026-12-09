// ============================================================
//  空间预览舞台：
//  · 支持「自适应放大 / 1:1 原始尺寸 / Emby 媒体库实景」三种视图无缝切换
//  · 支持直接拖入本地图片文件批量填充海报槽位
//  · 支持播放/暂停/逐帧步进与进度条拖拽（t 严格量化到 t = i/n）
//  · 支持画布直接拖动中英标题、拖动旋转轴心、叠加三分构图参考线与文字边界
// ============================================================
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { DEFAULTS } from '../defaults';
import { frameCount, frameTime } from '../export/frameMath';
import { render } from '../render/renderFrame';
import { lastTitleBoxes, notifyFontsChanged, type TitleBox } from '../render/textOverlay';
import { selectFillState, useStore } from '../store/useStore';
import type { StageViewMode } from '../types';
import { filesToPosters } from '../utils/imageLoad';
import { publishPreviewTick } from '../utils/previewClock';
import { Segmented } from './controls';
import { IconGrid, IconMove, IconSparkles, IconTarget, IconUpload } from './icons';

export function PreviewCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<number | null>(null);
  const pausedFrameRef = useRef<number>(0);

  const showPivot = useStore((s) => s.showPivot);
  const dragTitles = useStore((s) => s.dragTitles);
  const showGuides = useStore((s) => s.showGuides);
  const stageView = useStore((s) => s.stageView);
  const previewNonce = useStore((s) => s.previewNonce);
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const textAreaWidth = useStore((s) => s.textAreaWidth);
  const pivotXPct = useStore((s) => s.pivotXPct);
  const pivotYPct = useStore((s) => s.pivotYPct);
  const cnText = useStore((s) => s.cn.text);
  const hasTitleOffset = useStore(
    (s) => s.cn.offsetX !== 0 || s.cn.offsetY !== 0 || s.en.offsetX !== 0 || s.en.offsetY !== 0,
  );
  const hasCustomPivot = pivotXPct !== DEFAULTS.pivotXPct || pivotYPct !== DEFAULTS.pivotYPct;

  const setField = useStore((s) => s.setField);
  const resetTitleOffsets = useStore((s) => s.resetTitleOffsets);
  const resetPivot = useStore((s) => s.resetPivot);
  const uploadBatch = useStore((s) => s.uploadBatch);
  const fillDemoPosters = useStore((s) => s.fillDemoPosters);

  const { filled } = useStore(useShallow(selectFillState));

  const [fitScale, setFitScale] = useState(2);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const recompute = () => {
      const availW = wrap.clientWidth - 56;
      const availH = wrap.clientHeight - 56;
      if (availW <= 0 || availH <= 0) return;
      const s = Math.max(0.5, Math.min(availW / width, availH / height));
      setFitScale(s);
    };
    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [width, height]);

  // 重启预览：重置时间起点与暂停帧
  useEffect(() => {
    startRef.current = null;
    pausedFrameRef.current = 0;
  }, [previewNonce]);

  // rAF 渲染循环（读 getState()，不订阅，避免每帧 React 重渲染）
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let lastError = '';
    let lastState: unknown = null;
    let lastFrame = -1;
    let dirty = true;
    let wasPlaying = true;

    const onFontsLoaded = () => {
      notifyFontsChanged();
      dirty = true;
    };
    document.fonts?.addEventListener('loadingdone', onFontsLoaded);

    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);

      const store = useStore.getState();
      if (store.exportBusy) return;

      const n = Math.max(1, frameCount(store.duration, store.fps));
      let frame: number;

      if (!store.previewPlaying || store.scrubFrame !== null) {
        wasPlaying = false;
        const target =
          store.scrubFrame !== null
            ? Math.max(0, Math.min(n - 1, store.scrubFrame))
            : Math.max(0, Math.min(n - 1, pausedFrameRef.current));
        frame = target;
        pausedFrameRef.current = frame;
      } else {
        if (!wasPlaying || startRef.current == null) {
          const resumeFrame = Math.max(0, Math.min(n - 1, pausedFrameRef.current));
          startRef.current = ts - (resumeFrame / n) * store.duration * 1000;
          wasPlaying = true;
        }
        const elapsed = Math.max(0, (ts - startRef.current) / 1000);
        frame = Math.min(n - 1, Math.floor(((elapsed % store.duration) / store.duration) * n));
        pausedFrameRef.current = frame;
      }

      if (!dirty && frame === lastFrame && store === lastState) return;
      dirty = false;
      lastFrame = frame;
      lastState = store;

      const rs = store.getRenderState();
      if (canvas.width !== rs.width) canvas.width = rs.width;
      if (canvas.height !== rs.height) canvas.height = rs.height;
      const t = frameTime(frame, n);

      try {
        render(ctx, rs, t);
        lastError = '';
      } catch (err) {
        canvas.width = rs.width;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg !== lastError) console.error('[preview] 渲染失败：', err);
        lastError = msg;
      }

      publishPreviewTick(frame, n, t);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      document.fonts?.removeEventListener('loadingdone', onFontsLoaded);
    };
  }, []);

  // ---- 轴心拖拽 ----
  const pivotDragRef = useRef(false);

  const updatePivotFromEvent = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
    const set = useStore.getState().setField;
    set('pivotXPct', clamp(x));
    set('pivotYPct', clamp(y));
  };

  const onPivotDown = (e: React.PointerEvent) => {
    if (!showPivot) return;
    pivotDragRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    updatePivotFromEvent(e.clientX, e.clientY);
  };
  const onPivotMove = (e: React.PointerEvent) => {
    if (!pivotDragRef.current) return;
    updatePivotFromEvent(e.clientX, e.clientY);
  };
  const onPivotUp = (e: React.PointerEvent) => {
    pivotDragRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  // ---- 标题拖拽 ----
  const titleDragRef = useRef<{
    which: 'cn' | 'en';
    startCx: number;
    startCy: number;
    startOX: number;
    startOY: number;
  } | null>(null);

  const toCanvasXY = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    const sx = rect.width / width || 1;
    const sy = rect.height / height || 1;
    return { cx: (clientX - rect.left) / sx, cy: (clientY - rect.top) / sy };
  };
  const hit = (box: TitleBox | null, cx: number, cy: number) =>
    !!box && cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h;

  const onTitleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragTitles) return;
    const { cx, cy } = toCanvasXY(e.currentTarget, e.clientX, e.clientY);
    const which: 'cn' | 'en' | null = hit(lastTitleBoxes.en, cx, cy)
      ? 'en'
      : hit(lastTitleBoxes.cn, cx, cy)
        ? 'cn'
        : null;
    if (!which) return;
    const t = useStore.getState()[which];
    titleDragRef.current = { which, startCx: cx, startCy: cy, startOX: t.offsetX, startOY: t.offsetY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onTitleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = titleDragRef.current;
    if (!d) return;
    const { cx, cy } = toCanvasXY(e.currentTarget, e.clientX, e.clientY);
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
    const setTitleField = useStore.getState().setTitleField;
    setTitleField(d.which, 'offsetX', clamp(d.startOX + (cx - d.startCx), -120, 200));
    setTitleField(d.which, 'offsetY', clamp(d.startOY + (cy - d.startCy), -120, 120));
  };
  const onTitleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    titleDragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  // ---- 舞台拖入文件直传海报 ----
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

  const onStageDragOver = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (!draggingFiles) setDraggingFiles(true);
  };

  const onStageDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDraggingFiles(false);
  };

  const onStageDrop = async (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    setDraggingFiles(false);
    const files = e.dataTransfer.files;
    if (!files || !files.length) return;
    const { posters } = await filesToPosters(files);
    if (posters.length > 0) {
      uploadBatch(posters);
    }
  };

  const onQuickUpload = async (files: FileList | null) => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!files || !files.length) return;
    const { posters } = await filesToPosters(files);
    if (posters.length > 0) uploadBatch(posters);
  };

  const onFillDemo = async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    try {
      await fillDemoPosters(false);
    } finally {
      setDemoLoading(false);
    }
  };

  // 计算当前视图缩放比例（保持同一棵 DOM 节点树，切换视图绝不卸载 canvas）
  const effectiveScale =
    stageView === 'actual' ? 1 : stageView === 'emby' ? 224 / Math.max(1, width) : fitScale;
  const dispW = Math.round(width * effectiveScale);
  const dispH = Math.round(height * effectiveScale);
  const textAreaPct = Math.max(0, Math.min(100, (textAreaWidth / Math.max(1, width)) * 100));

  return (
    <>
      {/* 舞台顶部快捷交互胶囊条 */}
      <div className="stage-pill-bar">
        <Segmented<StageViewMode>
          value={stageView}
          onChange={(v) => setField('stageView', v)}
          options={[
            { value: 'fit', label: '自适应舞台', title: '按窗口空间自动最大化预览' },
            { value: 'actual', label: `1:1 原寸 (${width}×${height})`, title: '查看导出 GIF 的真实物理像素大小' },
            { value: 'emby', label: 'Emby 实景', title: '模拟在 Emby 首页「我的媒体」横向卡片架中的实际观感' },
          ]}
        />

        <div className="stage-tools-group">
          <button
            type="button"
            className={`glass-chip ${dragTitles ? 'is-active' : ''}`}
            onClick={() => setField('dragTitles', !dragTitles)}
            title="开启后可直接在画布上拖动中文/英文标题位置"
          >
            <IconMove size={13} />
            <span>拖标题</span>
          </button>
          {hasTitleOffset && (
            <button
              type="button"
              className="glass-chip is-subtle"
              onClick={resetTitleOffsets}
              title="将中文和英文标题的 XY 位移归零"
            >
              复位文字偏移
            </button>
          )}

          <button
            type="button"
            className={`glass-chip ${showPivot ? 'is-active' : ''}`}
            onClick={() => setField('showPivot', !showPivot)}
            title="显示并在画布上直接拖动海报层旋转轴心"
          >
            <IconTarget size={13} />
            <span>旋转轴心</span>
          </button>
          {showPivot && hasCustomPivot && (
            <button
              type="button"
              className="glass-chip is-subtle"
              onClick={resetPivot}
              title="将旋转轴心恢复到默认 (40%, 90%)"
            >
              复位轴心
            </button>
          )}

          <button
            type="button"
            className={`glass-chip ${showGuides ? 'is-active' : ''}`}
            onClick={() => setField('showGuides', !showGuides)}
            title="显示三分构图辅助线与文字区宽度边界（仅预览可见，不进入导出 GIF）"
          >
            <IconGrid size={13} />
            <span>参考线</span>
          </button>
        </div>
      </div>

      {/* 主悬浮玻璃舞台 */}
      <div
        className={`preview-stage ${draggingFiles ? 'is-dragging-files' : ''}`}
        ref={wrapRef}
        onDragOver={onStageDragOver}
        onDragLeave={onStageDragLeave}
        onDrop={onStageDrop}
      >
        {draggingFiles && (
          <div className="stage-drop-overlay">
            <IconUpload size={28} />
            <span>松开鼠标，批量填入海报槽位</span>
          </div>
        )}

        {/* 保持稳定层级结构：切换 stageView 时 <canvas> 永不卸载重建 */}
        <div className={stageView === 'emby' ? 'emby-shelf-mockup' : 'stage-direct-host'}>
          {stageView === 'emby' && (
            <div className="emby-shelf-header">
              <div className="emby-shelf-title">
                <span className="emby-dot" />
                <span>我的媒体 · Emby Home 实景预览</span>
              </div>
              <span className="emby-shelf-hint">模拟媒体库卡片真实缩略比例</span>
            </div>
          )}

          <div className={stageView === 'emby' ? 'emby-cards-row' : 'stage-single-slot'}>
            <div className={stageView === 'emby' ? 'emby-card-item is-active' : 'canvas-showcase-bezel'}>
              <div className="canvas-frame" style={{ width: dispW, height: dispH }}>
                <canvas ref={canvasRef} className="preview-canvas" style={{ width: dispW, height: dispH }} />

                {showGuides && (
                  <div className="canvas-guides-overlay">
                    <span className="guide-third-v1" />
                    <span className="guide-third-v2" />
                    <span className="guide-third-h1" />
                    <span className="guide-third-h2" />
                    {textAreaPct > 0 && textAreaPct < 100 && (
                      <div className="guide-textarea-line" style={{ left: `${textAreaPct}%` }}>
                        <span className="guide-textarea-tag">文字区 {textAreaWidth}px</span>
                      </div>
                    )}
                  </div>
                )}

                {dragTitles && (
                  <div
                    className="title-drag-overlay"
                    onPointerDown={onTitleDown}
                    onPointerMove={onTitleMove}
                    onPointerUp={onTitleUp}
                  />
                )}

                {showPivot && (
                  <div
                    className="pivot-overlay"
                    onPointerDown={onPivotDown}
                    onPointerMove={onPivotMove}
                    onPointerUp={onPivotUp}
                  >
                    <div className="pivot-marker" style={{ left: `${pivotXPct}%`, top: `${pivotYPct}%` }} />
                  </div>
                )}
              </div>
              {stageView === 'emby' && <div className="emby-card-caption">{cnText || '未命名媒体库'}</div>}
            </div>

            {stageView === 'emby' && (
              <>
                <div className="emby-card-item">
                  <div
                    className="emby-ghost-card"
                    style={{ background: 'linear-gradient(115deg, #2d1636 0%, #7d2d5c 100%)' }}
                  >
                    <strong>剧集</strong>
                    <span>TV SERIES</span>
                  </div>
                  <div className="emby-card-caption" style={{ opacity: 0.55 }}>
                    剧集
                  </div>
                </div>
                <div className="emby-card-item">
                  <div
                    className="emby-ghost-card"
                    style={{ background: 'linear-gradient(115deg, #132c2b 0%, #2a786c 100%)' }}
                  >
                    <strong>纪录片</strong>
                    <span>DOCUMENTARY</span>
                  </div>
                  <div className="emby-card-caption" style={{ opacity: 0.55 }}>
                    纪录片
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 空槽位快捷上手胶囊 */}
        {filled === 0 && (
          <div className="stage-onboarding-pill">
            <span>当前为占位色块（可拖拽图片到此）</span>
            <button
              type="button"
              className="pill-mini-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <IconUpload size={12} />
              <span>上传海报</span>
            </button>
            <button
              type="button"
              className="pill-mini-btn is-accent"
              onClick={onFillDemo}
              disabled={demoLoading}
            >
              <IconSparkles size={12} />
              <span>{demoLoading ? '生成中…' : '一键示例海报'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => onQuickUpload(e.target.files)}
            />
          </div>
        )}
      </div>
    </>
  );
}
