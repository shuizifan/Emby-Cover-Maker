// ============================================================
//  面板：导出（超采样抗锯齿 + 自定义文件名 + 量化抖色 + 成品即时预览与重下）
// ============================================================
import { frameCount } from '../../export/frameMath';
import { useStore } from '../../store/useStore';
import type { DitherMode, ExportScale } from '../../types';
import { GlassCard, GroupTitle, Segmented, Slider, TextField, Toggle } from '../controls';

const DITHER_OPTIONS: { value: DitherMode; label: string }[] = [
  { value: 'FloydSteinberg', label: 'Floyd-Steinberg' },
  { value: 'FloydSteinberg-serpentine', label: 'Floyd-Steinberg 蛇形扫描' },
  { value: 'Atkinson', label: 'Atkinson' },
  { value: 'false', label: '关闭' },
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

  const busy = useStore((s) => s.exportBusy);
  const lastExportUrl = useStore((s) => s.lastExportUrl);
  const lastExportMeta = useStore((s) => s.lastExportMeta);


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
        <GroupTitle>输出设置</GroupTitle>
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

        <div className="readonly-row">
          <span>成片规格</span>
          <b>
            {width}×{height} · {frames} 帧 · {fps}fps · {exportScale}x
          </b>
        </div>
        <div className="readonly-row">
          <span>预计体积</span>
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

          <Toggle
            label="全局统一首帧调色板"
            checked={globalPalette}
            onChange={(v) => setField('globalPalette', v)}
          />
        </GlassCard>
      )}

      {/* 最新导出成品即时预览与重下卡片 */}
      {lastExportUrl && lastExportMeta && !busy && (
        <div className="export-result-card">
          <GroupTitle>最近导出</GroupTitle>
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
