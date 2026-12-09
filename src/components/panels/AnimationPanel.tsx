// ============================================================
//  面板：动画（倾斜角快选 + 循环时长与精确帧率 + 旋转轴心定位）
// ============================================================
import { FPS_OPTIONS, frameCount } from '../../export/frameMath';
import { useStore } from '../../store/useStore';
import { GlassCard, GroupTitle, HelpText, Segmented, Slider } from '../controls';

const TILT_PRESETS = [
  { deg: 0, label: '0° 垂直' },
  { deg: 10, label: '10° 微倾' },
  { deg: 15, label: '15° 经典' },
  { deg: 22, label: '22° 动感' },
];

const PIVOT_PRESETS = [
  { label: '经典偏底 (40, 90)', x: 40, y: 90 },
  { label: '画面中心 (50, 50)', x: 50, y: 50 },
  { label: '底部居中 (50, 100)', x: 50, y: 100 },
  { label: '顶部居中 (50, 0)', x: 50, y: 0 },
];

export function AnimationPanel() {
  const duration = useStore((s) => s.duration);
  const fps = useStore((s) => s.fps);
  const tiltDeg = useStore((s) => s.tiltDeg);
  const pivotXPct = useStore((s) => s.pivotXPct);
  const pivotYPct = useStore((s) => s.pivotYPct);
  const showPivot = useStore((s) => s.showPivot);

  const setField = useStore((s) => s.setField);
  const pro = useStore((s) => s.uiMode === 'pro');

  const frames = frameCount(duration, fps);

  return (
    <div className="panel">
      <GlassCard>
        <GroupTitle>海报层倾斜角度</GroupTitle>
        <div className="quick-chips">
          {TILT_PRESETS.map((p) => (
            <button
              key={p.deg}
              type="button"
              className={`quick-chip ${tiltDeg === p.deg ? 'is-active' : ''}`}
              onClick={() => setField('tiltDeg', p.deg)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <Slider label="顶部右倾" value={tiltDeg} min={0} max={30} onChange={(v) => setField('tiltDeg', v)} suffix="°" />
        <HelpText>倾斜只作用于海报滚动列，背景与标题文字始终保持稳固水平。</HelpText>
      </GlassCard>

      {pro && (
        <>
          <GlassCard>
            <GroupTitle>循环周期与帧率</GroupTitle>
            <Slider label="循环时长" value={duration} min={3} max={25} onChange={(v) => setField('duration', v)} suffix="s" />
            <div className="field-row">
              <span className="field-label">输出帧率</span>
              <Segmented<`${number}`>
                full
                value={`${fps}`}
                onChange={(v) => setField('fps', Number(v))}
                options={FPS_OPTIONS.map((f) => ({ value: `${f}` as const, label: `${f} fps` }))}
              />
            </div>
            <div className="readonly-row">
              <span>总导出帧数（时长 × 帧率）</span>
              <b>{frames} 帧</b>
            </div>
            <HelpText>GIF 帧延时最小单位为 1/100 秒，仅提供可整除 100 的三档帧率以确保成片时长零误差。</HelpText>
          </GlassCard>

          <GlassCard>
            <GroupTitle>旋转轴心位置</GroupTitle>
            <div className="quick-chips">
              {PIVOT_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`quick-chip ${pivotXPct === p.x && pivotYPct === p.y ? 'is-active' : ''}`}
                  onClick={() => {
                    setField('pivotXPct', p.x);
                    setField('pivotYPct', p.y);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <Slider label="轴心 X" value={pivotXPct} min={0} max={100} onChange={(v) => setField('pivotXPct', v)} suffix="%" />
            <Slider label="轴心 Y" value={pivotYPct} min={0} max={100} onChange={(v) => setField('pivotYPct', v)} suffix="%" />

            <button
              type="button"
              className={`btn btn-soft full ${showPivot ? 'is-active' : ''}`}
              onClick={() => setField('showPivot', !showPivot)}
            >
              {showPivot ? '隐藏舞台轴心准星' : '在预览舞台上直接拖拽轴心'}
            </button>
          </GlassCard>
        </>
      )}
    </div>
  );
}
