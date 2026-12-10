import { SCENE_PRESETS } from '../presets/scenePresets';
import { useStore } from '../store/useStore';

export function ScenePresets({ onPick }: { onPick?: () => void }) {
  const fill = useStore((s) => s.bgFill);
  return (
    <div className="preset-grid">
      {SCENE_PRESETS.map(({ id, name, preview, look }) => (
        <button
          key={id}
          type="button"
          className="preset-card"
          onClick={() => {
            const s = useStore.getState();
            s.applyLook({ ...look, cn: { ...look.cn, text: s.cn.text }, en: { ...look.en, text: s.en.text } });
            onPick?.();
          }}
        >
          <span aria-hidden="true" className="preset-swatch" style={{ background: preview }} />
          <span>{name}</span>
          {fill.c1 === look.bgFill?.c1 && fill.c2 === look.bgFill?.c2 && (
            <i className="preset-color-match" title="当前背景配色" />
          )}
        </button>
      ))}
    </div>
  );
}
