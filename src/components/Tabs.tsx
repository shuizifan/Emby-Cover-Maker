// ============================================================
//  右侧双区悬浮检视器（纵向液态玻璃图标导航坞 + 参数检视主面板）
//  面板常驻、只用 hidden 切换：折叠区、精细速度、上传提示等面板内
//  状态在切面板时不丢。导航坞实时显示海报槽位进度、配色点与风险徽章。
// ============================================================
import type { ComponentType, ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { fillToCss } from '../render/fill';
import { selectFillState, useStore } from '../store/useStore';
import type { TabId } from '../types';
import { minFillContrast } from '../utils/contrast';
import {
  IconColumns,
  IconExport,
  IconLayout,
  IconMotion,
  IconPalette,
  IconPosters,
  IconType,
} from './icons';
import { AnimationPanel } from './panels/AnimationPanel';
import { BackgroundPanel } from './panels/BackgroundPanel';
import { ColumnsPanel } from './panels/ColumnsPanel';
import { ExportPanel } from './panels/ExportPanel';
import { LayoutPanel } from './panels/LayoutPanel';
import { PostersPanel } from './panels/PostersPanel';
import { TextPanel } from './panels/TextPanel';

interface TabMeta {
  id: TabId;
  label: string;
  subtitle: string;
  Icon: ComponentType<{ size?: number }>;
  Panel: ComponentType;
}

const TABS: TabMeta[] = [
  {
    id: 'posters',
    label: '海报',
    subtitle: '上传封面海报、拖拽换位、圆角与立体投影',
    Icon: IconPosters,
    Panel: PostersPanel,
  },
  {
    id: 'background',
    label: '背景',
    subtitle: '单/双色相安全渐变公式、色系预设与背景图',
    Icon: IconPalette,
    Panel: BackgroundPanel,
  },
  {
    id: 'text',
    label: '文字',
    subtitle: '中英双标题独立排版、分类快填、装饰与发光',
    Icon: IconType,
    Panel: TextPanel,
  },
  {
    id: 'layout',
    label: '布局',
    subtitle: '画布分辨率、海报列数、海报尺寸与文字区宽度',
    Icon: IconLayout,
    Panel: LayoutPanel,
  },
  {
    id: 'columns',
    label: '每列',
    subtitle: '各列海报张数、滚动方向交替与速度倍率',
    Icon: IconColumns,
    Panel: ColumnsPanel,
  },
  {
    id: 'animation',
    label: '动画',
    subtitle: '海报区倾斜角、循环周期时长、帧率与旋转轴心',
    Icon: IconMotion,
    Panel: AnimationPanel,
  },
  {
    id: 'export',
    label: '导出',
    subtitle: '超采样边缘抗锯齿、抖色量化与 GIF 成品下载',
    Icon: IconExport,
    Panel: ExportPanel,
  },
];

export const TAB_ORDER: readonly TabId[] = TABS.map((t) => t.id);

export function Tabs() {
  const activeTab = useStore((s) => s.activeTab);
  const uiMode = useStore((s) => s.uiMode);
  const cols = useStore((s) => s.cols);
  const columns = useStore((s) => s.columns);
  const tiltDeg = useStore((s) => s.tiltDeg);
  const exportScale = useStore((s) => s.exportScale);
  const showText = useStore((s) => s.showText);
  const bgImageOn = useStore((s) => s.bgImageOn);
  const bgFill = useStore((s) => s.bgFill);
  const textFill = useStore((s) => s.textFill);
  const setField = useStore((s) => s.setField);

  const { total, filled, complete } = useStore(useShallow(selectFillState));

  const hasNonIntSpeed = columns.slice(0, cols).some((c) => !Number.isInteger(c.speed));
  const lowContrast = showText && !bgImageOn && minFillContrast(textFill, bgFill) < 4.5;
  const bgCss = bgImageOn ? 'linear-gradient(135deg, #6e8efb, #9b7bfa)' : fillToCss(bgFill);

  const renderBadge = (id: TabId): ReactNode => {
    switch (id) {
      case 'posters':
        return (
          <span className={`nav-badge ${complete ? 'is-ok' : 'is-warn'}`}>
            {filled}/{total}
          </span>
        );
      case 'background':
        return <span className="nav-swatch-dot" style={{ background: bgCss }} />;
      case 'text':
        if (!showText) return <span className="nav-badge">关</span>;
        if (lowContrast) return <span className="nav-badge is-warn">!</span>;
        return null;
      case 'columns':
        return <span className={`nav-badge ${hasNonIntSpeed ? 'is-warn' : ''}`}>{cols}</span>;
      case 'animation':
        return <span className="nav-badge">{tiltDeg}°</span>;
      case 'export':
        return <span className="nav-badge">{exportScale}x</span>;
      default:
        return null;
    }
  };

  const current = TABS.find((t) => t.id === activeTab) ?? TABS[0];
  const ActiveIcon = current.Icon;

  return (
    <aside className="inspector-shell" aria-label="参数设置区">
      {/* 左侧纵向液态玻璃图标导航坞 */}
      <div className="nav-rail glass-surface" role="tablist" aria-orientation="vertical">
        {TABS.map((tab, idx) => {
          const Icon = tab.Icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              id={`tab-${tab.id}`}
              role="tab"
              aria-controls={`tabpanel-${tab.id}`}
              aria-selected={isActive}
              title={`${tab.label}（快捷键 ${idx + 1}）`}
              className={`nav-rail-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => setField('activeTab', tab.id)}
            >
              {renderBadge(tab.id)}
              <span className="nav-icon-box">
                <Icon size={18} />
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 右侧液态玻璃参数主面板 */}
      <div className="inspector-panel glass-surface">
        <div className="inspector-header">
          <div className="inspector-title-group">
            <div className="inspector-title-icon">
              <ActiveIcon size={16} />
            </div>
            <div className="inspector-title-text">
              <h2>{current.label}设置</h2>
              <p>{current.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            className="link-btn"
            onClick={() => setField('uiMode', uiMode === 'pro' ? 'simple' : 'pro')}
            title="点击切换简易 / 专业参数视图"
          >
            {uiMode === 'pro' ? '专业参数' : '简易视图'}
          </button>
        </div>

        <div className="tab-content">
          {TABS.map(({ id, Panel }) => (
            <div key={id} id={`tabpanel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={activeTab !== id}>
              <Panel />
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
