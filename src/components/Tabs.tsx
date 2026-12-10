import { useState, type ComponentType } from 'react';
import { useStore } from '../store/useStore';
import { TAB_ORDER, type TabId } from '../types';
import { IconColumns, IconExport, IconLayout, IconMotion, IconPalette, IconPosters, IconType } from './icons';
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
  Icon: ComponentType<{ size?: number }>;
  Panel: ComponentType;
}

const TABS: TabMeta[] = [
  {
    id: 'posters',
    label: '海报',
    Icon: IconPosters,
    Panel: PostersPanel,
  },
  {
    id: 'background',
    label: '背景',
    Icon: IconPalette,
    Panel: BackgroundPanel,
  },
  {
    id: 'text',
    label: '文字',
    Icon: IconType,
    Panel: TextPanel,
  },
  {
    id: 'layout',
    label: '布局',
    Icon: IconLayout,
    Panel: LayoutPanel,
  },
  {
    id: 'columns',
    label: '每列',
    Icon: IconColumns,
    Panel: ColumnsPanel,
  },
  {
    id: 'animation',
    label: '动画',
    Icon: IconMotion,
    Panel: AnimationPanel,
  },
  {
    id: 'export',
    label: '导出',
    Icon: IconExport,
    Panel: ExportPanel,
  },
];

export default function Tabs() {
  const activeTab = useStore((s) => s.activeTab);
  const [visited, setVisited] = useState<TabId[]>([activeTab]);
  if (!visited.includes(activeTab)) setVisited([...visited, activeTab]);
  const setField = useStore((s) => s.setField);
  return (
    <aside className="inspector-shell" aria-label="参数设置区">
      {/* 左侧纵向液态玻璃图标导航坞 */}
      <div className="nav-rail glass-surface" role="tablist" aria-orientation="vertical">
        {TABS.map((tab) => {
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
              title={`${tab.label}（快捷键 ${TAB_ORDER.indexOf(tab.id) + 1}）`}
              className={`nav-rail-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => setField('activeTab', tab.id)}
            >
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
        {TABS.filter(({ id }) => visited.includes(id)).map(({ id, Panel }) => (
          <div
            key={id}
            className="tab-content"
            id={`tabpanel-${id}`}
            role="tabpanel"
            aria-labelledby={`tab-${id}`}
            hidden={id !== activeTab}
          >
            <Panel />
          </div>
        ))}
      </div>
    </aside>
  );
}
