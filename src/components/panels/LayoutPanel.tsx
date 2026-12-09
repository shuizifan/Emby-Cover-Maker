// ============================================================
//  面板：布局（手册 §6.2 / §4.2）
//  画布宽高（含常用尺寸一键快选）/ 列数 / 文字区宽 / 列间距 / 海报宽 / 海报圆角。
//  所有参数完全独立，唯一只读派生：海报高 = 海报宽 × 1.5。
// ============================================================
import { useStore } from '../../store/useStore';
import { GlassCard, GroupTitle, HelpText, Slider } from '../controls';

const CANVAS_PRESETS = [
  { label: '320×180 默认', w: 320, h: 180 },
  { label: '480×270 中清', w: 480, h: 270 },
  { label: '640×360 高清', w: 640, h: 360 },
  { label: '480×200 宽幅', w: 480, h: 200 },
];

export function LayoutPanel() {
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const cols = useStore((s) => s.cols);
  const textAreaWidth = useStore((s) => s.textAreaWidth);
  const colGap = useStore((s) => s.colGap);
  const posterWidth = useStore((s) => s.posterWidth);
  const posterRadius = useStore((s) => s.posterRadius);
  const columns = useStore((s) => s.columns);

  const setField = useStore((s) => s.setField);
  const setCols = useStore((s) => s.setCols);
  const pro = useStore((s) => s.uiMode === 'pro');

  const posterH = posterWidth * 1.5;
  const avgPosterGap =
    columns.slice(0, cols).reduce((sum, c) => sum + c.gap, 0) / Math.max(1, cols);
  const perColValue = height / (posterH + avgPosterGap);
  const perCol = perColValue.toFixed(2);

  return (
    <div className="panel">
      <GlassCard>
        <GroupTitle>海报排布</GroupTitle>
        <Slider label="海报列数" value={cols} min={1} max={6} onChange={setCols} />
        <Slider label="海报宽度" value={posterWidth} min={20} max={120} onChange={(v) => setField('posterWidth', v)} suffix="px" />
        <Slider label="海报圆角" value={posterRadius} min={0} max={28} onChange={(v) => setField('posterRadius', v)} suffix="px" />

        {pro && (
          <>
            <Slider label="文字区宽" value={textAreaWidth} min={0} max={200} step={2} onChange={(v) => setField('textAreaWidth', v)} suffix="px" />
            <Slider label="列间间距" value={colGap} min={0} max={30} onChange={(v) => setField('colGap', v)} suffix="px" />
          </>
        )}

        <div className="readonly-row">
          <span>海报高度（2:3 自动锁定）</span>
          <b>{posterH.toFixed(1)} px</b>
        </div>
        <div className="readonly-row">
          <span>单列可见海报数（黄金值 ≈ 1.7）</span>
          <b>{perCol} 张</b>
        </div>
        {perColValue > 2.5 && (
          <div className="warn-text">
            海报偏小：当前每列约露出 {perCol} 张，会削弱「斜播大海报」的视觉冲击力。建议调大海报宽度使其接近 1.7 张。
          </div>
        )}
      </GlassCard>

      {pro && (
        <GlassCard>
          <GroupTitle>画布分辨率</GroupTitle>
          <div className="quick-chips">
            {CANVAS_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className={`quick-chip ${width === p.w && height === p.h ? 'is-active' : ''}`}
                onClick={() => {
                  setField('width', p.w);
                  setField('height', p.h);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Slider label="画布宽度" value={width} min={160} max={640} step={10} onChange={(v) => setField('width', v)} suffix="px" />
          <Slider label="画布高度" value={height} min={90} max={360} step={10} onChange={(v) => setField('height', v)} suffix="px" />
          <HelpText>
            <b>参数完全解耦</b>：改画布宽高不会偷偷缩放海报尺寸；超出画布边缘的部分在旋转滚动时自然裁切。
          </HelpText>
        </GlassCard>
      )}
    </div>
  );
}
