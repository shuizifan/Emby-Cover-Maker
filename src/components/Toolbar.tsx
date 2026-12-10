import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { frameCount } from '../export/frameMath';
import { selectFillState, useStore } from '../store/useStore';
import { getPreviewTick, subscribePreviewTick } from '../utils/previewClock';
import { IconExport, IconPause, IconPlay, IconRestart, IconStepNext, IconStepPrev } from './icons';

export function Toolbar() {
  const scrubberRef = useRef<HTMLInputElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);

  const previewPlaying = useStore((s) => s.previewPlaying);
  const duration = useStore((s) => s.duration);
  const fps = useStore((s) => s.fps);
  const busy = useStore((s) => s.exportBusy);
  const exportProgress = useStore((s) => s.exportProgress);
  const exportStatus = useStore((s) => s.exportStatus);
  const statusKind = useStore((s) => s.exportStatusKind);

  const pro = useStore((s) => s.uiMode === 'pro');
  const togglePreviewPlay = useStore((s) => s.togglePreviewPlay);
  const stepPreviewFrame = useStore((s) => s.stepPreviewFrame);
  const restartPreview = useStore((s) => s.restartPreview);
  const runExport = useStore((s) => s.runExport);

  const { missing, complete } = useStore(useShallow(selectFillState));
  const totalFrames = Math.max(1, frameCount(duration, fps));

  // 直接通过 DOM ref 同步进度条与帧读数，避免 20~25fps React 重渲染
  useEffect(() => {
    const syncDom = ({ frame, total: n }: { frame: number; total: number; t: number }) => {
      const slider = scrubberRef.current;
      if (slider) {
        slider.max = String(Math.max(0, n - 1));
        slider.value = String(frame);
        const pct = n > 1 ? (frame / (n - 1)) * 100 : 0;
        slider.style.setProperty('--fill-pct', `${pct.toFixed(1)}%`);
      }
      const readout = readoutRef.current;
      if (readout) {
        const pad = String(n).length;
        const fStr = String(frame + 1).padStart(pad, '0');
        readout.textContent = `${fStr} / ${n}`;
      }
    };
    syncDom(getPreviewTick());
    return subscribePreviewTick(syncDom);
  }, [totalFrames]);

  const onScrub = (rawFrame: number) => {
    useStore.setState({ previewPlaying: false, scrubFrame: rawFrame });
  };

  return (
    <div className="playback-dock glass-surface">
      {/* 左侧播控按钮组 */}
      <div className="playback-controls">
        <button
          type="button"
          className="icon-glass-btn is-play"
          onClick={togglePreviewPlay}
          disabled={busy}
          title={previewPlaying ? '暂停预览 (Space)' : '继续播放 (Space)'}
          aria-label={previewPlaying ? '暂停预览' : '播放预览'}
        >
          {previewPlaying ? <IconPause size={15} /> : <IconPlay size={15} />}
        </button>
        {pro && (
          <>
            <button
              type="button"
              className="icon-glass-btn"
              onClick={() => stepPreviewFrame(-1)}
              disabled={busy}
              title="上一帧 (←)"
              aria-label="上一帧"
            >
              <IconStepPrev size={15} />
            </button>
            <button
              type="button"
              className="icon-glass-btn"
              onClick={() => stepPreviewFrame(1)}
              disabled={busy}
              title="下一帧 (→)"
              aria-label="下一帧"
            >
              <IconStepNext size={15} />
            </button>
            <button
              type="button"
              className="icon-glass-btn"
              onClick={restartPreview}
              disabled={busy}
              title="从第 1 帧重新循环"
              aria-label="重播"
            >
              <IconRestart size={14} />
            </button>
          </>
        )}
      </div>

      {/* 中央循环帧时间轴 */}
      <div className="timeline-scrubber-wrap">
        <input
          ref={scrubberRef}
          type="range"
          className="liquid-range timeline-scrubber"
          min={0}
          max={Math.max(0, totalFrames - 1)}
          defaultValue={0}
          disabled={busy}
          aria-label="循环时间轴帧定位"
          onChange={(e) => onScrub(Number(e.target.value))}
        />
        <span className="timeline-readout" ref={readoutRef}>
          1 / {totalFrames}
        </span>
      </div>

      {/* 右侧海报进度与主导出行动区 */}
      <div className="dock-right-cluster">
        {statusKind === 'error' || statusKind === 'ok' ? (
          <span
            role="status"
            className="export-feedback"
            style={{
              color: statusKind === 'ok' ? 'var(--ok)' : statusKind === 'error' ? 'var(--danger)' : 'var(--accent)',
            }}
          >
            {exportStatus}
          </span>
        ) : null}

        <button
          type="button"
          className="btn btn-primary"
          onClick={runExport}
          disabled={!complete || busy}
          title={complete ? '立即渲染并导出无缝循环 GIF' : `还差 ${missing} 张海报才可导出`}
        >
          <IconExport size={14} />
          <span>{busy ? `导出 ${Math.round(exportProgress * 100)}%` : '导出 GIF'}</span>
        </button>
      </div>
    </div>
  );
}
