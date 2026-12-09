// ============================================================
//  面板：每列（各列独立参数 + 一键批量同步/交替方向）
// ============================================================
import { useState } from 'react';
import { useStore } from '../../store/useStore';
import type { Direction } from '../../types';
import { GlassCard, GroupTitle, HelpText, SectionHead, Segmented, Slider, Toggle } from '../controls';

export function ColumnsPanel() {
  const cols = useStore((s) => s.cols);
  const columns = useStore((s) => s.columns);
  const setColumnField = useStore((s) => s.setColumnField);
  const syncColumnsFromFirst = useStore((s) => s.syncColumnsFromFirst);
  const applyColumnDirectionPattern = useStore((s) => s.applyColumnDirectionPattern);
  const pro = useStore((s) => s.uiMode === 'pro');

  const [fineSpeed, setFineSpeed] = useState(() => columns.slice(0, cols).some((c) => !Number.isInteger(c.speed)));

  const setFineSpeedMode = (enabled: boolean) => {
    setFineSpeed(enabled);
    if (!enabled) {
      columns.slice(0, cols).forEach((c, col) => {
        if (!Number.isInteger(c.speed)) setColumnField(col, 'speed', Math.max(1, Math.round(c.speed)));
      });
    }
  };

  return (
    <div className="panel">
      <GlassCard>
        <SectionHead
          title={`批量列控制（共 ${cols} 列）`}
          actions={
            cols > 1 ? (
              <button
                type="button"
                className="link-btn"
                onClick={syncColumnsFromFirst}
                title="将第 1 列的海报数与上下间距一键复制到其余列"
              >
                同步列 1 规格
              </button>
            ) : undefined
          }
        />
        <div className="quick-chips">
          <button type="button" className="quick-chip" onClick={() => applyColumnDirectionPattern('alt-up')}>
            ↑↓↑ 经典交替
          </button>
          <button type="button" className="quick-chip" onClick={() => applyColumnDirectionPattern('alt-down')}>
            ↓↑↓ 反向交替
          </button>
          <button type="button" className="quick-chip" onClick={() => applyColumnDirectionPattern('all-up')}>
            ↑↑↑ 全部向上
          </button>
          <button type="button" className="quick-chip" onClick={() => applyColumnDirectionPattern('all-down')}>
            ↓↓↓ 全部向下
          </button>
        </div>
        <HelpText>各列参数独立；海报多的列滚得更快，但所有列会在循环终点精准同时归位。</HelpText>

        {pro && (
          <>
            <GroupTitle>速度步进模式</GroupTitle>
            <Toggle label="解锁 0.1× 精细速度" checked={fineSpeed} onChange={setFineSpeedMode} />
            <HelpText>
              {fineSpeed
                ? '已解锁小数倍率；注意非整数倍率会让循环接缝处跳帧。'
                : '默认锁定整数倍率（1×~5×），确保 100% 像素级无缝循环。'}
            </HelpText>
          </>
        )}
      </GlassCard>

      <div className="column-cards">
        {Array.from({ length: cols }).map((_, col) => {
          const c = columns[col];
          if (!c) return null;
          const speedWarn = !Number.isInteger(c.speed);
          return (
            <div key={col} className="column-card">
              <div className="column-card-head">
                <span className="column-card-title">列 {col + 1}</span>
                <span className="column-dir-tag">
                  {c.direction === -1 ? '↑ 向上' : '↓ 向下'} · {c.count} 张 · {c.speed}×
                </span>
              </div>
              <Slider label="海报张数" value={c.count} min={1} max={20} onChange={(v) => setColumnField(col, 'count', v)} suffix="张" />
              <div className="field-row">
                <span className="field-label">滚动方向</span>
                <Segmented<'up' | 'down'>
                  value={c.direction === -1 ? 'up' : 'down'}
                  onChange={(v) => setColumnField(col, 'direction', (v === 'up' ? -1 : 1) as Direction)}
                  options={[
                    { value: 'up', label: '↑ 向上' },
                    { value: 'down', label: '↓ 向下' },
                  ]}
                />
              </div>
              {pro && (
                <>
                  <Slider label="上下间距" value={c.gap} min={0} max={30} onChange={(v) => setColumnField(col, 'gap', v)} suffix="px" />
                  <Slider
                    label="速度倍率"
                    value={c.speed}
                    min={fineSpeed ? 0.1 : 1}
                    max={5}
                    step={fineSpeed ? 0.1 : 1}
                    onChange={(v) => setColumnField(col, 'speed', fineSpeed ? Math.round(v * 10) / 10 : Math.round(v))}
                    suffix="×"
                    warn={speedWarn}
                  />
                </>
              )}
              {pro && speedWarn && (
                <div className="warn-text">
                  速度为非整数（{c.speed}×）时，该列在 GIF 首尾循环点将无法无缝闭合。建议使用整数倍率。
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
