// ============================================================
//  面板：导出（超采样抗锯齿 + 自定义文件名 + 量化抖色 + 成品即时预览与重下）
// ============================================================
import { useShallow } from 'zustand/react/shallow';
import { frameCount } from '../../export/frameMath';
import { selectFillState, useStore } from '../../store/useStore';
import type { DitherMode, ExportScale } from '../../types';
import { GlassCard, GroupTitle, HelpText, Segmented, Slider, TextField, Toggle } from '../controls';
import { IconExport, IconSparkles } from '../icons';

const DITHER_OPTIONS: { value: DitherMode; label: string }[] = [
  { value: 'FloydSteinberg', label: 'Floyd-Steinberg（默认，渐变更细腻）' },
  { value: 'FloydSteinberg-serpentine', label: 'Floyd-Steinberg 蛇形扫描' },
  { value: 'Atkinson', label: 'Atkinson（高对比复古感）' },
  { value: 'false', label: '关闭抖色（体积更小，色带较明显）' },
];

export function ExportPanel() {
  const dither = useStore((s) => s.dither);
  const quality = useStore((s) => s.quality);
  const exportScale = useStore((s) => s.exportScale);
  const globalPalette = useStore((s) => s.globalPalette);
  const exportFileName = useStore((s) => s.exportFileName);
  const cnText = useStore((s) => s.cn.text);
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const duration = useStore((s) => s.duration);
  const fps = useStore((s) => s.fps);

  const setField = useStore((s) => s.setField);
  const pro = useStore((s) => s.uiMode === 'pro');
  const runExport = useStore((s) => s.runExport);
  const fillDemoPosters = useStore((s) => s.fillDemoPosters);

  const busy = useStore((s) => s.exportBusy);
  const status = useStore((s) => s.exportStatus);
  const statusKind = useStore((s) => s.exportStatusKind);
  const exportProgress = useStore((s) => s.exportProgress);
  const lastExportUrl = useStore((s) => s.lastExportUrl);
  const lastExportMeta = useStore((s) => s.lastExportMeta);

  const { missing, complete: isComplete } = useStore(useShallow(selectFillState));

  const frames = frameCount(duration, fps);
  const estimatedKb = Math.max(
    24,
    Math.round((width * height * frames * (0.18 + (21 - quality) * 0.018) * (dither === 'false' ? 0.82 : 1)) / 1024),
  );
  const defaultPlaceholder = `emby_${(cnText || 'cover').trim() || 'cover'}_${width}x${height}`;

  const redownloadLast = () => {
    if (!lastExportUrl || !lastExportMeta) return;
    const a = document.createElement('a');
    a.href = lastExportUrl;
    a.download = lastExportMeta.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="panel">
      <GlassCard>
        <GroupTitle>输出命名与超采样边缘优化</GroupTitle>
        <TextField
          label="文件名称"
          value={exportFileName}
          onChange={(v) => setField('exportFileName', v)}
          placeholder={defaultPlaceholder}
        />
        <div className="field-row">
          <span className="field-label">抗锯齿倍率</span>
          <Segmented<`${ExportScale}`>
            full
            value={String(exportScale) as `${ExportScale}`}
            onChange={(v) => setField('exportScale', Number(v) as ExportScale)}
            options={[
              { value: '1', label: '1x 标准' },
              { value: '2', label: '2x 高清' },
              { value: '3', label: '3x 极致' },
            ]}
          />
        </div>
        <HelpText>导出时先在更高分辨率离屏渲染，再高质量缩回目标 GIF 尺寸，显著平滑倾斜海报边缘锯齿。</HelpText>

        <div className="readonly-row">
          <span>输出成片规格</span>
          <b>
            {width}×{height} · {frames} 帧 · {fps}fps · {exportScale}x
          </b>
        </div>
        <div className="readonly-row">
          <span>体积粗略预估</span>
          <b>约 {(estimatedKb / 1024 >= 1 ? `${(estimatedKb / 1024).toFixed(2)} MB` : `${estimatedKb} KB`)}</b>
        </div>
      </GlassCard>

      {pro && (
        <GlassCard>
          <GroupTitle>GIF 256 色量化与抖色</GroupTitle>
          <div className="field-row">
            <span className="field-label">抖色算法</span>
            <select
              className="select-input"
              value={dither}
              onChange={(e) => setField('dither', e.target.value as DitherMode)}
            >
              {DITHER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <Slider label="采样质量" value={quality} min={1} max={20} onChange={(v) => setField('quality', v)} />
          <HelpText>质量值越小色彩采样越精细、编码越慢（默认 8 兼顾画质与速度）。</HelpText>

          <Toggle
            label="全局统一首帧调色板"
            checked={globalPalette}
            onChange={(v) => setField('globalPalette', v)}
          />
          <HelpText>
            开启后所有帧共用第 1 帧调色板，渐变底色更稳定且体积更小；但后续才滚入画面的鲜艳海报可能出现轻微偏色。
          </HelpText>
        </GlassCard>
      )}

      {/* 导出主行动区 */}
      {!isComplete && !busy && (
        <button
          type="button"
          className="btn btn-soft full"
          onClick={() => void fillDemoPosters(false)}
        >
          <IconSparkles size={15} />
          <span>还差 {missing} 张海报 · 点击一键填满示例海报</span>
        </button>
      )}

      <button
        type="button"
        className="btn btn-primary full big"
        onClick={runExport}
        disabled={!isComplete || busy}
      >
        <IconExport size={16} />
        <span>
          {busy
            ? `正在合成 GIF（${Math.round(exportProgress * 100)}%）…`
            : isComplete
              ? '立即渲染并导出 GIF'
              : `请先填满海报槽位（差 ${missing} 张）`}
        </span>
      </button>

      <div className={`status-bar status-${statusKind}`}>
        <span>{status}</span>
        {busy && (
          <div className="export-progress-track">
            <div
              className="export-progress-fill"
              style={{ width: `${Math.round(exportProgress * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* 最新导出成品即时预览与重下卡片 */}
      {lastExportUrl && lastExportMeta && !busy && (
        <div className="export-result-card">
          <GroupTitle>最新导出成品预览（真实 256 色 GIF）</GroupTitle>
          <img
            src={lastExportUrl}
            alt="最新导出的 GIF 预览"
            className="export-result-preview"
          />
          <div className="export-result-meta">
            <span>
              {lastExportMeta.width}×{lastExportMeta.height} · {lastExportMeta.frames} 帧 ·{' '}
              <b>{(lastExportMeta.bytes / 1024).toFixed(1)} KB</b>
            </span>
            <button type="button" className="link-btn" onClick={redownloadLast}>
              重新下载
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
