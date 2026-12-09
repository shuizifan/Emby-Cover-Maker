// ============================================================
//  界面繁简切换（简易 / 专业）——顶栏液态胶囊分段控件
// ============================================================
import { useStore } from '../store/useStore';
import { Segmented } from './controls';
import type { UiMode } from '../types';

export function ModeToggle() {
  const uiMode = useStore((s) => s.uiMode);
  const setField = useStore((s) => s.setField);
  return (
    <Segmented<UiMode>
      value={uiMode}
      onChange={(v) => setField('uiMode', v)}
      options={[
        { value: 'simple', label: '简易', title: '精简核心出片参数' },
        { value: 'pro', label: '专业', title: '展开全部高阶排版与动画选项' },
      ]}
    />
  );
}
