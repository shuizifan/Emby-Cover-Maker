// ============================================================
//  舞台底部悬浮液态玻璃播控与导出坞（Toolbar V2）
//  · 播放 / 暂停（Space）· 上一帧 / 下一帧（← / →）· 时间轴无损拖拽检验接缝
//  · 海报槽位进度胶囊（点击直达海报面板）· 常驻导出 GIF 主按钮与实时进度提示
// ============================================================
import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { frameCount } from '../export/frameMath';
import { selectFillState, useStore } from '../store/useStore';
import { getPreviewTick, subscribePreviewTick } from '../utils/previewClock';
import {
  IconExport,
  IconPause,
  IconPlay,
  IconRestart,
  IconSparkles,
  IconStepNext,
  IconStepPrev,
} from './icons';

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

  const setField = useStore((s) => s.setField);
  const togglePreviewPlay = useStore((s) => s.togglePreviewPlay);
  const stepPreviewFrame = useStore((s) => s.stepPreviewFrame);
  const restartPreview = useStore((s) => s.restartPreview);
  const fillDemoPosters = useStore((s) => s.fillDemoPosters);
  const runExport = useStore((s) => s.runExport);

  const { total, filled, missing, complete } = useStore(useShallow(selectFillState));
  const totalFrames = Math.max(1, frameCount(duration, fps));

  // 直接通过 DOM ref 同步进度条与帧读数，避免 20~25fps React 重渲染
  useEffect(() => {
    const syncDom = ({ frame, total: n, t }: { frame: number; total: number; t: number }) => {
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
        readout.textContent = `${fStr}/${n} · t=${t.toFixed(3)}`;
      }
    };
    syncDom(getPreviewTick());
    return subscribePreviewTick(syncDom);
  }, [totalFrames]);

  const onScrub = (rawFrame: number) => {
    setField('previewPlaying', false);
    setField('scrubFrame', rawFrame);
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
          001/{totalFrames} · t=0.000
        </span>
      </div>

      {/* 右侧海报进度与主导出行动区 */}
      <div className="dock-right-cluster">
        {busy || statusKind === 'ok' || statusKind === 'error' ? (
          <span
            className="timeline-readout"
            style={{
              color:
                statusKind === 'ok'
                  ? 'var(--ok)'
                  : statusKind === 'error'
                    ? 'var(--danger)'
                    : 'var(--accent)',
            }}
          >
            {exportStatus}
          </span>
        ) : null}

        <button
          type="button"
          className={`poster-quota-pill ${complete ? 'is-ready' : ''}`}
          onClick={() => setField('activeTab', 'posters')}
          title="点击打开海报管理面板"
        >
          <span className="dot" />
          <span>{complete ? `海报已满 ${filled}/${total}` : `海报 ${filled}/${total}（差 ${missing}）`}</span>
        </button>

        {!complete && !busy && (
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => void fillDemoPosters(false)}
            title="用内置电影感示例海报自动填满剩余空槽，立即体验导出"
          >
            <IconSparkles size={14} />
            <span>填满示例</span>
          </button>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={runExport}
          disabled={!complete || busy}
          title={complete ? '立即渲染并导出无缝循环 GIF' : `还差 ${missing} 张海报才可导出`}
        >
          <IconExport size={14} />
          <span>
            {busy
              ? `导出中 ${Math.round(exportProgress * 100)}%`
              : complete
                ? '导出 GIF'
                : `差 ${missing} 张`}
          </span>
        </button>
      </div>
    </div>
  );
}
