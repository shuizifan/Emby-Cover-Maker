import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DEFAULTS } from '../defaults';
import { frameCount, frameTime } from '../export/frameMath';
import { createPreviewRenderer } from '../render/previewRenderer';
import { lastTitleBoxes, notifyFontsChanged, type TitleBox } from '../render/textOverlay';
import { useStore } from '../store/useStore';
import type { StageViewMode } from '../types';
import { importPosters } from '../utils/imageLoad';
import { publishPreviewTick } from '../utils/previewClock';
import { Segmented } from './controls';
import { IconGrid, IconMove, IconTarget, IconUpload } from './icons';

export function PreviewCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pro = useStore((s) => s.uiMode === 'pro');
  const showPivot = useStore((s) => s.uiMode === 'pro' && s.showPivot);
  const dragTitles = useStore((s) => s.uiMode === 'pro' && s.showText && s.dragTitles && !s.showPivot);
  const showGuides = useStore((s) => s.uiMode === 'pro' && s.showGuides);
  const stageView = useStore((s) => s.stageView);
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const textAreaWidth = useStore((s) => s.textAreaWidth);
  const pivotXPct = useStore((s) => s.pivotXPct);
  const pivotYPct = useStore((s) => s.pivotYPct);
  const titleVisible = useStore((s) => s.showText);
  const cnText = useStore((s) => s.cn.text);
  const hasTitleOffset = useStore(
    (s) => s.cn.offsetX !== 0 || s.cn.offsetY !== 0 || s.en.offsetX !== 0 || s.en.offsetY !== 0,
  );
  const hasCustomPivot = pivotXPct !== DEFAULTS.pivotXPct || pivotYPct !== DEFAULTS.pivotYPct;

  const setField = useStore((s) => s.setField);
  const resetTitleOffsets = useStore((s) => s.resetTitleOffsets);
  const resetPivot = useStore((s) => s.resetPivot);
  const uploadBatch = useStore((s) => s.uploadBatch);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [dropIssue, setDropIssue] = useState('');
  const [draggingFiles, setDraggingFiles] = useState(false);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const recompute = () => {
      setStageSize({ width: wrap.clientWidth, height: wrap.clientHeight });
    };
    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const paint = createPreviewRenderer(ctx);
    let raf = 0;
    let timer = 0;
    let anchor: number | null = null;
    let frame = 0;
    let rendered = -1;
    let scene = useStore.getState().getRenderState();
    let dirty = true;

    function stop() {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      raf = timer = 0;
    }

    function queue() {
      if (!raf && !document.hidden && !useStore.getState().exportBusy) raf = requestAnimationFrame(draw);
    }

    function draw(now: number) {
      raf = 0;
      const s = useStore.getState();
      const total = Math.max(1, frameCount(s.duration, s.fps));
      const period = (s.duration * 1000) / total;
      frame = Math.min(total - 1, s.scrubFrame ?? frame);
      if (s.previewPlaying) {
        anchor ??= now - frame * period;
        const elapsed = Math.max(0, now - anchor);
        frame = Math.floor(elapsed / period) % total;
        timer = window.setTimeout(queue, period - (elapsed % period));
      }
      if (!dirty && rendered === frame) return;
      rendered = frame;
      dirty = false;
      const t = frameTime(frame, total);
      paint(scene, t);
      publishPreviewTick(frame, total, t);
    }

    function refresh() {
      stop();
      dirty = true;
      scene = useStore.getState().getRenderState();
      queue();
    }

    const unsubscribe = useStore.subscribe((s, prev) => {
      if (s.previewNonce !== prev.previewNonce) frame = 0;
      else if (s.scrubFrame !== null) frame = s.scrubFrame;
      if (
        s.previewNonce !== prev.previewNonce ||
        s.previewPlaying !== prev.previewPlaying ||
        s.duration !== prev.duration ||
        s.fps !== prev.fps ||
        s.exportBusy !== prev.exportBusy
      )
        anchor = null;
      if (!s.exportBusy || !prev.exportBusy) refresh();
    });
    const onVisibility = () => {
      anchor = null;
      refresh();
    };
    const onFontsLoaded = () => {
      notifyFontsChanged();
      refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    document.fonts?.addEventListener('loadingdone', onFontsLoaded);
    queue();
    return () => {
      stop();
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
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
    useStore.setState({ pivotXPct: clamp(x), pivotYPct: clamp(y) });
  };

  const onPivotDown = (e: React.PointerEvent) => {
    if (!showPivot) return;
    pivotDragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePivotFromEvent(e.clientX, e.clientY);
  };
  const onPivotMove = (e: React.PointerEvent) => {
    if (!pivotDragRef.current) return;
    updatePivotFromEvent(e.clientX, e.clientY);
  };
  const onPivotUp = (e: React.PointerEvent) => {
    pivotDragRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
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
    if (!draggingFiles) {
      setDropIssue('');
      setDraggingFiles(true);
    }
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
    setDropIssue(await importPosters(Array.from(files), uploadBatch));
  };

  const fitScale = Math.min((stageSize.width - 56) / width, (stageSize.height - 56) / height);
  const shelfWidth = Math.min(224, stageSize.width - 104, ((stageSize.height - 132) * width) / height);
  const effectiveScale = stageView === 'actual' ? 1 : stageView === 'emby' ? shelfWidth / width : fitScale;
  const dispW = Math.max(1, Math.round(width * effectiveScale));
  const dispH = Math.max(1, Math.round(height * effectiveScale));
  const textAreaPct = Math.max(0, Math.min(100, (textAreaWidth / Math.max(1, width)) * 100));

  return (
    <>
      {/* 舞台顶部快捷交互胶囊条 */}
      <div className="stage-pill-bar">
        <Segmented<StageViewMode>
          value={stageView}
          onChange={(v) => setField('stageView', v)}
          options={[
            { value: 'fit', label: '适应窗口' },
            { value: 'actual', label: '原寸', title: `${width} × ${height}` },
            { value: 'emby', label: 'Emby 实景' },
          ]}
        />

        {pro && (
          <div className="stage-tools-group">
            <button
              type="button"
              className={`glass-chip ${dragTitles ? 'is-active' : ''}`}
              disabled={!titleVisible}
              aria-pressed={dragTitles}
              onClick={() => useStore.setState({ showPivot: false, dragTitles: !dragTitles })}
            >
              <IconMove size={13} />
              <span>拖标题</span>
            </button>
            {hasTitleOffset && (
              <button type="button" className="glass-chip is-subtle" onClick={resetTitleOffsets}>
                复位文字偏移
              </button>
            )}

            <button
              type="button"
              className={`glass-chip ${showPivot ? 'is-active' : ''}`}
              aria-pressed={showPivot}
              onClick={() => useStore.setState({ dragTitles: false, showPivot: !showPivot })}
            >
              <IconTarget size={13} />
              <span>旋转轴心</span>
            </button>
            {showPivot && hasCustomPivot && (
              <button type="button" className="glass-chip is-subtle" onClick={resetPivot}>
                复位轴心
              </button>
            )}

            <button
              type="button"
              className={`glass-chip ${showGuides ? 'is-active' : ''}`}
              aria-pressed={showGuides}
              onClick={() => setField('showGuides', !showGuides)}
              title="参考线 (G)"
            >
              <IconGrid size={13} />
              <span>参考线</span>
            </button>
          </div>
        )}
      </div>

      {/* 主悬浮玻璃舞台 */}
      <div
        className={`preview-stage ${draggingFiles ? 'is-dragging-files' : ''}`}
        data-view={stageView}
        ref={wrapRef}
        onDragOver={onStageDragOver}
        onDragLeave={onStageDragLeave}
        onDrop={onStageDrop}
      >
        {dropIssue && (
          <div role="status" className="drop-issue">
            {dropIssue}
            <button type="button" aria-label="关闭提示" onClick={() => setDropIssue('')}>
              ×
            </button>
          </div>
        )}
        {draggingFiles && (
          <div className="stage-drop-overlay">
            <IconUpload size={28} />
            <span>松开以添加海报</span>
          </div>
        )}

        {/* 保持稳定层级结构：切换 stageView 时 <canvas> 永不卸载重建 */}
        <div className={stageView === 'emby' ? 'emby-shelf-mockup' : 'stage-direct-host'}>
          {stageView === 'emby' && (
            <div className="emby-shelf-header">
              <div className="emby-shelf-title">
                <span className="emby-dot" />
                <span>我的媒体</span>
              </div>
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
                    onPointerCancel={onTitleUp}
                  />
                )}

                {showPivot && (
                  <div
                    className="pivot-overlay"
                    onPointerDown={onPivotDown}
                    onPointerMove={onPivotMove}
                    onPointerUp={onPivotUp}
                    onPointerCancel={onPivotUp}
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
                    style={{
                      width: dispW,
                      height: dispH,
                      background: 'linear-gradient(115deg, #2d1636 0%, #7d2d5c 100%)',
                    }}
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
                    style={{
                      width: dispW,
                      height: dispH,
                      background: 'linear-gradient(115deg, #132c2b 0%, #2a786c 100%)',
                    }}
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
      </div>
    </>
  );
}
