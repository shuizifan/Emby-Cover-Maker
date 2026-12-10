import { MEDIA_TITLE_TEMPLATES } from '../../presets/scenePresets';
import { useStore } from '../../store/useStore';
import { TextField, Toggle } from '../controls';
import { ScenePresets } from '../ScenePresets';
import { PostersPanel } from './PostersPanel';

export function SimplePanel() {
  const showText = useStore((s) => s.showText);
  const cn = useStore((s) => s.cn.text);
  const en = useStore((s) => s.en.text);
  const { setField, setTitleField } = useStore.getState();
  return (
    <aside className="simple-inspector inspector-panel glass-surface" aria-label="封面设置">
      <div className="simple-content tab-content">
        <section>
          <h2>海报素材</h2>
          <PostersPanel />
        </section>
        <section>
          <div className="simple-section-head">
            <h2>封面标题</h2>
            <Toggle label="显示标题" checked={showText} onChange={(v) => setField('showText', v)} />
          </div>
          {showText && (
            <>
              <select
                className="select-input"
                aria-label="媒体库分类"
                value={MEDIA_TITLE_TEMPLATES.find((t) => t.cn === cn && t.en === en)?.id ?? ''}
                onChange={(e) => {
                  const title = MEDIA_TITLE_TEMPLATES.find((t) => t.id === e.target.value);
                  if (title) {
                    setTitleField('cn', 'text', title.cn);
                    setTitleField('en', 'text', title.en);
                  }
                }}
              >
                <option value="" disabled>
                  自定义
                </option>
                {MEDIA_TITLE_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.cn}
                  </option>
                ))}
              </select>
              <TextField label="主标题" value={cn} onChange={(v) => setTitleField('cn', 'text', v)} />
              <TextField label="副标题" value={en} onChange={(v) => setTitleField('en', 'text', v)} />
            </>
          )}
        </section>
        <section>
          <h2>封面风格</h2>
          <ScenePresets />
        </section>
      </div>
    </aside>
  );
}
