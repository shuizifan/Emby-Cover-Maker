// ============================================================
//  界面明暗三档切换：深色 / 浅色 / 跟随系统（带矢量图标）
// ============================================================
import { useStore } from '../store/useStore';
import type { UiTheme } from '../types';
import { Segmented } from './controls';
import { IconAuto, IconMoon, IconSun } from './icons';

export function ThemeToggle() {
  const uiTheme = useStore((s) => s.uiTheme);
  const setField = useStore((s) => s.setField);
  return (
    <div className="theme-toggle" title="界面明暗主题">
      <Segmented<UiTheme>
        value={uiTheme}
        onChange={(v) => setField('uiTheme', v)}
        options={[
          { value: 'dark', label: '深', icon: <IconMoon size={13} />, title: '深色玻璃主题' },
          { value: 'light', label: '浅', icon: <IconSun size={13} />, title: '浅色玻璃主题' },
          { value: 'system', label: '自动', icon: <IconAuto size={13} />, title: '跟随系统外观' },
        ]}
      />
    </div>
  );
}
